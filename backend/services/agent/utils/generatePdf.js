import PDFDocument from "pdfkit"

const INK = "#111827"
const BODY = "#374151"
const MUTED = "#6B7280"
const BORDER = "#E2E8F0"

const THEMES = {
    tech:      { primary: "#1E3A8A", accent: "#06B6D4", tint: "#EFF6FF" },
    business:  { primary: "#172554", accent: "#C9A227", tint: "#F8FAFC" },
    education: { primary: "#1D4ED8", accent: "#22C55E", tint: "#F0FDF4" },
    healthcare:{ primary: "#0F766E", accent: "#14B8A6", tint: "#F0FDFA" },
    finance:   { primary: "#022C22", accent: "#10B981", tint: "#ECFDF5" },
    default:   { primary: "#312E81", accent: "#6366F1", tint: "#EEF2FF" },
}

const getPalette = (data) => {
    const text = `${data.title || ""} ${data.subtitle || ""} ${(data.sections || []).map(s => s.heading || "").join(" ")}`.toLowerCase()
    if (/health|medical|patient|clinical|hospital/.test(text)) return THEMES.healthcare
    if (/financ|bank|invest|market|stock|revenue/.test(text)) return THEMES.finance
    if (/business|marketing|sales|proposal|strategy|company/.test(text)) return THEMES.business
    if (/learn|education|school|student|tutorial|guide|course/.test(text)) return THEMES.education
    if (/ai\b|artificial intelligence|machine learning|software|technical|data|cloud|cyber/.test(text)) return THEMES.tech
    return THEMES.default
}

