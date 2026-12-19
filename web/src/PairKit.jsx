import { useState } from 'react'
import { ref, set } from 'firebase/database'
import { db } from './firebase'

export default function PairKit({ uid }) {
  const [kitId, setKitId] = useState('')
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [done, setDone] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setDone('')
    setBusy(true)

    const id = kitId.trim()
    const secret = code.trim().toUpperCase()

    try {
      // 1. Revendiquer le kit. Échoue si le code est faux,
      //    ou s'il appartient déjà à quelqu'un — y compris à nous.
      try {
        await set(ref(db, `kits/${id}/owner`), { uid, code: secret })
      } catch {
        // On ignore volontairement : l'écriture suivante tranchera.
      }

      // 2. L'ajouter à notre liste. Les règles n'autorisent cette
      //    écriture que si nous sommes bien le propriétaire du kit.
      //    C'est donc ici que se joue la vraie vérification.
      await set(ref(db, `users/${uid}/kits/${id}`), true)

      setDone('Kit lié.')
      setKitId('')
      setCode('')
    } catch {
      setError("Impossible de lier ce kit. Vérifie l'identifiant et le code.")
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="card" onSubmit={handleSubmit}>
      <h2>Ajouter un kit</h2>
      <p className="muted">
        Les deux valeurs sont imprimées sur l'étiquette du boîtier.
      </p>

      <label htmlFor="kitId">Identifiant du kit</label>
      <input
        id="kitId"
        value={kitId}
        onChange={(e) => setKitId(e.target.value)}
        placeholder="k_..."
        required
      />

      <label htmlFor="code">Code</label>
      <input
        id="code"
        value={code}
        onChange={(e) => setCode(e.target.value)}
        placeholder="XXXXXXXX"
        required
      />

      <button className="primary" type="submit" disabled={busy}>
        {busy ? "Vérification…" : "Lier le kit"}
      </button>

      {error && <p className="error">{error}</p>}
      {done && <p className="ok">{done}</p>}
    </form>
  )
}