'use client'

import { useEffect, useState } from 'react'

type Pipeline = {
  name: string
  status: 'healthy' | 'warning' | 'failed'
  lastRun: string
  records: number
  sla: string
}

const mockPipelines: Pipeline[] = [
  { name: 'RAG Ingestion Pipeline', status: 'healthy', lastRun: '2 min ago', records: 14820, sla: '✓ On Time' },
  { name: 'LLM Evaluation Batch', status: 'warning', lastRun: '15 min ago', records: 3400, sla: '⚠ Delayed' },
  { name: 'Vector Store Sync', status: 'healthy', lastRun: '5 min ago', records: 98000, sla: '✓ On Time' },
  { name: 'Hallucination Check Worker', status: 'failed', lastRun: '1 hr ago', records: 0, sla: '✗ Breached' },
]

const statusColors: Record<string, string> = {
  healthy: 'bg-green-900 text-green-300 border-green-700',
  warning: 'bg-yellow-900 text-yellow-300 border-yellow-700',
  failed: 'bg-red-900 text-red-300 border-red-700',
}

export default function PipelineMonitor() {
  const [pipelines, setPipelines] = useState(mockPipelines)

  useEffect(() => {
    const interval = setInterval(() => {
      setPipelines(prev =>
        prev.map(p =>
          p.name === 'LLM Evaluation Batch'
            ? { ...p, lastRun: Math.floor(Math.random() * 20) + ' min ago' }
            : p
        )
      )
    }, 5000)
    return () => clearInterval(interval)
  }, [])

  return (
    <div className="rounded-xl border border-slate-700 bg-slate-900 p-5">
      <h2 className="text-lg font-semibold text-white mb-4">📡 Pipeline Monitor</h2>
      <div className="space-y-3">
        {pipelines.map(p => (
          <div key={p.name} className="flex items-center justify-between rounded-lg bg-slate-800 px-4 py-3 border border-slate-700">
            <div>
              <p className="text-sm font-medium text-white">{p.name}</p>
              <p className="text-xs text-slate-400 mt-0.5">
                Last run: {p.lastRun} · {p.records.toLocaleString()} records
              </p>
            </div>
            <div className="flex flex-col items-end gap-1">
              <span className={`px-2 py-0.5 rounded-full text-xs font-semibold border ${statusColors[p.status]}`}>
                {p.status.toUpperCase()}
              </span>
              <span className="text-xs text-slate-400">{p.sla}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}