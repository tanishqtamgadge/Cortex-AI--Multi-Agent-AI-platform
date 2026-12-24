import type { Auth } from 'firebase/auth'

const firebaseApiKey = import.meta.env.VITE_FIREBASE_API_KEY?.trim()

export const apiBaseUrl = (import.meta.env.VITE_SERVER_URL?.trim() || '').replace(/\/+$/, '')

// Same Firebase project the workspace uses. Only the API key comes from the build environment.
const firebaseConfig = {
  apiKey: firebaseApiKey,
  authDomain: 'multiagent-fd66e.firebaseapp.com',
  projectId: 'multiagent-fd66e',
  storageBucket: 'multiagent-fd66e.firebasestorage.app',
  messagingSenderId: '364740289029',
  appId: '1:364740289029:web:010106b75eabed9171326c',
  measurementId: 'G-ZEPNH1DP2H',
}

type FirebaseAuthKit = {
  auth: Auth
  signInWithPopup: typeof import('firebase/auth').signInWithPopup
  GoogleAuthProvider: typeof import('firebase/auth').GoogleAuthProvider
}

let firebaseKitPromise: Promise<FirebaseAuthKit> | null = null

function loadFirebaseAuth(): Promise<FirebaseAuthKit> {
  if (!firebaseApiKey) {
    return Promise.reject(
      new Error('Google sign-in is not configured for this build. Add VITE_FIREBASE_API_KEY and rebuild.'),
    )
  }
  if (!firebaseKitPromise) {
    firebaseKitPromise = Promise.all([import('firebase/app'), import('firebase/auth')])
      .then(([appModule, authModule]) => {
        const app = appModule.getApps()[0] ?? appModule.initializeApp(firebaseConfig)
        return {
          auth: authModule.getAuth(app),
          signInWithPopup: authModule.signInWithPopup,
          GoogleAuthProvider: authModule.GoogleAuthProvider,
        }
      })
      .catch((error: unknown) => {
        firebaseKitPromise = null
        throw error
      })
  }
  return firebaseKitPromise
}

export function preloadFirebaseAuth(): void {
  if (!firebaseApiKey) return
  void loadFirebaseAuth().catch(() => {
    // The click path retries and surfaces a readable message.
  })
}

export function getAuthErrorCode(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'code' in error) {
    return String((error as { code: unknown }).code)
  }
  return ''
}

export async function requestGoogleIdToken(): Promise<string> {
  const { auth, signInWithPopup, GoogleAuthProvider } = await loadFirebaseAuth()
  const googleProvider = new GoogleAuthProvider()
  googleProvider.setCustomParameters({ prompt: 'select_account' })
  const credential = await signInWithPopup(auth, googleProvider)
  return credential.user.getIdToken()
}

export async function openWorkspaceSession(idToken: string): Promise<void> {
  if (!apiBaseUrl) {
    throw new Error('The workspace service is not configured for this build. Add VITE_SERVER_URL and rebuild.')
  }

  let response: Response
  try {
    response = await fetch(`${apiBaseUrl}/api/auth/login`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: idToken }),
    })
  } catch {
    throw new Error('Could not reach the workspace service. Check your connection and try again.')
  }

  if (!response.ok) {
    let message = 'Sign-in failed on the server. Please try again in a moment.'
    try {
      const payload: unknown = await response.json()
      if (typeof payload === 'object' && payload !== null && 'message' in payload) {
        const serverMessage = (payload as { message: unknown }).message
        if (typeof serverMessage === 'string' && serverMessage.length > 0) message = serverMessage
      }
    } catch {
      // Keep the readable fallback above.
    }
    throw new Error(message)
  }
}

export async function hasWorkspaceSession(): Promise<boolean> {
  if (!apiBaseUrl) return false
  try {
    const response = await fetch(`${apiBaseUrl}/api/me`, { credentials: 'include' })
    return response.ok
  } catch {
    return false
  }
}
