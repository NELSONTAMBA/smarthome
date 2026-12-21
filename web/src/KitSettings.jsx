import { useEffect, useState } from 'react'
import { ref, onValue, set, remove } from 'firebase/database'
import { db } from './firebase'
import Thresholds from './Thresholds'
import Share from './Share'

export default function KitSettings({ kitId, uid }) {
  const [owner, setOwner] = useState(null)
  const [denied, setDenied] = useState(false)
  const [name, setName] = useState('')
  const [draft, setDraft] = useState('')
  const [alerts, setAlerts] = useState(null)
  const [savedName, setSavedName] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [removing, setRemoving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const quiet = () => {}
    const stoppers = [
      onValue(ref(db, `kits/${kitId}/owner`),
        (s) => { setOwner(s.val()); setDenied(false) },
        () => setDenied(true)),
      onValue(ref(db, `kits/${kitId}/name`),   (s) => setName(s.val() || ''), quiet),
      onValue(ref(db, `kits/${kitId}/alerts`), (s) => setAlerts(s.val()), quiet),
    ]
    return () => stoppers.forEach((stop) => stop())
  }, [kitId])

  useEffect(() => { setDraft(name) }, [name])

  const isOwner = owner?.uid === uid

  async function forget() {
    await remove(ref(db, `users/${uid}/kits/${kitId}`))
  }

  async function saveName(event) {
    event.preventDefault()
    const value = draft.trim().slice(0, 40)
    if (!value) return
    setError('')
    try {
      await set(ref(db, `kits/${kitId}/name`), value)
      setSavedName(true)
      setTimeout(() => setSavedName(false), 2000)
    } catch {
      setError("Le nom n'a pas pu être enregistré.")
    }
  }

  async function unlink() {
    setRemoving(true)
    setError('')
    try {
      if (isOwner) {
        // L'ordre compte : chaque suppression exige d'être propriétaire,
        // et la dernière nous retire ce statut.
        await remove(ref(db, `kits/${kitId}/name`))
        await remove(ref(db, `kits/${kitId}/measures`))
        await remove(ref(db, `kits/${kitId}/history`))
        await remove(ref(db, `kits/${kitId}/states`))
        await remove(ref(db, `kits/${kitId}/alerts`))
        await remove(ref(db, `kits/${kitId}/guests`))
        await remove(ref(db, `kits/${kitId}/shareCode`))
        await remove(ref(db, `users/${uid}/kits/${kitId}`))
        await remove(ref(db, `kits/${kitId}/owner`))
      } else {
        await remove(ref(db, `kits/${kitId}/guests/${uid}`))
        await remove(ref(db, `users/${uid}/kits/${kitId}`))
      }
    } catch {
      setError("Le retrait a échoué. Réessayez.")
      setRemoving(false)
      setConfirming(false)
    }
  }

  if (denied) {
    return (
      <section className="panel">
        <h2>Accès retiré</h2>
        <code className="kit-id">{kitId}</code>
        <p className="muted" style={{ marginTop: 12 }}>
          Ce kit ne vous est plus partagé.
        </p>
        <div className="block">
          <button type="button" className="ghost" onClick={forget}>
            Retirer de ma liste
          </button>
        </div>
      </section>
    )
  }

  return (
    <section className="panel">
      <div className="settings-head">
        <h2>{name || 'Kit sans nom'}</h2>
        {!isOwner && <span className="badge">Partagé avec vous</span>}
      </div>
      <code className="kit-id">{kitId}</code>

      {isOwner && (
        <div className="block">
          <h4>Nom</h4>
          <form className="rename-row" onSubmit={saveName}>
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              maxLength={40}
              placeholder="Salon"
            />
            <button type="submit" className="ghost">Renommer</button>
            {savedName && <span className="ok-inline">Enregistré</span>}
          </form>
        </div>
      )}

      {isOwner && <Thresholds kitId={kitId} alerts={alerts} />}
      {isOwner && <Share kitId={kitId} />}

      <div className="block">
        <h4>Retrait</h4>
        {confirming ? (
          <>
            <p className="muted">
              {isOwner
                ? "Le kit sera détaché de votre compte et ses relevés effacés. Il pourra ensuite être relié à un autre compte avec son code."
                : "Vous perdrez l'accès à ce kit. Son propriétaire pourra vous le repartager."}
            </p>
            <div className="foot-actions">
              <button type="button" className="danger" onClick={unlink} disabled={removing}>
                {removing ? "Retrait…" : "Confirmer le retrait"}
              </button>
              <button type="button" className="link quiet" onClick={() => setConfirming(false)}>
                Annuler
              </button>
            </div>
          </>
        ) : (
          <>
            <p className="muted">
              {isOwner
                ? "Détache le kit de votre compte et efface ses relevés."
                : "Retire ce kit partagé de votre liste."}
            </p>
            <button type="button" className="danger" onClick={() => setConfirming(true)}>
              Retirer ce kit
            </button>
          </>
        )}
      </div>

      {error && <p className="error">{error}</p>}
    </section>
  )
}