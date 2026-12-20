import { useState } from 'react'
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
} from 'firebase/auth'
import { auth } from './firebase'
import Logo from './Logo'
import ThemeToggle from './ThemeToggle'

function messageFor(code) {
  switch (code) {
    case 'auth/invalid-email':          return "Adresse e-mail invalide."
    case 'auth/missing-email':          return "Indiquez votre adresse e-mail."
    case 'auth/invalid-credential':     return "E-mail ou mot de passe incorrect."
    case 'auth/email-already-in-use':   return "Un compte existe déjà avec cet e-mail."
    case 'auth/weak-password':          return "Mot de passe trop court (6 caractères minimum)."
    case 'auth/too-many-requests':      return "Trop de tentatives. Réessayez dans quelques minutes."
    case 'auth/network-request-failed': return "Pas de connexion au serveur."
    default:                            return "Erreur : " + code
  }
}

const TITLES = {
  signin: "Retrouvez vos kits et pilotez vos lumières.",
  signup: "Un compte, puis le code imprimé sur votre kit.",
  reset:  "Indiquez votre adresse, nous vous envoyons un lien.",
}

export default function Login() {
  const [mode, setMode] = useState('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [revealed, setRevealed] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)

  function switchTo(next) {
    setMode(next)
    setError('')
    setNotice('')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setNotice('')
    setBusy(true)
    try {
      if (mode === 'signup') {
        await createUserWithEmailAndPassword(auth, email, password)
      } else if (mode === 'signin') {
        await signInWithEmailAndPassword(auth, email, password)
      } else {
        await sendPasswordResetEmail(auth, email)
        setNotice(
          "Si un compte existe avec cette adresse, le lien vient de partir. " +
          "Pensez à regarder dans les indésirables."
        )
      }
    } catch (err) {
      setError(messageFor(err.code))
    } finally {
      setBusy(false)
    }
  }

  const buttonLabel = {
    signin: "Se connecter",
    signup: "Créer le compte",
    reset:  "Envoyer le lien",
  }[mode]

  return (
    <div className="auth">
      <form className="panel" onSubmit={handleSubmit}>
        <div className="auth-head">
          <Logo size={30} />
          <h1>Smarthome</h1>
          <ThemeToggle />
        </div>

        <p className="muted">{TITLES[mode]}</p>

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

        {mode !== 'reset' && (
          <div className="field">
            <label htmlFor="password">Mot de passe</label>
            <div className="with-action">
              <input
                id="password"
                type={revealed ? 'text' : 'password'}
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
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
        )}

        <button className="primary" type="submit" disabled={busy}>
          {busy ? "Patientez…" : buttonLabel}
        </button>

        {error && <p className="error">{error}</p>}
        {notice && <p className="notice">{notice}</p>}

        <div className="form-links">
          {mode === 'signin' && (
            <>
              <button type="button" className="link" onClick={() => switchTo('signup')}>
                Créer un compte
              </button>
              <button type="button" className="link quiet" onClick={() => switchTo('reset')}>
                Mot de passe oublié
              </button>
            </>
          )}
          {mode !== 'signin' && (
            <button type="button" className="link" onClick={() => switchTo('signin')}>
              Revenir à la connexion
            </button>
          )}
        </div>
      </form>
    </div>
  )
}