import { useState } from 'react'
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
} from 'firebase/auth'
import { auth } from './firebase'
import Logo from './Logo'
import ThemeToggle from './ThemeToggle'

function messageFor(code) {
  switch (code) {
    case 'auth/invalid-email':          return "Adresse e-mail invalide."
    case 'auth/invalid-credential':     return "E-mail ou mot de passe incorrect."
    case 'auth/email-already-in-use':   return "Un compte existe déjà avec cet e-mail."
    case 'auth/weak-password':          return "Mot de passe trop court (6 caractères minimum)."
    case 'auth/too-many-requests':      return "Trop de tentatives. Réessaie dans quelques minutes."
    case 'auth/network-request-failed': return "Pas de connexion au serveur."
    default:                            return "Erreur : " + code
  }
}

export default function Login() {
  const [isNewAccount, setIsNewAccount] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [revealed, setRevealed] = useState(false)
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
      <form className="panel" onSubmit={handleSubmit}>
        <div className="auth-head">
          <Logo size={30} />
          <h1>Smarthome</h1>
          <ThemeToggle />
        </div>

        <p className="muted">
          {isNewAccount
            ? "Un compte, puis le code imprimé sur votre kit."
            : "Retrouvez vos kits et pilotez vos lumières."}
        </p>

        <div className="field">
          <label htmlFor="email">Adresse e-mail</label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div className="field">
          <label htmlFor="password">Mot de passe</label>
          <div className="with-action">
            <input
              id="password"
              type={revealed ? 'text' : 'password'}
              autoComplete={isNewAccount ? 'new-password' : 'current-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <button
              type="button"
              className="reveal"
              onClick={() => setRevealed(!revealed)}
              aria-pressed={revealed}
            >
              {revealed ? 'Masquer' : 'Afficher'}
            </button>
          </div>
        </div>

        <button className="primary" type="submit" disabled={busy}>
          {busy ? "Patientez…" : isNewAccount ? "Créer le compte" : "Se connecter"}
        </button>

        {error && <p className="error">{error}</p>}

        <p className="switch-mode">
          <button
            type="button"
            className="link"
            onClick={() => { setIsNewAccount(!isNewAccount); setError('') }}
          >
            {isNewAccount ? "J'ai déjà un compte" : "Créer un compte"}
          </button>
        </p>
      </form>
    </div>
  )
}