export const generatePdf = async (data) => {
    return new Promise((resolve, reject) => {
        const doc = new PDFDocument({
            size: "A4",
            margin: 50,
            bufferPages: true,
            info: {
                Author: "CortexAI",
                Title: data.title,
                Creator: "CortexAI"
            }
        })

        const P = getPalette(data)
        const chunks = []

        doc.on("data", (chunk) => chunks.push(chunk))
        doc.on("end", () => resolve(Buffer.concat(chunks)))
        doc.on("error", (err) => reject(err))

        const LEFT = 50
        const pageWidth = doc.page.width
        const pageHeight = doc.page.height
        const contentWidth = pageWidth - LEFT * 2
        const bottomLimit = pageHeight - 70
        const maxUsable = bottomLimit - 50

        // Accurate wrapped-height measurement using real font metrics.
        const measureHeight = (text, fontName, fontSize, width, lineGap = 5) => {
            doc.font(fontName).fontSize(fontSize)
            return doc.heightOfString(String(text ?? ""), { width, lineGap })
        }

        const ensureSpace = (needed) => {
            if (doc.y + needed > bottomLimit) doc.addPage()
        }

        // Move the whole block to the next page when it cannot fit here.
        // Oversized blocks still start after at least a few lines of space.
        const keepTogether = (needed) => {
            if (needed > maxUsable) {
                if (doc.y + 140 > bottomLimit) doc.addPage()
                return
            }
            if (doc.y + needed > bottomLimit) doc.addPage()
        }

        const measureTextBlock = (s, width) => {
            let h = 0
            if (s.intro) h += measureHeight(s.intro, "Helvetica", 11.5, width, 6) + 12
            for (const p of s.points || []) {
                h += measureHeight(p, "Helvetica", 11.5, width - 18, 5) + 8
            }
            return h
        }

        // Draws intro + bullets starting at an explicit position.
        // Every bullet is measured first and kept whole: if it does not
        // fit on the current page, it starts at the top of the next page.
        const drawTextBlock = (s, x, startY, width) => {
            let cursor = startY
            if (s.intro) {
                doc.font("Helvetica").fontSize(11.5).fillColor(BODY)
                    .text(s.intro, x, cursor, { width, lineGap: 6 })
                cursor = doc.y + 12
            }
            for (const p of s.points || []) {
                const textW = width - 18
                const h = measureHeight(p, "Helvetica", 11.5, textW, 5)
                if (cursor + h > bottomLimit) {
                    doc.addPage()
                    cursor = doc.y
                }
                // Hanging indent: dot at the column edge, wrapped lines
                // aligned under the text (never under the dot).
                doc.font("Helvetica").fontSize(11.5).fillColor(P.accent)
                    .text("•", x, cursor, { width: 16, lineBreak: false })
                doc.font("Helvetica").fontSize(11.5).fillColor(BODY)
                    .text(p, x + 18, cursor, { width: textW, lineGap: 5 })
                cursor = Math.max(doc.y, cursor + h) + 8
            }
            doc.x = x
            doc.y = cursor
        }

        // Fixed-frame image: fills the box exactly, cropped (never stretched).
        // PDFKit's `cover` scales without clipping, so an explicit clip path
        // keeps the overflow inside the frame and off the text column.
        const drawImageCover = (buffer, x, y, w, h) => {
            doc.save()
            try {
                doc.rect(x, y, w, h).clip()
                doc.image(buffer, x, y, { cover: [w, h], align: "center", valign: "center" })
            } catch {}
            doc.restore()
        }

        const drawCaption = (text, x, y, w) => {
            if (!text) return 0
            const h = measureHeight(text, "Helvetica-Oblique", 9, w, 3)
            doc.font("Helvetica-Oblique").fontSize(9).fillColor(MUTED)
                .text(text, x, y, { width: w, align: "center", lineGap: 3 })
            doc.x = LEFT
            return h
        }

        const drawTable = (headers, rows) => {
            if (!headers?.length || !rows?.length) return
            const cols = headers.length
            const colW = contentWidth / cols
            let rowIdx = 0

            const drawRow = (cells, isHeader) => {
                const texts = cells.map((c) => String(c ?? ""))
                const heights = texts.map((t) => measureHeight(t, isHeader ? "Helvetica-Bold" : "Helvetica", 10.5, colW - 16, 2))
                const rh = Math.max(...heights) + 14

                if (doc.y + rh > bottomLimit) {
                    doc.addPage()
                    if (!isHeader) drawRow(headers, true)
                }

                const y = doc.y
                texts.forEach((t, ci) => {
                    doc.rect(LEFT + ci * colW, y, colW, rh)
                        .fillAndStroke(isHeader ? P.tint : (rowIdx % 2 ? "#F8FAFC" : "#FFFFFF"), BORDER)
                    doc.font(isHeader ? "Helvetica-Bold" : "Helvetica")
                        .fontSize(10.5)
                        .fillColor(isHeader ? P.primary : BODY)
                        .text(t, LEFT + ci * colW + 8, y + 7, { width: colW - 16 })
                })
                doc.y = y + rh
                rowIdx++
            }

            drawRow(headers, true)
            rowIdx = 0
            for (const row of rows) drawRow(row, false)
            doc.x = LEFT
            doc.moveDown(0.8)
        }

        const drawExample = (example) => {
            const textHeight = measureHeight(example, "Helvetica", 11, contentWidth - 28, 4)
            const boxH = textHeight + 42
            ensureSpace(boxH)
            const y = doc.y
            doc.roundedRect(LEFT, y, contentWidth, boxH, 8).fill(P.tint)
            doc.font("Helvetica-Bold").fontSize(9).fillColor(P.accent)
                .text("E X A M P L E", LEFT + 14, y + 10)
            doc.font("Helvetica").fontSize(11).fillColor(BODY)
                .text(example, LEFT + 14, y + 28, { width: contentWidth - 28, lineGap: 4 })
            doc.y = y + boxH + 14
            doc.x = LEFT
        }

        // Deterministic heading placement: measured first, drawn at the
        // left margin, accent bar directly beneath, cursor reset after.
        const drawSectionHeading = (text) => {
            const h = measureHeight(text, "Helvetica-Bold", 17, contentWidth, 2)
            const y = doc.y
            doc.font("Helvetica-Bold").fontSize(17).fillColor(INK)
                .text(text, LEFT, y, { width: contentWidth, lineGap: 2 })
            doc.rect(LEFT, y + h + 7, 42, 3).fill(P.accent)
            doc.x = LEFT
            doc.y = y + h + 22
            return h + 22
        }

        const renderCards = (points) => {
            const cardW = (contentWidth - 16) / 2
            for (let i = 0; i < points.length; i += 2) {
                const pair = points.slice(i, i + 2)
                const heights = pair.map((p) => Math.max(64, measureHeight(p, "Helvetica", 11, cardW - 24, 4) + 24))
                const rowH = Math.max(...heights)
                ensureSpace(rowH + 16)
                const y = doc.y
                pair.forEach((p, ci) => {
                    const x = LEFT + ci * (cardW + 16)
                    doc.roundedRect(x, y, cardW, rowH, 10).fillAndStroke(P.tint, BORDER)
                    doc.font("Helvetica").fontSize(11).fillColor(BODY)
                        .text(p, x + 12, y + 12, { width: cardW - 24, lineGap: 4 })
                })
                doc.y = y + rowH + 12
            }
            doc.x = LEFT
        }

        // ---------- Cover page ----------
        let coverWithImage = false
        if (data.coverImage) {
            try {
                doc.image(data.coverImage, 0, 0, { cover: [pageWidth, pageHeight], align: "center", valign: "center" })
                doc.fillColor("#000000").fillOpacity(0.5).rect(0, 0, pageWidth, pageHeight).fill()
                doc.fillOpacity(1)
                coverWithImage = true
            } catch {}
        }

        if (coverWithImage) {
            const titleY = pageHeight - 300
            doc.rect(LEFT, titleY - 18, 56, 4).fill(P.accent)
            doc.font("Helvetica-Bold").fontSize(34).fillColor("#FFFFFF")
                .text(data.title || "Untitled Document", LEFT, titleY, { width: contentWidth, lineGap: 6 })
            if (data.subtitle) {
                doc.font("Helvetica").fontSize(15).fillColor("#E5E7EB")
                    .text(data.subtitle, LEFT, doc.y + 10, { width: contentWidth, lineGap: 4 })
            }
            doc.font("Helvetica").fontSize(11).fillColor("#D1D5DB")
                .text(`${new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}  •  Generated by CortexAI`, LEFT, pageHeight - 70, { width: contentWidth })
        } else {
            doc.rect(0, 0, pageWidth, 10).fill(P.accent)
            // decorative circles
            doc.fillOpacity(0.10).fillColor(P.accent)
                .circle(pageWidth - 130, 170, 95).fill()
                .circle(pageWidth - 210, 250, 55).fill()
            doc.fillOpacity(1)
            doc.moveDown(7)
            doc.font("Helvetica-Bold").fontSize(32).fillColor(P.primary)
                .text(data.title || "Untitled Document", { align: "center", lineGap: 6 })
            if (data.subtitle) {
                doc.moveDown(0.6)
                doc.font("Helvetica").fontSize(14).fillColor(MUTED)
                    .text(data.subtitle, { align: "center", lineGap: 4 })
            }
            doc.moveDown(2)
            doc.font("Helvetica").fontSize(11).fillColor(MUTED)
                .text(new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }), { align: "center" })
            doc.moveDown(0.4)
            doc.text("Generated by CortexAI", { align: "center" })
        }
        doc.addPage()

        // ---------- Table of contents ----------
        doc.font("Helvetica-Bold").fontSize(20).fillColor(INK).text("Contents")
        doc.moveDown(0.3)
        doc.rect(LEFT, doc.y, 42, 3).fill(P.accent)
        doc.moveDown(1)
        doc.font("Helvetica").fontSize(12).fillColor(BODY)
        let tocNo = 1
        const tocLine = (label) => { doc.text(`${tocNo++}.   ${label}`, { lineGap: 6 }) }
        if (data.executiveSummary) tocLine("Executive Summary")
        ;(data.sections || []).forEach((s) => tocLine(s.heading || `Section ${tocNo}`))
        if (data.conclusion) tocLine("Conclusion")
        if (data.references?.length) tocLine("References")
        doc.addPage()

        // ---------- Executive summary (tinted panel) ----------
        if (data.executiveSummary) {
            const boxH = measureHeight(data.executiveSummary, "Helvetica", 11.5, contentWidth - 28, 6) + 58
            ensureSpace(boxH)
            const y = doc.y
            doc.roundedRect(LEFT, y, contentWidth, boxH, 10).fill(P.tint)
            doc.font("Helvetica-Bold").fontSize(14).fillColor(P.primary)
                .text("Executive Summary", LEFT + 14, y + 14)
            doc.font("Helvetica").fontSize(11.5).fillColor(BODY)
                .text(data.executiveSummary, LEFT + 14, y + 38, { width: contentWidth - 28, lineGap: 6 })
            doc.y = y + boxH + 16
            doc.x = LEFT
        }

        // ---------- Main sections (varied layouts) ----------
        ;(data.sections || []).forEach((s) => {
            const headingText = s.heading || "Section"
            const headingH = measureHeight(headingText, "Helvetica-Bold", 17, contentWidth, 2) + 22
            const introH = s.intro ? measureHeight(s.intro, "Helvetica", 11.5, contentWidth, 6) : 0
            const firstPoint = (s.points || [])[0]
            const firstPointH = firstPoint ? measureHeight(firstPoint, "Helvetica", 11.5, contentWidth - 18, 5) : 0
            const sideCandidate = !!s.image && s.layout !== "cards"
            let rendered = false

            // Image-LEFT / text-RIGHT: image and text are measured first
            // and top-aligned, with a tight fixed gutter (no dead space).
            if (sideCandidate) {
                const imgW = Math.round(contentWidth * 0.36)
                const gutter = 18
                const textW = contentWidth - imgW - gutter
                const textH = measureTextBlock(s, textW)
                const capH = s.imageCaption ? measureHeight(s.imageCaption, "Helvetica-Oblique", 9, imgW, 3) + 8 : 0
                const maxTextH = 520

                if (textH >= 60 && textH <= maxTextH && headingH + Math.max(textH, 160 + capH) + 20 <= maxUsable) {
                    const imgH = Math.max(160, Math.min(Math.round(textH), 380))
                    const blockH = Math.max(textH, imgH + capH)
                    keepTogether(headingH + blockH + 20)
                    drawSectionHeading(headingText)
                    const startY = doc.y
                    drawImageCover(s.image, LEFT, startY, imgW, imgH)
                    drawCaption(s.imageCaption, LEFT, startY + imgH + 8, imgW)
                    drawTextBlock(s, LEFT + imgW + gutter, startY, textW)
                    doc.x = LEFT
                    doc.y = startY + blockH + 14
                    rendered = true
                }
            }

            if (!rendered) {
                if (s.layout === "cards" && s.points?.length) {
                    const cardW = (contentWidth - 16) / 2
                    const firstRowH = Math.max(...s.points.slice(0, 2).map((p) =>
                        Math.max(64, measureHeight(p, "Helvetica", 11, cardW - 24, 4) + 24)
                    ))
                    keepTogether(headingH + introH + 12 + firstRowH + 16)
                    drawSectionHeading(headingText)
                    if (s.intro) {
                        doc.font("Helvetica").fontSize(11.5).fillColor(BODY)
                            .text(s.intro, LEFT, doc.y, { width: contentWidth, lineGap: 6 })
                        doc.x = LEFT
                        doc.y += 12
                    }
                    renderCards(s.points)
                } else {
                    // Standard: heading stays with the intro and first subpoint.
                    keepTogether(headingH + introH + 12 + firstPointH + 8)
                    drawSectionHeading(headingText)
                    drawTextBlock(s, LEFT, doc.y, contentWidth)
                    if (s.image) {
                        // Rare fallback for very long sections: full-width
                        // banner, cropped to fit (no stretching).
                        const bannerH = 220
                        const capH = s.imageCaption ? measureHeight(s.imageCaption, "Helvetica-Oblique", 9, contentWidth, 3) + 8 : 0
                        ensureSpace(bannerH + capH + 14)
                        const by = doc.y
                        drawImageCover(s.image, LEFT, by, contentWidth, bannerH)
                        drawCaption(s.imageCaption, LEFT, by + bannerH + 8, contentWidth)
                        doc.x = LEFT
                        doc.y = by + bannerH + capH + 12
                    }
                }
            }

            if (s.table?.headers?.length && s.table?.rows?.length) {
                doc.y += 8
                doc.x = LEFT
                drawTable(s.table.headers, s.table.rows)
            }

            if (s.example) {
                doc.y += 8
                drawExample(s.example)
            }

            doc.x = LEFT
            doc.y += 18
        })

        // ---------- Conclusion (takeaway panel) ----------
        if (data.conclusion) {
            const boxH = measureHeight(data.conclusion, "Helvetica", 11.5, contentWidth - 28, 6) + 58
            ensureSpace(boxH)
            const y = doc.y
            doc.roundedRect(LEFT, y, contentWidth, boxH, 10).fill(P.tint)
            doc.font("Helvetica-Bold").fontSize(14).fillColor(P.primary)
                .text("Conclusion", LEFT + 14, y + 14)
            doc.font("Helvetica").fontSize(11.5).fillColor(BODY)
                .text(data.conclusion, LEFT + 14, y + 38, { width: contentWidth - 28, lineGap: 6 })
            doc.y = y + boxH + 16
            doc.x = LEFT
        }

        // ---------- References ----------
        if (data.references?.length) {
            const headingH = measureHeight("References", "Helvetica-Bold", 17, contentWidth, 2) + 22
            const firstRefH = measureHeight(`[1]  ${data.references[0]}`, "Helvetica", 10, contentWidth, 4)
            keepTogether(headingH + firstRefH + 8)
            drawSectionHeading("References")
            data.references.forEach((ref, i) => {
                const label = `[${i + 1}]  ${ref}`
                const h = measureHeight(label, "Helvetica", 10, contentWidth, 4)
                ensureSpace(h + 6)
                doc.font("Helvetica").fontSize(10).fillColor(BODY)
                    .text(label, LEFT, doc.y, { width: contentWidth, lineGap: 4 })
                doc.x = LEFT
                doc.y += 6
            })
        }

        // ---------- Header/footer with page numbers (skip cover) ----------
        const range = doc.bufferedPageRange()
        for (let i = range.start; i < range.start + range.count; i++) {
            doc.switchToPage(i)
            if (i === 0) continue
            const footerY = pageHeight - 60
            doc.font("Helvetica").fontSize(8).fillColor("#9CA3AF")
                .text(`CortexAI  •  ${String(data.title || "").slice(0, 60)}`, LEFT, footerY, { lineBreak: false })
            doc.text(`Page ${i + 1} of ${range.count}`, pageWidth - 150, footerY, { align: "right", width: 100, lineBreak: false })
        }
        if (typeof doc.flushPages === "function") doc.flushPages()

        doc.end()
    })
}
