// Catalogue du produit : tout ce qu'un kit peut mesurer, signaler et surveiller.


export const METRICS = [
  { key: 't', label: 'Température', unit: '°C',  decimals: 1, color: 'var(--chart-1)' },
  { key: 'l', label: 'Luminosité',  unit: 'lux', decimals: 0, color: 'var(--chart-2)' },
  // { key: 'h', label: 'Humidité',   unit: '%',   decimals: 0, color: 'var(--chart-3)' },
  // { key: 'g', label: 'Gaz',        unit: 'ppm', decimals: 0, color: 'var(--chart-4)' },
]

export const STATES = [
  { key: 'buzzer', label: 'Buzzer', on: 'Actif', off: 'Au repos' },
  // { key: 'door', label: 'Porte',  on: 'Ouverte', off: 'Fermée' },
]

export const THRESHOLDS = [
  { key: 'tempMax', metric: 't', kind: 'max', label: 'Température maximale', step: 0.5, fallback: 30 },
  { key: 'tempMin', metric: 't', kind: 'min', label: 'Température minimale', step: 0.5, fallback: 5 },
  { key: 'luxMin',  metric: 'l', kind: 'min', label: 'Luminosité minimale',  step: 10,  fallback: 50 },
]

export function metricOf(key) {
  return METRICS.find((metric) => metric.key === key)
}