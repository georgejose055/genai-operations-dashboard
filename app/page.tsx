'use client'

import { useState } from 'react'
import PipelineDashboard from '@/components/PipelineDashboard'
import StreamingChat from '@/components/StreamingChat'
import DatasetAnalyzer from '@/components/DatasetAnalyzer'
import HumanEscalation from '@/components/HumanEscalation'

type Row = Record<string, string | number>

export default function Home() {
  const [datasetRows, setDatasetRows] = useState<Row[]>([])
  const [datasetHeaders, setDatasetHeaders] = useState<string[]>([])
  const [datasetFileName, setDatasetFileName] = useState('')

  function handleDataLoad(rows: Row[], cols: string[], fileName: string) {
    setDatasetRows(rows)
    setDatasetHeaders(cols)
    setDatasetFileName(fileName)
  }

  return (
    <main className="min-h-screen bg-slate-950 text-white">
      {/* Header */}
      <div className="border-b border-slate-800 bg-slate-900/80 backdrop-blur-sm sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between">
          <div>
            <h1 className="text-base font-bold text-white tracking-tight">
              GenAI Operations Dashboard
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">
              Real-time pipeline monitoring · LLM health · Streaming inference
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
            <span className="text-xs text-green-400 font-medium">Live</span>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        <PipelineDashboard />
        <StreamingChat
          data={datasetRows}
          headers={datasetHeaders}
          fileName={datasetFileName}
        />
        <DatasetAnalyzer onDataLoad={handleDataLoad} />
      </div>

      {/* Human Escalation — floating, always visible */}
      <HumanEscalation />
    </main>
  )
}