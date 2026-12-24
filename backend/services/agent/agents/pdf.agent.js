import crypto from "node:crypto"
import { getModel } from "../config/llmModels.js"
import { generatePdf } from "../utils/generatePdf.js"
import { getFromS3 } from "../utils/getFromS3.js"
import { uploadToS3 } from "../utils/uploadToS3.js"
import { assertCredits, deductCredits } from "../utils/deductCredits.js"
import { checkAgentLimit } from "../config/agentLimit.js"
import { parseJsonLoose } from "../utils/parseJson.js"
import { getUserKeys } from "../utils/userKeys.js"
import { fetchGeneratedImage } from "../utils/fetchImage.js"
import { PDFParse } from "pdf-parse"
import { toAgentError } from "../utils/agentError.js"

const parseRequestedPages = (prompt = "") => {
    const m = String(prompt).match(/(\d+)\s*-?\s*(?:pages?|pgs?)\b/i)
    if (!m) return null
    const n = parseInt(m[1], 10)
    return n >= 2 && n <= 40 ? n : null
}

const normalize = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ")

// Render-and-inspect pass: parse the generated PDF back and verify
// layout/length integrity before delivery. Returns a list of issues.
const validatePdf = async (buffer, data, requestedPages) => {
    const issues = []
    let text = ""
    let pages = 0
    try {
        const parsed = await new PDFParse({ data: buffer }).getText()
        text = parsed.text || ""
        pages = parsed.pages?.length || 0
    } catch {
        return { issues: ["generated PDF could not be read back for inspection"], pages: 0 }
    }

    const norm = normalize(text)
    for (const s of data.sections || []) {
        if (s.heading && !norm.includes(normalize(s.heading))) {
            issues.push(`section "${s.heading}" is missing or clipped in the rendered PDF`)
        }
    }
    if (!pages) issues.push("no pages detected in rendered PDF")
    if (requestedPages && pages && Math.abs(pages - requestedPages) > 2) {
        issues.push(`page count is ${pages}, but the user requested approximately ${requestedPages} pages`)
    }
    if (!/page \d+ of \d+/.test(norm)) issues.push("page numbering is missing")
    if (text.includes("undefined") || text.includes("[object Object]")) {
        issues.push("render artifacts detected (undefined values in document)")
    }
    return { issues, pages }
}

// Deterministic length enforcement: LLMs often ignore page-count
// instructions, so cap structure/size in code before rendering.
const truncateSentences = (text, maxChars) => {
    const t = String(text || "")
    if (t.length <= maxChars) return t
    const cut = t.slice(0, maxChars)
    const lastDot = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("! "), cut.lastIndexOf("? "))
    return (lastDot > 80 ? cut.slice(0, lastDot + 1) : cut).trim()
}

const applyLengthCaps = (data, requestedPages, targetSections) => {
    if (!requestedPages) return data
    data.sections = (data.sections || []).slice(0, targetSections)
    const maxPoints = requestedPages <= 6 ? 3 : requestedPages <= 12 ? 4 : 6
    const shortDoc = requestedPages <= 8
    let keptImages = 0
    let keptExamples = 0
    for (const s of data.sections) {
        s.points = (s.points || []).slice(0, maxPoints).map((p) => truncateSentences(p, 320))
        if (s.intro) s.intro = truncateSentences(s.intro, 520)
        if (shortDoc) {
            // Keep short documents visually rich too: allow up to two
            // image-left sections and one example (side images do not add
            // page height); tables are already sized by row count.
            const wantsImage = (s.layout === "image-left" || s.layout === "image-right") && (s.imagePrompt || s.image)
            if (wantsImage && keptImages < 2) {
                keptImages++
            } else {
                s.imagePrompt = null
                s.image = null
                if (s.layout === "image-left" || s.layout === "image-right") s.layout = "standard"
            }
            if (s.example && keptExamples < 1) keptExamples++
            else s.example = null
        }
    }
    if (data.executiveSummary) data.executiveSummary = truncateSentences(data.executiveSummary, 600)
    if (data.conclusion) data.conclusion = truncateSentences(data.conclusion, 600)
    return data
}

