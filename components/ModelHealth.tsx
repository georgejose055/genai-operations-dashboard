'use client'

import { useEffect, useState } from 'react'

type Metric = { label: string; value: number; unit: string; threshold: number }

const baseMetrics: Metric[] = [
  { label: 'Hallucination Rate', value: 3.2, unit: '%', threshold: 5 },
  { label: 'Avg Latency', value: 420, unit: 'ms', threshold: 1000 },
  { label: 'Drift Score', value: 0.08, unit: '', threshold: 0.15 },
  { label: 'Context Recall', value: 91.4, unit: '%', threshold: 85 },
]

export default function ModelHealth() {
  const [metrics, setMetrics] = useState(baseMetrics)

  useEffect(() => {
    const interval = setInterval(() => {
      setMetrics(prev =>
        prev.map(m => ({
          ...m,
          value: parseFloat(
            (m.value + (Math.random() - 0.5) * m.value * 0.05).toFixed(m.unit === '' ? 2 : 1)
          ),
        }))
      )
    }, 3000)
    return () => clearInterval(interval)
  }, [])

  return (
    <div className="rounded-xl border border-slate-700 bg-slate-900 p-5">
      <h2 className="text-lg font-semibold text-white mb-4">🧠 Model Health</h2>
      <div className="grid grid-cols-2 gap-3">
        {metrics.map(m => {
          const isGood = m.label === 'Context Recall' ? m.value >= m.threshold : m.value <= m.threshold
          return (
            <div key={m.label} className="rounded-lg bg-slate-800 border border-slate-700 p-4">
              <p className="text-xs text-slate-400 mb-1">{m.label}</p>
              <p className={`text-2xl font-bold ${isGood ? 'text-green-400' : 'text-red-400'}`}>
                {m.value}{m.unit}
              </p>
              <p className="text-xs text-slate-500 mt-1">Threshold: {m.threshold}{m.unit}</p>
            </div>
          )
        })}
      </div>
    </div>
  )
}