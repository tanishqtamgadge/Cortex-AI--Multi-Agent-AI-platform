import api from '../../utils/axios'
import { auth } from '../../utils/firebase'
import { signOut } from 'firebase/auth'

async function logOut() {
    try {
        await api.post("/api/auth/logout")
    } catch {
        // Even if the request fails we still clear the client session below.
    } finally {
        try {
            await signOut(auth)
        } catch { /* clear local session regardless */ }
    }
}

export default logOut
