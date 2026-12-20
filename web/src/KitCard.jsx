import { useEffect, useState } from 'react'
import { ref, onValue, set, update, remove } from 'firebase/database'
import { db } from './firebase'
import { METRICS, STATES, THRESHOLDS, metricOf } from './catalog'
import { useConnection } from './useConnection'
import Thresholds from './Thresholds'
import History from './History'

const OFFLINE_AFTER = 120

function formatAge(seconds) {
  if (seconds < 60)    return `il y a ${seconds} s`
  if (seconds < 3600)  return `il y a ${Math.floor(seconds / 60)} min`
  if (seconds < 86400) return `il y a ${Math.floor(seconds / 3600)} h`
  return `il y a ${Math.floor(seconds / 86400)} j`
}

export default function KitCard({ kitId, uid }) {
  const [name, setName] = useState('')
  const [measures, setMeasures] = useState(null)
  const [lights, setLights] = useState({})
  const [states, setStates] = useState(null)
  const [alerts, setAlerts] = useState(null)
  const [now, setNow] = useState(() => Math.floor(Date.now() / 1000))
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState('')
  const [confirming, setConfirming] = useState(false)
  const [removing, setRemoving] = useState(false)
  const [error, setError] = useState('')
  const connected = useConnection()

  useEffect(() => {
    const stoppers = [
      onValue(ref(db, `kits/${kitId}/name`),     (s) => setName(s.val() || '')),
      onValue(ref(db, `kits/${kitId}/measures`), (s) => setMeasures(s.val())),
      onValue(ref(db, `kits/${kitId}/lights`),   (s) => setLights(s.val() || {})),
      onValue(ref(db, `kits/${kitId}/states`),   (s) => setStates(s.val())),
      onValue(ref(db, `kits/${kitId}/alerts`),   (s) => setAlerts(s.val())),
    ]
    return () => stoppers.forEach((stop) => stop())
  }, [kitId])

  useEffect(() => {
    const timer = setInterval(() => setNow(Math.floor(Date.now() / 1000)), 10000)
    return () => clearInterval(timer)
  }, [])

  const age = measures ? Math.max(0, now - measures.ts) : null
  const online = age !== null && age < OFFLINE_AFTER
  const anyLightOn = Object.values(lights).some((light) => light.desired === true)

  const liveMetrics = METRICS.filter((m) => typeof measures?.[m.key] === 'number')
  const liveStates  = STATES.filter((s) => typeof states?.[s.key] === 'boolean')
  const missing = measures
    ? [
        ...METRICS.filter((m) => typeof measures[m.key] !== 'number'),
        ...STATES.filter((s) => typeof states?.[s.key] !== 'boolean'),
      ]
    : []

  const breaches = []
  if (measures && alerts && connected && online) {
    for (const rule of THRESHOLDS) {
      const limit = alerts[rule.key]
      const metric = metricOf(rule.metric)
      const value = measures[rule.metric]
      if (typeof limit !== 'number' || typeof value !== 'number' || !metric) continue
      const broken = rule.kind === 'max' ? value > limit : value < limit
      if (broken) {
        breaches.push(
          `${metric.label} de ${value.toFixed(metric.decimals)} ${metric.unit}, ` +
          `${rule.kind === 'max' ? 'au-dessus' : 'sous'} le seuil de ${limit} ${metric.unit}.`
        )
      }
    }
  }

  const cardClass = ['kit', anyLightOn && 'warm', breaches.length > 0 && 'alarming']
    .filter(Boolean)
    .join(' ')

  function toggle(lightId, isOn) {
    update(ref(db, `kits/${kitId}/lights/${lightId}`), {
      desired: !isOn,
      ts: Math.floor(Date.now() / 1000),
    })
  }

  async function saveName(event) {
    event.preventDefault()
    const value = draft.trim().slice(0, 40)
    if (value) await set(ref(db, `kits/${kitId}/name`), value)
    setEditing(false)
  }

  async function unlink() {
    setRemoving(true)
    setError('')
    try {
      // L'ordre compte : chaque suppression exige d'être propriétaire,
      // et la dernière nous retire ce statut.
      await remove(ref(db, `kits/${kitId}/name`))
      await remove(ref(db, `kits/${kitId}/measures`))
      await remove(ref(db, `kits/${kitId}/history`))
      await remove(ref(db, `kits/${kitId}/states`))
      await remove(ref(db, `kits/${kitId}/alerts`))
      await remove(ref(db, `users/${uid}/kits/${kitId}`))
      await remove(ref(db, `kits/${kitId}/owner`))
    } catch {
      setError("Le retrait a échoué. Réessayez.")
      setRemoving(false)
      setConfirming(false)
    }
  }

  return (
    <article className={cardClass}>
      <div className="kit-top">
        {editing ? (
          <form className="rename" onSubmit={saveName}>
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              maxLength={40}
              autoFocus
              onBlur={saveName}
            />
          </form>
        ) : (
          <button
            type="button"
            className="kit-name"
            onClick={() => { setDraft(name); setEditing(true) }}
            title="Renommer"
          >
            {name || 'Nommer ce kit'}
          </button>
        )}

        <span className="status">
          <span className={connected && online ? 'dot live' : 'dot'} />
          {!connected ? 'État inconnu' : online ? 'En ligne' : 'Hors ligne'}
        </span>
      </div>

      <code className="kit-id">{kitId}</code>

      {breaches.length > 0 && (
        <div className="alarm" role="alert">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M12 3.6 1.8 20.4h20.4L12 3.6Z" stroke="currentColor"
                  strokeWidth="1.8" strokeLinejoin="round" />
            <path d="M12 10v4.3M12 17.4v.1" stroke="currentColor"
                  strokeWidth="1.8" strokeLinecap="round" />
          </svg>
          <div>
            {breaches.map((text) => <p key={text}>{text}</p>)}
          </div>
        </div>
      )}

      {liveMetrics.length > 0 && (
        <div className="readings">
          {liveMetrics.map((metric) => (
            <div className="reading" key={metric.key}>
              <span className="num">{measures[metric.key].toFixed(metric.decimals)}</span>
              <span className="unit">{metric.unit}</span>
              <span className="label">{metric.label}</span>
            </div>
          ))}
        </div>
      )}

      {liveStates.length > 0 && (
        <div className="states">
          {liveStates.map((item) => (
            <span className={states[item.key] ? 'state on' : 'state'} key={item.key}>
              {item.label}
              <strong>{states[item.key] ? item.on : item.off}</strong>
            </span>
          ))}
        </div>
      )}

      {missing.length > 0 && (
        <p className="not-equipped">
          Non équipé : {missing.map((item) => item.label.toLowerCase()).join(', ')}
        </p>
      )}

      <p className="freshness">
        {measures ? `Dernière mesure ${formatAge(age)}` : 'Aucune mesure reçue'}
      </p>

      <div className="lamps">
        {Object.entries(lights).map(([lightId, light]) => {
          const isOn = light.desired === true
          const pending = light.desired !== light.actual
          return (
            <div className={isOn ? 'lamp on' : 'lamp'} key={lightId}>
              <span className="lamp-name">{lightId}</span>
              {pending && <span className="lamp-pending">en cours</span>}
              <span className="lamp-state">{isOn ? 'Allumée' : 'Éteinte'}</span>
              <button
                type="button"
                className="switch"
                role="switch"
                aria-checked={isOn}
                aria-label={`Lampe ${lightId}`}
                disabled={!connected}
                title={connected ? undefined : "Commande indisponible hors ligne"}
                onClick={() => toggle(lightId, isOn)}
              >
                <span className="knob" />
              </button>
            </div>
          )
        })}
      </div>

      <Thresholds kitId={kitId} alerts={alerts} />

      <History kitId={kitId} />

      <div className="kit-foot">
        {confirming ? (
          <>
            <p className="muted">
              Le kit sera détaché de votre compte et ses relevés effacés.
              Il pourra ensuite être relié à un autre compte avec son code.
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
          <button type="button" className="link quiet" onClick={() => setConfirming(true)}>
            Retirer ce kit
          </button>
        )}
        {error && <p className="error">{error}</p>}
      </div>
    </article>
  )
}