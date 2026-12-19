import { useState } from 'react'
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
} from 'firebase/auth'
import { auth } from './firebase'

function messageFor(code) {
  switch (code) {
    case 'auth/invalid-email':         return "Adresse e-mail invalide."
    case 'auth/invalid-credential':    return "E-mail ou mot de passe incorrect."
    case 'auth/email-already-in-use':  return "Un compte existe déjà avec cet e-mail."
    case 'auth/weak-password':         return "Mot de passe trop court (6 caractères minimum)."
    case 'auth/too-many-requests':     return "Trop de tentatives. Réessaie dans quelques minutes."
    case 'auth/network-request-failed':return "Pas de connexion au serveur."
    default:                           return "Erreur : " + code
  }
}

export default function Login() {
  const [isNewAccount, setIsNewAccount] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      if (isNewAccount) {
        await createUserWithEmailAndPassword(auth, email, password)
      } else {
        await signInWithEmailAndPassword(auth, email, password)
      }
    } catch (err) {
      setError(messageFor(err.code))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="auth">
      <form className="card" onSubmit={handleSubmit}>
        <h1>Smarthome</h1>
        <p className="muted">
          {isNewAccount ? "Crée ton compte." : "Connecte-toi à ton espace."}
        </p>

        <label htmlFor="email">Adresse e-mail</label>
        <input
          id="email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        <label htmlFor="password">Mot de passe</label>
        <input
          id="password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />

        <button className="primary" type="submit" disabled={busy}>
          {busy ? "Patiente…" : isNewAccount ? "Créer le compte" : "Se connecter"}
        </button>

        {error && <p className="error">{error}</p>}

        <p style={{ marginTop: 16 }}>
          <button
            type="button"
            className="link"
            onClick={() => { setIsNewAccount(!isNewAccount); setError('') }}
          >
            {isNewAccount ? "J'ai déjà un compte" : "Je n'ai pas encore de compte"}
          </button>
        </p>
      </form>
    </div>
  )
}