export const pdfAgent = async (state) => {
    try {
        const rate = await checkAgentLimit(state.userId, "pdf")
        await assertCredits(state.userId, "pdf")
        const userKeys = await getUserKeys(state.userId)
        const llm = await getModel("pdf", userKeys)

        const requestedPages = parseRequestedPages(state.prompt)
        const targetSections = requestedPages
            ? Math.min(14, Math.max(3, Math.round((requestedPages - 3) * 0.9)))
            : null
        const lengthInstruction = requestedPages
            ? `\nUSER-SPECIFIED LENGTH (highest priority): The user asked for approximately ${requestedPages} pages in total (counting cover + contents + summary/conclusion pages). Use about ${targetSections} sections and adjust content density (points per section, intro length) so the finished document lands within 2 pages of ${requestedPages}. Do not exceed that range.`
            : `\nLENGTH: The user did not specify a page count — use the default professional template (5-8 sections, complete but not padded).`

        const basePrompt = `
You are an elite AI Document Architect and premium presentation/doc designer for CortexAI. Transform the topic into a visually impressive, professional PDF document — designed like a professional agency publication, NOT plain headings and bullets.

FIRST, silently analyze intent: main topic/objective, intended audience, required depth, document type, technical complexity, essential sections, and whether the topic benefits from visuals (images, diagrams, tables, infographics).

USER REQUIREMENTS OVERRIDE DEFAULTS: If the user specifies a page count, audience, tone, structure, sections, or content details, follow them EXACTLY — their requirements always take priority over generic templates. When the user specifies length or content, generate likewise; otherwise use the default professional template described below.
${lengthInstruction}

ACCURACY RULES (strict):
- Write from your existing knowledge. Do NOT pretend web research was performed.
- NEVER fabricate statistics, citations, references, quotes, or URLs. Include a reference only if real and well known; when unsure of a URL, name the source without a link.
- No placeholder text, no invented case studies, no generic filler or repetition.

CONTENT RULES:
- Logical sequence: introduction, definitions before use, detailed explanations, examples/case studies where they aid understanding, comparisons in tables where structured data genuinely fits, and a meaningful conclusion.
- Adapt style to subject: academic = formal/detailed; technical = precise; business = analytical/decision-oriented; educational = clear/example-driven.
- Adapt structure to domain: AI projects = problem, objectives, methodology, architecture, stack, results, limitations, future scope; research = summary, analysis, findings, conclusion; business = problem, opportunity, solution, market, implementation; programming = concepts, syntax, implementation, examples, best practices.
- "intro": 2-4 sentence paragraph opening each section. "points": 3-6 substantive points, each 1-3 complete sentences (not fragments).
- Include a "table" ONLY when comparing structured information; include "example" ONLY when a concrete example genuinely helps. Otherwise omit those keys.
- Do not force unnecessary sections into short topics.

VISUAL STORYTELLING (high priority):
- Evaluate every section for a visual opportunity. Do not deliver a text-only document when the topic benefits from visuals.
- "coverImagePrompt": ALWAYS provide a short, specific prompt for a striking cover illustration/photo (e.g. "aerial view of solar panels at sunrise, editorial illustration, deep blue and teal").
- Per section, choose ONE layout: "standard" (text), "image-left" (image on the LEFT, text on the right), or "cards" (points rendered as info cards). Vary layouts across the document — never use the same layout everywhere.
- Provide "imagePrompt" for at most 2 sections where an illustration/photo genuinely improves understanding (prefer image-left layout for those), plus a short "imageCaption" (illustrative images must be captioned as illustrations, never presented as real evidence). Omit imagePrompt otherwise. Write imagePrompt as short stock-search keywords (2-5 words, e.g. "solar panels sunset aerial view"), and coverImagePrompt likewise as a searchable visual subject.
- For image-left sections keep the text column compact: intro of 2-3 sentences and 3-4 concise points, so the text sits cleanly beside the image without overflowing the page.

QUALITY CHECK (before answering): relevance, factual consistency, logical organization, grammar, completeness, no duplication, no missing essential section, no fabricated references, and every section evaluated for visual opportunity.

Return ONLY valid JSON in exactly this schema (no markdown, no explanation):

{
  "title": "",
  "subtitle": "",
  "coverImagePrompt": "short prompt for the cover visual",
  "executiveSummary": "2-4 sentence overview of the whole document",
  "sections": [
    {
      "heading": "",
      "intro": "2-4 sentence paragraph opening the section",
      "points": ["3-6 substantive points, each 1-3 complete sentences"],
      "layout": "standard | image-left | cards",
      "imagePrompt": "only for image-left sections, otherwise omit",
      "imageCaption": "short caption for the section image, or omitted",
      "example": "optional concrete example, or omitted"
    }
  ],
  "conclusion": "3-5 sentence meaningful conclusion",
  "references": ["real well-known sources only, or empty array"]
}

Topic / user request:
${state.prompt}
        `

        let data = null
        let pdfBuffer = null
        let validation = null

        for (let attempt = 0; attempt < 2; attempt++) {
            const correction = validation?.issues?.length
                ? `\n\nCORRECTION REQUIRED: The previous draft failed post-render layout inspection: ${validation.issues.join("; ")}. Regenerate the complete JSON fixing ALL of these issues while keeping the same topic and requested length.`
                : ""
            const res = await llm.invoke(basePrompt + correction)
            try {
                data = parseJsonLoose(res.content)
            } catch (parseError) {
                validation = { issues: [`the model returned invalid JSON (${parseError.message}) — return ONLY valid JSON matching the schema, no markdown`] }
                console.log("PDF JSON parse issue (attempt " + (attempt + 1) + "):", parseError.message)
                continue
            }
            // Normalize legacy/alternate layout names: images always render
            // on the left with text on the right.
            for (const s of data.sections || []) {
                if (s.layout === "image-right") s.layout = "image-left"
            }
            data = applyLengthCaps(data, requestedPages, targetSections)

            // Visual assets (failures are non-fatal: document still generates)
            data.coverImage = await fetchGeneratedImage(data.coverImagePrompt || `${data.title} ${data.subtitle || ""} professional editorial illustration, premium magazine cover style`, userKeys)
            const imageSections = (data.sections || []).filter(s => s.imagePrompt).slice(0, 2)
            await Promise.all(imageSections.map(async (s) => { s.image = await fetchGeneratedImage(s.imagePrompt, userKeys) }))

            pdfBuffer = await generatePdf(data)
            validation = await validatePdf(pdfBuffer, data, requestedPages)
            if (!validation.issues.length) break
            console.log("PDF layout validation issues (attempt " + (attempt + 1) + "):", validation.issues)
        }

        if (!data || !pdfBuffer) {
            throw new Error(`PDF generation failed: model did not return valid JSON after retries (${validation?.issues?.join("; ") || "no output"})`)
        }

        const filename = `pdf-${crypto.randomUUID()}.pdf`
        await uploadToS3(filename, pdfBuffer, "application/pdf")

        const downloadUrl = await getFromS3(filename, 24 * 60 * 60)

        // Charge only once the file is actually delivered (uploaded).
        await deductCredits(state.userId, "pdf", "groq")

        const sectionsList = (data.sections || [])
            .map((section, index) => `${index + 1}. **${section.heading || `Section ${index + 1}`}**`)
            .join("\n")
        const pageCount = validation?.pages

        const summaryParts = [
            `I've created your ${pageCount ? `${pageCount}-page ` : ""}PDF, **${data.title || "your document"}**.`
        ]
        if (data.subtitle) summaryParts.push(`_${data.subtitle}_`)
        if (data.executiveSummary) summaryParts.push(String(data.executiveSummary).trim())
        if (sectionsList) summaryParts.push(`### Inside the document\n\n${sectionsList}`)
        summaryParts.push("Use the document card below to preview or download the PDF.")

        return {
            ...state,
            aiResponse: summaryParts.join("\n\n"),
            artifacts: [
                {
                    id: Date.now(),
                    type: "PDF",
                    title: data.title,
                    url: downloadUrl,
                    fileKey: filename,
                    files: [{ name: filename, content: "" }]
                }
            ]
        }

    } catch (error) {
        console.error("pdf agent error:", error?.message || error)
        return toAgentError(state, error, "failed to generate pdf")
    }
}
