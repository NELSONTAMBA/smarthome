import { useEffect, useState } from 'react'
import { ref, set } from 'firebase/database'
import { db } from './firebase'
import { THRESHOLDS, metricOf } from './catalog'

export default function Thresholds({ kitId, alerts }) {
  const [draft, setDraft] = useState({})
  const [busy, setBusy] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const next = {}
    for (const rule of THRESHOLDS) {
      const current = alerts ? alerts[rule.key] : undefined
      next[rule.key] = {
        on: typeof current === 'number',
        value: typeof current === 'number' ? String(current) : String(rule.fallback),
      }
    }
    setDraft(next)
  }, [alerts])

  function update(key, patch) {
    setSaved(false)
    setError('')
    setDraft((previous) => ({ ...previous, [key]: { ...previous[key], ...patch } }))
  }

  async function save(event) {
    event.preventDefault()

    const payload = {}
    const byMetric = {}

    for (const rule of THRESHOLDS) {
      if (!draft[rule.key]?.on) continue
      const value = Number(draft[rule.key].value)
      if (!Number.isFinite(value)) {
        setError(`Valeur manquante pour « ${rule.label} ».`)
        return
      }
      payload[rule.key] = value
      byMetric[rule.metric] = { ...byMetric[rule.metric], [rule.kind]: value }
    }

    for (const [metricKey, pair] of Object.entries(byMetric)) {
      if (pair.min !== undefined && pair.max !== undefined && pair.min >= pair.max) {
        setError(`Pour « ${metricOf(metricKey).label} », le minimum doit rester inférieur au maximum.`)
        return
      }
    }

    setBusy(true)
    setError('')
    try {
      await set(
        ref(db, `kits/${kitId}/alerts`),
        Object.keys(payload).length > 0 ? payload : null
      )
      setSaved(true)
    } catch {
      setError("Enregistrement refusé. Vérifiez les valeurs.")
    } finally {
      setBusy(false)
    }
  }

  return (
    <details className="thresholds">
      <summary>Seuils d'alerte</summary>

      <form onSubmit={save}>
        {THRESHOLDS.map((rule) => {
          const metric = metricOf(rule.metric)
          if (!metric) return null
          return (
            <div className="threshold" key={rule.key}>
              <label className="check">
                <input
                  type="checkbox"
                  checked={draft[rule.key]?.on || false}
                  onChange={(e) => update(rule.key, { on: e.target.checked })}
                />
                <span>{rule.label}</span>
              </label>

              <span className="threshold-value">
                <input
                  type="number"
                  step={rule.step}
                  value={draft[rule.key]?.value ?? ''}
                  disabled={!draft[rule.key]?.on}
                  onChange={(e) => update(rule.key, { value: e.target.value })}
                  aria-label={`${rule.label} en ${metric.unit}`}
                />
                <span className="unit">{metric.unit}</span>
              </span>
            </div>
          )
        })}

        <div className="threshold-actions">
          <button type="submit" className="ghost" disabled={busy}>
            {busy ? "Enregistrement…" : "Enregistrer les seuils"}
          </button>
          {saved && <span className="ok-inline">Enregistré</span>}
        </div>

        {error && <p className="error">{error}</p>}
      </form>

      <p className="muted threshold-note">
        La carte lit ces seuils directement : l'alerte fonctionne même si aucun
        navigateur n'est ouvert.
      </p>
    </details>
  )
}