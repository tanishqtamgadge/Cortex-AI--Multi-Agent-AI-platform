import '@fontsource/instrument-serif/400.css'
import '@fontsource-variable/dm-sans/index.css'
import '@fontsource-variable/jetbrains-mono/index.css'
import '@astryxdesign/theme-neutral/fonts.css'
import '@astryxdesign/core/reset.css'
import '@astryxdesign/core/astryx.css'
import '@astryxdesign/theme-neutral/theme.css'
import './styles/tokens.css'
import './styles/landing.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
