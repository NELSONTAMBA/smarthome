import { useEffect, useState } from 'react'
import { ref, onValue, update } from 'firebase/database'
import { db } from './firebase'

const OFFLINE_AFTER = 120 // secondes sans nouvelle mesure

function formatAge(seconds) {
  if (seconds < 60)    return `il y a ${seconds} s`
  if (seconds < 3600)  return `il y a ${Math.floor(seconds / 60)} min`
  if (seconds < 86400) return `il y a ${Math.floor(seconds / 3600)} h`
  return `il y a ${Math.floor(seconds / 86400)} j`
}

export default function KitCard({ kitId }) {
  const [name, setName] = useState('')
  const [measures, setMeasures] = useState(null)
  const [lights, setLights] = useState({})
  const [now, setNow] = useState(() => Math.floor(Date.now() / 1000))

  useEffect(() => {
    const unsubscribers = [
      onValue(ref(db, `kits/${kitId}/name`),     (s) => setName(s.val() || '')),
      onValue(ref(db, `kits/${kitId}/measures`), (s) => setMeasures(s.val())),
      onValue(ref(db, `kits/${kitId}/lights`),   (s) => setLights(s.val() || {})),
    ]
    return () => unsubscribers.forEach((stop) => stop())
  }, [kitId])

  useEffect(() => {
    const timer = setInterval(() => setNow(Math.floor(Date.now() / 1000)), 10000)
    return () => clearInterval(timer)
  }, [])

  const age = measures ? Math.max(0, now - measures.ts) : null
  const online = age !== null && age < OFFLINE_AFTER

  function toggle(lightId, isOn) {
    update(ref(db, `kits/${kitId}/lights/${lightId}`), {
      desired: !isOn,
      ts: Math.floor(Date.now() / 1000),
    })
  }

  return (
    <li className="card">
      <div className="kit-head">
        <div>
          <h2>{name || 'Kit sans nom'}</h2>
          <code className="muted">{kitId}</code>
        </div>
        <span className="muted">
          <span className={online ? 'dot on' : 'dot'} />
          {online ? 'En ligne' : 'Hors ligne'}
        </span>
      </div>

      <div className="stats">
        <div className="stat">
          <div className="muted">Température</div>
          <div className="value">
            {measures ? `${measures.t.toFixed(1)} °C` : '—'}
          </div>
        </div>
        <div className="stat">
          <div className="muted">Luminosité</div>
          <div className="value">
            {measures ? measures.l : '—'}
          </div>
        </div>
      </div>

      <p className="muted">
        {measures ? `Dernière mesure ${formatAge(age)}` : 'Aucune mesure reçue'}
      </p>

      {Object.entries(lights).map(([lightId, light]) => {
        const isOn = light.desired === true
        const pending = light.desired !== light.actual
        return (
          <div className="light" key={lightId}>
            <span>{lightId}</span>
            <span>
              {pending && <span className="pending">en cours…</span>}
              <button
                className={isOn ? 'switch on' : 'switch'}
                onClick={() => toggle(lightId, isOn)}
              >
                {isOn ? 'Allumée' : 'Éteinte'}
              </button>
            </span>
          </div>
        )
      })}
    </li>
  )
}