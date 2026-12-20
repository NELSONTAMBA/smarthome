import { useState } from 'react'
import { ref, set } from 'firebase/database'
import { db } from './firebase'

export default function PairKit({ uid, onPaired }) {
  const [kitId, setKitId] = useState('')
  const [code, setCode] = useState('')
  const [label, setLabel] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setBusy(true)

    const id = kitId.trim()
    const secret = code.trim().toUpperCase()
    const name = label.trim().slice(0, 40)

    try {
      try {
        await set(ref(db, `kits/${id}/owner`), { uid, code: secret })
      } catch {
        // Déjà revendiqué. L'écriture suivante tranchera.
      }

      // Les règles n'autorisent ceci qu'au propriétaire du kit.
      await set(ref(db, `users/${uid}/kits/${id}`), true)

      if (name) await set(ref(db, `kits/${id}/name`), name)

      setKitId('')
      setCode('')
      setLabel('')
      if (onPaired) onPaired()
    } catch {
      setError("Ce kit n'a pas pu être lié. Vérifiez l'identifiant et le code.")
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="panel" onSubmit={handleSubmit}>
      <h2>Ajouter un kit</h2>
      <p className="muted">
        L'identifiant et le code sont imprimés sur l'étiquette du boîtier.
      </p>

      <div className="field">
        <label htmlFor="kitId">Identifiant du kit</label>
        <input
          id="kitId"
          value={kitId}
          onChange={(e) => setKitId(e.target.value)}
          placeholder="k_…"
          spellCheck="false"
          required
        />
      </div>

      <div className="field">
        <label htmlFor="code">Code</label>
        <input
          id="code"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="XXXXXXXX"
          spellCheck="false"
          required
        />
      </div>

      <div className="field">
        <label htmlFor="label">Nom de la pièce</label>
        <input
          id="label"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          placeholder="Salon"
          maxLength={40}
        />
      </div>

      <button className="primary" type="submit" disabled={busy}>
        {busy ? "Vérification…" : "Lier le kit"}
      </button>

      {error && <p className="error">{error}</p>}
    </form>
  )
}