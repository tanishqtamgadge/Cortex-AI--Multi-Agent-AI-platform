// Light / Dark / System theme handling (Warm Paper + Graphite & Ember palette).
// The initial theme is applied before first paint by an inline script in
// index.html (same storage key). This module owns runtime switching and
// exposes both naming styles used across components:
//   applyTheme/getCurrentTheme/THEME_EVENT  and  resolveTheme/setTheme/initTheme.
export const THEME_STORAGE_KEY = "cortex-theme"
const LEGACY_STORAGE_KEY = "cortex_theme"
export const THEME_EVENT = "cortex:theme-change"
export const THEME_EVENT_LEGACY = "cortex:theme"
export const THEME_MODES = ["light", "dark", "system"]

const DARK_QUERY = "(prefers-color-scheme: dark)"
const META_COLORS = { light: "#f7f4ee", dark: "#0f1011" }

let systemListenerBound = false

export const getSystemTheme = () => {
    if (typeof window === "undefined" || !window.matchMedia) return "light"
    return window.matchMedia(DARK_QUERY).matches ? "dark" : "light"
}

export const getThemePreference = () => {
    try {
        const stored = localStorage.getItem(THEME_STORAGE_KEY) || localStorage.getItem(LEGACY_STORAGE_KEY)
        if (THEME_MODES.includes(stored)) return stored
    } catch { /* storage unavailable */ }
    return "system"
}

export const getStoredTheme = getThemePreference

export const resolveTheme = (preference = getThemePreference()) => {
    if (preference === "light" || preference === "dark") return preference
    return getSystemTheme()
}

const applyResolvedTheme = (resolved) => {
    const next = resolved === "dark" ? "dark" : "light"
    const root = document.documentElement
    root.setAttribute("data-theme", next)
    root.dataset.theme = next
    root.style.colorScheme = next
    const meta = document.querySelector('meta[name="theme-color"]')
    if (meta) meta.setAttribute("content", META_COLORS[next])
    return next
}

const emitTheme = (preference, theme) => {
    if (typeof window === "undefined") return
    window.dispatchEvent(new CustomEvent(THEME_EVENT, { detail: { preference, mode: preference, theme } }))
    window.dispatchEvent(new CustomEvent(THEME_EVENT_LEGACY, { detail: theme }))
}

export const applyTheme = (mode) => {
    const preference = THEME_MODES.includes(mode) ? mode : "system"
    try { localStorage.setItem(THEME_STORAGE_KEY, preference) } catch { /* storage unavailable */ }
    const theme = applyResolvedTheme(resolveTheme(preference))
    emitTheme(preference, theme)
    return theme
}

export const setTheme = applyTheme
export const setThemePreference = applyTheme

export const initTheme = () => {
    const preference = getThemePreference()
    const theme = applyResolvedTheme(resolveTheme(preference))
    if (typeof window !== "undefined" && window.matchMedia && !systemListenerBound) {
        systemListenerBound = true
        const media = window.matchMedia(DARK_QUERY)
        const onChange = () => {
            if (getThemePreference() !== "system") return
            const next = applyResolvedTheme(getSystemTheme())
            emitTheme("system", next)
        }
        if (media.addEventListener) media.addEventListener("change", onChange)
        else if (media.addListener) media.addListener(onChange)
    }
    return theme
}

export const getCurrentTheme = () =>
    document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light"
