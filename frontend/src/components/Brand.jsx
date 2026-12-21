import { FcGoogle } from 'react-icons/fc'
import { Route, Zap } from 'lucide-react'

// Purple rounded-square lightning mark used across the app (matches the
// reference logo in the sidebar, landing page and message headers).
export function BrandLogo({ size = 32, iconSize, className = "" }) {
  const icon = iconSize ?? Math.round(size * 0.52)
  return (
    <span
      style={{ width: size, height: size }}
      className={`inline-flex items-center justify-center rounded-[26%] bg-brand-solid text-white shadow-[var(--shadow-brand)] shrink-0 ${className}`}
    >
      <Zap size={icon} fill="currentColor" strokeWidth={0} />
    </span>
  )
}

// Provider brand marks for the API Keys and Credits modals.
export function ProviderIcon({ provider, size = 28, className = "" }) {
  const dim = { width: size, height: size }
  const base = `inline-flex items-center justify-center rounded-full shrink-0 overflow-hidden ${className}`

  if (provider === "groq") {
    return (
      <span style={dim} className={`${base} bg-[#f55036] text-white`}>
        <span style={{ fontSize: size * 0.46 }} className='font-extrabold leading-none tracking-tight'>G</span>
      </span>
    )
  }

  if (provider === "google") {
    return (
      <span style={dim} className={`${base} bg-surface border border-line`}>
        <FcGoogle size={Math.round(size * 0.66)} />
      </span>
    )
  }

  if (provider === "openrouter") {
    return (
      <span style={dim} className={`${base} bg-[#18181b] text-white`}>
        <Route size={Math.round(size * 0.52)} />
      </span>
    )
  }

  return (
    <span style={dim} className={`${base} bg-brand-solid text-white`}>
      <span style={{ fontSize: size * 0.46 }} className='font-extrabold leading-none'>T</span>
    </span>
  )
}
