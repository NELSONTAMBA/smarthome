import { useEffect, useState } from 'react'
import { ref, onValue, update } from 'firebase/database'
import { db } from './firebase'
import { METRICS, STATES, THRESHOLDS, metricOf } from './catalog'
import { useConnection } from './useConnection'
import History from './History'

const OFFLINE_AFTER = 120

function formatAge(seconds) {
  if (seconds < 60)    return `il y a ${seconds} s`
  if (seconds < 3600)  return `il y a ${Math.floor(seconds / 60)} min`
  if (seconds < 86400) return `il y a ${Math.floor(seconds / 3600)} h`
  return `il y a ${Math.floor(seconds / 86400)} j`
}

export default function KitCard({ kitId, uid }) {
  const [owner, setOwner] = useState(null)
  const [denied, setDenied] = useState(false)
  const [name, setName] = useState('')
  const [measures, setMeasures] = useState(null)
  const [lights, setLights] = useState({})
  const [states, setStates] = useState(null)
  const [alerts, setAlerts] = useState(null)
  const [now, setNow] = useState(() => Math.floor(Date.now() / 1000))
  const connected = useConnection()

  useEffect(() => {
    const quiet = () => {}
    const stoppers = [
      onValue(ref(db, `kits/${kitId}/owner`),
        (s) => { setOwner(s.val()); setDenied(false) },
        () => setDenied(true)),
      onValue(ref(db, `kits/${kitId}/name`),     (s) => setName(s.val() || ''), quiet),
      onValue(ref(db, `kits/${kitId}/measures`), (s) => setMeasures(s.val()), quiet),
      onValue(ref(db, `kits/${kitId}/lights`),   (s) => setLights(s.val() || {}), quiet),
      onValue(ref(db, `kits/${kitId}/states`),   (s) => setStates(s.val()), quiet),
      onValue(ref(db, `kits/${kitId}/alerts`),   (s) => setAlerts(s.val()), quiet),
    ]
    return () => stoppers.forEach((stop) => stop())
  }, [kitId])

  useEffect(() => {
    const timer = setInterval(() => setNow(Math.floor(Date.now() / 1000)), 10000)
    return () => clearInterval(timer)
  }, [])

  if (denied) {
    return (
      <article className="kit">
        <div className="kit-top"><h2>Accès retiré</h2></div>
        <code className="kit-id">{kitId}</code>
        <p className="muted" style={{ marginTop: 12 }}>
          Ce kit ne vous est plus partagé. Vous pouvez le retirer de votre liste
          depuis l'onglet Gérer.
        </p>
      </article>
    )
  }

  const isOwner = owner?.uid === uid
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

  return (
    <article className={cardClass}>
      <div className="kit-top">
        <h2>{name || 'Kit sans nom'}</h2>
        {!isOwner && <span className="badge">Partagé avec vous</span>}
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

      <History kitId={kitId} />
    </article>
  )
}