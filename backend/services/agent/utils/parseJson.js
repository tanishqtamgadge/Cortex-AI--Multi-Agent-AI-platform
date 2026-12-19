// LLMs often wrap JSON in markdown fences or add surrounding text.
// Extract the outermost {...} block and parse that. On failure, try one
// conservative repair pass (trailing commas, the most common LLM slip)
// before giving up — callers retry with a correction prompt after that.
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
    const candidate = raw.slice(start, end + 1);
    try {
        return JSON.parse(candidate);
    } catch (firstError) {
        try {
            return JSON.parse(candidate.replace(/,\s*([}\]])/g, "$1"));
        } catch {
            throw firstError;
        }
    }
}
