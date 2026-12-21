import { useEffect, useState } from 'react'
import { ref, onValue, set, remove } from 'firebase/database'
import { db } from './firebase'

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

function makeCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(8))
  return Array.from(bytes, (byte) => ALPHABET[byte % ALPHABET.length]).join('')
}

export default function Share({ kitId }) {
  const [shareCode, setShareCode] = useState(null)
  const [guests, setGuests] = useState({})
  const [copied, setCopied] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const stoppers = [
      onValue(ref(db, `kits/${kitId}/shareCode`), (s) => setShareCode(s.val()), () => {}),
      onValue(ref(db, `kits/${kitId}/guests`),    (s) => setGuests(s.val() || {}), () => {}),
    ]
    return () => stoppers.forEach((stop) => stop())
  }, [kitId])

  async function createCode() {
    setBusy(true)
    await set(ref(db, `kits/${kitId}/shareCode`), makeCode())
    setBusy(false)
  }

  async function revoke() {
    setBusy(true)
    await remove(ref(db, `kits/${kitId}/shareCode`))
    setBusy(false)
  }

  async function copyInvitation() {
    try {
      await navigator.clipboard.writeText(
        `Identifiant du kit : ${kitId}\nCode de partage : ${shareCode}`
      )
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  const guestList = Object.entries(guests)

  return (
    <div className="block">
      <h4>Partage</h4>

      {shareCode ? (
        <>
          <p className="muted">
            Transmettez ces deux valeurs. La personne les saisit dans « Ajouter un kit ».
          </p>
          <div className="share-code">
            <code>{shareCode}</code>
            <button type="button" className="ghost" onClick={copyInvitation}>
              {copied ? "Copié" : "Copier l'invitation"}
            </button>
          </div>
          <p className="muted">
            <button type="button" className="link quiet" onClick={revoke} disabled={busy}>
              Révoquer ce code
            </button>
            {' '}— les personnes déjà inscrites gardent leur accès.
          </p>
        </>
      ) : (
        <>
          <p className="muted">
            Aucun code actif. Générez-en un pour donner accès à ce kit, par exemple
            à quelqu'un de votre foyer.
          </p>
          <button type="button" className="ghost" onClick={createCode} disabled={busy}>
            Créer un code de partage
          </button>
        </>
      )}

      {guestList.length > 0 && (
        <div className="guests">
          {guestList.map(([guestUid, info]) => (
            <div className="guest" key={guestUid}>
              <span>{info.email}</span>
              <button
                type="button"
                className="link quiet"
                onClick={() => remove(ref(db, `kits/${kitId}/guests/${guestUid}`))}
              >
                Retirer l'accès
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}