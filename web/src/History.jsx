import { useEffect, useMemo, useRef, useState } from 'react'
import { ref, query, orderByKey, limitToLast, onValue } from 'firebase/database'
import { db } from './firebase'
import { METRICS } from './catalog'

const RANGES = [
  { id: '6h',  label: '6 h',     seconds: 6 * 3600 },
  { id: '24h', label: '24 h',    seconds: 24 * 3600 },
  { id: '7d',  label: '7 jours', seconds: 7 * 86400 },
]

function clock(ts) {
  return new Date(ts * 1000).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
}

function stamp(ts) {
  return new Date(ts * 1000).toLocaleString('fr-FR', {
    day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit',
  })
}

function LineChart({ metric, points }) {
  const [active, setActive] = useState(null)
  const frameRef = useRef(null)

  const W = 680, H = 150
  const padL = 48, padR = 14, padT = 14, padB = 24

  const geo = useMemo(() => {
    if (points.length < 2) return null

    const values = points.map((p) => p[metric.key])
    const firstTs = points[0].ts
    const lastTs = points[points.length - 1].ts

    let lo = Math.min(...values)
    let hi = Math.max(...values)
    if (hi === lo) { lo -= 1; hi += 1 }

    const margin = (hi - lo) * 0.12
    const bottom = lo - margin
    const top = hi + margin

    const x = (ts) => padL + ((ts - firstTs) / (lastTs - firstTs)) * (W - padL - padR)
    const y = (v) => padT + (1 - (v - bottom) / (top - bottom)) * (H - padT - padB)

    const path = points
      .map((p, i) => `${i ? 'L' : 'M'}${x(p.ts).toFixed(1)} ${y(p[metric.key]).toFixed(1)}`)
      .join(' ')

    return { x, y, lo, hi, firstTs, lastTs, path }
  }, [points, metric])

  if (!geo) {
    return (
      <div className="chart">
        <p className="chart-label">{metric.label}</p>
        <p className="muted">Pas assez de points sur cette période.</p>
      </div>
    )
  }

  function handlePointer(event) {
    const box = frameRef.current.getBoundingClientRect()
    const atX = ((event.clientX - box.left) / box.width) * W
    const target =
      geo.firstTs + ((atX - padL) / (W - padL - padR)) * (geo.lastTs - geo.firstTs)

    let nearest = 0
    for (let i = 1; i < points.length; i++) {
      if (Math.abs(points[i].ts - target) < Math.abs(points[nearest].ts - target)) nearest = i
    }
    setActive(nearest)
  }

  const ticks = [geo.hi, (geo.hi + geo.lo) / 2, geo.lo]
  const hovered = active === null ? null : points[active]
  const tipLeft = hovered ? Math.min(92, Math.max(8, (geo.x(hovered.ts) / W) * 100)) : 0

  return (
    <div className="chart" ref={frameRef}>
      <p className="chart-label">{metric.label}</p>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        onPointerMove={handlePointer}
        onPointerLeave={() => setActive(null)}
        onPointerCancel={() => setActive(null)}
        role="img"
        aria-label={`${metric.label}, de ${stamp(geo.firstTs)} à ${stamp(geo.lastTs)}`}
      >
        {ticks.map((value) => (
          <g key={value}>
            <line className="grid" x1={padL} x2={W - padR} y1={geo.y(value)} y2={geo.y(value)} />
            <text className="tick" x={padL - 8} y={geo.y(value) + 3.5} textAnchor="end">
              {value.toFixed(metric.decimals)}
            </text>
          </g>
        ))}

        <text className="tick" x={padL} y={H - 6}>{clock(geo.firstTs)}</text>
        <text className="tick" x={W - padR} y={H - 6} textAnchor="end">{clock(geo.lastTs)}</text>

        <path d={geo.path} fill="none" stroke={metric.color} strokeWidth="2"
              strokeLinejoin="round" strokeLinecap="round" />

        {hovered && (
          <>
            <line className="crosshair" x1={geo.x(hovered.ts)} x2={geo.x(hovered.ts)}
                  y1={padT} y2={H - padB} />
            <circle cx={geo.x(hovered.ts)} cy={geo.y(hovered[metric.key])} r="4"
                    fill={metric.color} stroke="var(--panel)" strokeWidth="2" />
          </>
        )}
      </svg>

      {hovered && (
        <div className="tip" style={{ left: `${tipLeft}%` }}>
          <strong>{hovered[metric.key].toFixed(metric.decimals)} {metric.unit}</strong>
          <span>{stamp(hovered.ts)}</span>
        </div>
      )}
    </div>
  )
}

export default function History({ kitId }) {
  const [all, setAll] = useState([])
  const [rangeId, setRangeId] = useState('24h')

  useEffect(() => {
    const recent = query(ref(db, `kits/${kitId}/history`), orderByKey(), limitToLast(1500))
    return onValue(recent, (snapshot) => {
      const rows = []
      snapshot.forEach((child) => {
        const point = child.val()
        if (point && typeof point.ts === 'number') rows.push(point)
      })
      rows.sort((a, b) => a.ts - b.ts)
      setAll(rows)
    })
  }, [kitId])

  const range = RANGES.find((r) => r.id === rangeId)
  const since = Math.floor(Date.now() / 1000) - range.seconds
  const points = all.filter((p) => p.ts >= since)
  const available = METRICS.filter((m) => points.some((p) => typeof p[m.key] === 'number'))

  return (
    <section className="history">
      <div className="history-head">
        <h3>Historique</h3>
        <div className="ranges">
          {RANGES.map((r) => (
            <button
              type="button"
              key={r.id}
              className={r.id === rangeId ? 'range active' : 'range'}
              onClick={() => setRangeId(r.id)}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {available.length === 0 ? (
        <p className="muted">Aucun relevé sur cette période.</p>
      ) : (
        <>
          {available.map((metric) => (
            <LineChart
              key={metric.key}
              metric={metric}
              points={points.filter((p) => typeof p[metric.key] === 'number')}
            />
          ))}

          <details className="table-view">
            <summary>Voir les valeurs</summary>
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Heure</th>
                    {available.map((m) => <th key={m.key}>{m.label}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {[...points].reverse().map((p) => (
                    <tr key={p.ts}>
                      <td>{stamp(p.ts)}</td>
                      {available.map((m) => (
                        <td key={m.key}>
                          {typeof p[m.key] === 'number'
                            ? `${p[m.key].toFixed(m.decimals)} ${m.unit}`
                            : '—'}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </>
      )}
    </section>
  )
}