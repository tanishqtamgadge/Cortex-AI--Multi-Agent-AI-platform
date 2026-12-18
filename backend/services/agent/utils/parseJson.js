// LLMs often wrap JSON in markdown fences or add surrounding text.
// Extract the outermost {...} block and parse that.
export const parseJsonLoose = (text) => {
    const raw = String(text ?? "")
        .trim()
        .replace(/^```(?:json)?\s*/i, "")
        .replace(/\s*```$/, "")
        .trim();
    const start = raw.indexOf("{");
    const end = raw.lastIndexOf("}");
    if (start === -1 || end === -1 || end < start) {
        throw new Error("No JSON object found in model output");
    }
    return JSON.parse(raw.slice(start, end + 1));
}
