// Light (Premium Lavender) / Dark (Soft Graphite) theme handling.
// The initial theme is applied before first paint by an inline script in
// index.html (same storage key). This module owns runtime switching and
// exposes both naming styles used across components:
//   applyTheme/getCurrentTheme/THEME_EVENT  and  resolveTheme/setTheme/initTheme.
export const THEME_STORAGE_KEY = "cortex-theme"
const LEGACY_STORAGE_KEY = "cortex_theme"
export const THEME_EVENT = "cortex:theme-change"
export const THEME_EVENT_LEGACY = "cortex:theme"

export const resolveTheme = () => {
    try {
        const stored = localStorage.getItem(THEME_STORAGE_KEY) || localStorage.getItem(LEGACY_STORAGE_KEY)
        if (stored === "light" || stored === "dark") return stored
    } catch { /* storage unavailable */ }
    return typeof window !== "undefined" && window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light"
}

export const getStoredTheme = resolveTheme

export const applyTheme = (theme) => {
    const next = theme === "dark" ? "dark" : "light"
    document.documentElement.setAttribute("data-theme", next)
    document.documentElement.dataset.theme = next
    try { localStorage.setItem(THEME_STORAGE_KEY, next) } catch { /* storage unavailable */ }
    window.dispatchEvent(new CustomEvent(THEME_EVENT, { detail: { theme: next } }))
    window.dispatchEvent(new CustomEvent(THEME_EVENT_LEGACY, { detail: next }))
    return next
}

export const setTheme = (theme) => { applyTheme(theme) }

export const initTheme = () => {
    const theme = resolveTheme()
    document.documentElement.setAttribute("data-theme", theme)
    return theme
}

export const getCurrentTheme = () =>
    document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : resolveTheme()
