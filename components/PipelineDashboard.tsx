'use client'

import { useEffect, useState } from 'react'

interface Pipeline {
  name: string
  lastRun: string
  records: string
  status: 'HEALTHY' | 'WARNING' | 'FAILED'
  badge: string
}

interface Metric {
  label: string
  value: string
  threshold: string
  thresholdNum: number
  valueNum: number
  higherIsBetter: boolean
}

const PIPELINES: Pipeline[] = [
  { name: 'RAG Ingestion Pipeline',      lastRun: '2 min ago',  records: '14,820 records', status: 'HEALTHY',  badge: '✓ On Time' },
  { name: 'LLM Evaluation Batch',        lastRun: '8 min ago',  records: '3,400 records',  status: 'WARNING',  badge: '⚠ Delayed' },
  { name: 'Vector Store Sync',           lastRun: '5 min ago',  records: '98,000 records', status: 'HEALTHY',  badge: '✓ On Time' },
  { name: 'Hallucination Check Worker',  lastRun: '3 min ago',  records: '12,400 records', status: 'HEALTHY',  badge: '✓ On Time' },
]

const METRICS: Metric[] = [
  { label: 'Hallucination Rate', value: '2.9%',   threshold: 'Threshold: 5%',    thresholdNum: 5,    valueNum: 2.9,  higherIsBetter: false },
  { label: 'Avg Latency',        value: '414ms',  threshold: 'Threshold: 1000ms', thresholdNum: 1000, valueNum: 414,  higherIsBetter: false },
  { label: 'Drift Score',        value: '0.08',   threshold: 'Threshold: 0.15',   thresholdNum: 0.15, valueNum: 0.08, higherIsBetter: false },
  { label: 'Context Recall',     value: '87.2%',  threshold: 'Threshold: 85%',    thresholdNum: 85,   valueNum: 87.2, higherIsBetter: true  },
]

const statusStyle: Record<Pipeline['status'], string> = {
  HEALTHY: 'bg-green-900 text-green-300 border border-green-700',
  WARNING: 'bg-yellow-900 text-yellow-300 border border-yellow-700',
  FAILED:  'bg-red-900  text-red-300  border border-red-700',
}

const badgeStyle: Record<Pipeline['status'], string> = {
  HEALTHY: 'text-green-400',
  WARNING: 'text-yellow-400',
  FAILED:  'text-red-400',
}

export default function PipelineDashboard() {
  const [live, setLive] = useState(true)
  const [tick, setTick] = useState(0)

  // Pulse the "Live" badge every 3 seconds
  useEffect(() => {
    const id = setInterval(() => setTick(t => t + 1), 3000)
    return () => clearInterval(id)
  }, [])

  return (
    <div className="rounded-xl border border-slate-700 bg-slate-900 p-5 mb-6">

      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">GenAI Operations Dashboard</h1>
          <p className="text-slate-400 text-sm mt-0.5">
            Real-time pipeline monitoring · LLM health · Streaming inference
          </p>
        </div>
        <div className="flex items-center gap-2 bg-green-900 border border-green-700 text-green-300 text-sm font-semibold px-4 py-1.5 rounded-full">
          <span className={`w-2 h-2 rounded-full bg-green-400 ${tick % 2 === 0 ? 'opacity-100' : 'opacity-40'} transition-opacity duration-700`} />
          Live
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">

        {/* Pipeline Monitor */}
        <div className="rounded-xl bg-slate-800 border border-slate-700 p-5">
          <h2 className="text-base font-semibold text-white mb-4">📡 Pipeline Monitor</h2>
          <div className="space-y-3">
            {PIPELINES.map((p) => (
              <div
                key={p.name}
                className="flex items-center justify-between bg-slate-900 border border-slate-700 rounded-lg px-4 py-3"
              >
                <div>
                  <p className="text-sm font-medium text-white">{p.name}</p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Last run: {p.lastRun} · {p.records}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${statusStyle[p.status]}`}>
                    {p.status}
                  </span>
                  <span className={`text-xs ${badgeStyle[p.status]}`}>{p.badge}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Model Health */}
        <div className="rounded-xl bg-slate-800 border border-slate-700 p-5">
          <h2 className="text-base font-semibold text-white mb-4">🧠 Model Health</h2>
          <div className="grid grid-cols-2 gap-3">
            {METRICS.map((m) => {
              const isGood = m.higherIsBetter
                ? m.valueNum >= m.thresholdNum
                : m.valueNum <= m.thresholdNum
              return (
                <div
                  key={m.label}
                  className="bg-slate-900 border border-slate-700 rounded-xl p-4"
                >
                  <p className="text-xs text-slate-400 mb-1">{m.label}</p>
                  <p className={`text-2xl font-bold ${isGood ? 'text-green-400' : 'text-red-400'}`}>
                    {m.value}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">{m.threshold}</p>

                  {/* Mini progress bar */}
                  <div className="mt-2 h-1.5 rounded-full bg-slate-700 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${isGood ? 'bg-green-500' : 'bg-red-500'}`}
                      style={{
                        width: `${Math.min(
                          m.higherIsBetter
                            ? (m.valueNum / m.thresholdNum) * 80
                            : (1 - m.valueNum / m.thresholdNum) * 100,
                          100
                        )}%`
                      }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </div>

      </div>
    </div>
  )
}