import crypto from "node:crypto"
import { getModel } from "../config/llmModels.js"
import { generatePpt } from "../utils/generatePpt.js"
import { getFromS3 } from "../utils/getFromS3.js"
import { uploadToS3 } from "../utils/uploadToS3.js"
import { assertCredits, deductCredits } from "../utils/deductCredits.js"
import { checkAgentLimit } from "../config/agentLimit.js"
import { parseJsonLoose } from "../utils/parseJson.js"
import { getUserKeys } from "../utils/userKeys.js"
import { fetchGeneratedImage } from "../utils/fetchImage.js"
import { toAgentError } from "../utils/agentError.js"

const parseRequestedSlides = (prompt = "") => {
    const m = String(prompt).match(/(\d+)\s*-?\s*(?:slides?|pages?)\b/i)
    if (!m) return null
    const n = parseInt(m[1], 10)
    return n >= 4 && n <= 30 ? n : null
}

export const pptAgent = async (state) => {
    try {
        await checkAgentLimit(state.userId, "ppt")
        await assertCredits(state.userId, "ppt")
        const userKeys = await getUserKeys(state.userId)
        const llm = await getModel("ppt", userKeys)

        const requestedTotal = parseRequestedSlides(state.prompt)
        const contentTarget = requestedTotal
            ? Math.min(20, Math.max(3, requestedTotal - 3)) // minus title + agenda + thank-you slides
            : null
        const lengthInstruction = requestedTotal
            ? `\nUSER-SPECIFIED LENGTH (highest priority): The user asked for approximately ${requestedTotal} slides in total. The renderer automatically adds a title slide, an agenda slide, and a thank-you slide, so you MUST return exactly ${contentTarget} content slides (total deck: ${contentTarget + 3} slides). Adjust topic coverage and density to fit — do not exceed or fall short by more than 1 content slide.`
            : `\nLENGTH: The user did not specify a slide count — use the default template (7-11 content slides adapted to topic complexity).`

        const basePrompt = `You are an elite AI Presentation Designer and information architect for CortexAI. Transform the topic below into a visually impressive, premium PowerPoint presentation that looks designed by a professional agency — NOT a wall of bullet points.

FIRST, silently analyze intent: topic and purpose, target audience, required depth, presentation type, technical complexity, essential slides, and which slides benefit from imagery, diagrams, timelines, comparisons, or KPI emphasis.

USER REQUIREMENTS OVERRIDE DEFAULTS: If the user specifies a slide count, audience, tone, structure, or content details, follow them EXACTLY — their requirements always take priority over generic templates. When the user specifies length or content, generate likewise; otherwise use the default template described below.
${lengthInstruction}

ACCURACY RULES (strict):
- Write from your existing knowledge. Do NOT pretend web research was performed.
- NEVER fabricate statistics, citations, references, or URLs.
- No placeholder text and no generic repetitive filler.

DESIGN RULES:
- Communicate visually; never paste paragraphs onto slides. One primary message per slide, assertion-style titles, maximum 5 bullets per slide (each under ~18 words).
- Build a visual narrative: context/problem first, concepts progressively, findings highlighted, meaningful conclusion. Adapt structure to domain (AI project = problem, objectives, methodology, architecture, stack, results, limitations, future scope; business = problem, opportunity, solution, market, model, implementation; programming = concepts, syntax, implementation, examples, best practices; research = findings-first evidence flow).
- End with a Conclusion slide and a References slide (Q&A slide when suitable) as regular content slides.
- Do NOT create a title slide, agenda slide, or thank-you slide yourself — the renderer adds those automatically from your title/subtitle and slide titles.
- Never overcrowd a slide.

LAYOUTS (choose per slide; vary them — never use one layout for the whole deck):
- "bullets": card-style bullet rows (default)
- "split": full-height image on the right, bullets on the left. Requires "imagePrompt".
- "comparison": two side-by-side panels. Requires "columns": [{"heading":"","points":[]},{"heading":"","points":[]}]
- "timeline": points become milestones along a horizontal timeline.
- "kpi": up to 3 points rendered as large stat/fact cards.
Use split for at most 3 slides, timeline/kpi/comparison where the content genuinely fits (processes, sequences, comparisons, key numbers).

IMAGES:
- "coverImagePrompt": ALWAYS provide a short, specific prompt for a striking full-bleed cover visual.
- "imagePrompt": provide ONLY for "split" slides (max 3 total), describing a relevant, professional visual for that exact slide. Write it as short stock-search keywords (2-5 words, e.g. "earth from space blue marble"). Illustrative images only — never presented as real evidence.

For every slide provide practical speaker "notes" (2-4 sentences: what to say, what to emphasize) and a "visual" suggestion describing the chart/diagram/illustration that best serves the slide (or null).

Return ONLY valid JSON in exactly this schema (no markdown, no explanation):

{
  "title": "",
  "subtitle": "",
  "coverImagePrompt": "short prompt for the full-bleed cover visual",
  "slides": [
    {
      "title": "",
      "points": [""],
      "notes": "speaker notes",
      "visual": "suggested chart/diagram/visual, or null",
      "layout": "bullets | split | comparison | timeline | kpi",
      "imagePrompt": "only for split slides, otherwise omit",
      "columns": "only for comparison slides, otherwise omit"
    }
  ]
}

Topic / user request:
${state.prompt}`

        let data = null
        let countIssue = null
        for (let attempt = 0; attempt < 2; attempt++) {
            const correction = countIssue
                ? `\n\nCORRECTION REQUIRED: The previous draft had ${countIssue}. Regenerate the complete JSON${contentTarget ? ` with exactly ${contentTarget} content slides` : ""} while keeping the same topic and design quality. Return ONLY valid JSON.`
                : ""
            const res = await llm.invoke(basePrompt + correction)
            try {
                data = parseJsonLoose(res.content)
            } catch (parseError) {
                countIssue = `the previous draft was invalid JSON (${parseError.message})`
                console.log("PPT JSON parse issue (attempt " + (attempt + 1) + "):", parseError.message)
                continue
            }
            if (!contentTarget) break
            const count = data.slides?.length || 0
            if (Math.abs(count - contentTarget) <= 1) break
            countIssue = `slide count is ${count} content slides (${count + 3} total), but the user requested approximately ${requestedTotal} slides in total (${contentTarget} content slides)`
            console.log("PPT slide-count validation issue (attempt " + (attempt + 1) + "):", countIssue)
        }

        if (!data) {
            throw new Error(`PPT generation failed: model did not return valid JSON after retries (${countIssue || "no output"})`)
        }

        // Visual assets (failures are non-fatal: deck still generates)
        data.coverImage = await fetchGeneratedImage(data.coverImagePrompt || `${data.title} ${data.subtitle || ""} professional presentation cover visual, premium editorial style`, userKeys)
        const imageSlides = (data.slides || []).filter(s => s.imagePrompt).slice(0, 3)
        await Promise.all(imageSlides.map(async (s) => { s.image = await fetchGeneratedImage(s.imagePrompt, userKeys) }))

        const ppt = await generatePpt(data)
        const buffer = await ppt.write({
            outputType: "nodebuffer"
        })

        const filename = `ppt-${crypto.randomUUID()}.pptx`

        await uploadToS3(filename, buffer, "application/vnd.openxmlformats-officedocument.presentationml.presentation")
        const downloadUrl = await getFromS3(filename, 24 * 60 * 60)

        // Charge only once the deck is actually delivered (uploaded).
        await deductCredits(state.userId, "ppt", "groq")

        const slides = Array.isArray(data.slides) ? data.slides : []
        const totalSlides = slides.length + 3
        const slidesList = slides
            .map((slide, index) => {
                const firstPoint = String(slide.points?.[0] || "").replace(/\s+/g, " ").trim()
                const detail = firstPoint
                    ? ` - ${firstPoint.length > 120 ? `${firstPoint.slice(0, 117).trim()}...` : firstPoint}`
                    : ""
                return `${index + 1}. **${slide.title || `Slide ${index + 1}`}**${detail}`
            })
            .join("\n")

        const summaryParts = [
            `I've created your ${totalSlides}-slide presentation, **${data.title || "your presentation"}**.`
        ]
        if (data.subtitle) summaryParts.push(`_${data.subtitle}_`)
        if (slidesList) summaryParts.push(`### Slide overview\n\n${slidesList}`)
        summaryParts.push("Use the presentation card below to inspect the details or download the deck.")

        return {
            ...state,
            aiResponse: summaryParts.join("\n\n"),
            artifacts: [
                {
                    id: Date.now(),
                    type: "PPT",
                    title: data.title,
                    url: downloadUrl,
                    fileKey: filename,
                    files: [{ name: filename, content: "" }]
                }
            ]
        }

    } catch (error) {
        console.error("ppt agent error:", error?.message || error)
        return toAgentError(state, error, "failed to generate ppt")
    }
}
