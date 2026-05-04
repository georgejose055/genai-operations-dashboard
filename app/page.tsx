'use client'

import { useState } from 'react'
import PipelineDashboard from '@/components/PipelineDashboard'
import StreamingChat from '@/components/StreamingChat'
import DatasetAnalyzer from '@/components/DatasetAnalyzer'

type Row = Record<string, string | number>

export default function Home() {
  const [sharedData, setSharedData] = useState<Row[]>([])
  const [sharedHeaders, setSharedHeaders] = useState<string[]>([])
  const [sharedFileName, setSharedFileName] = useState('')

  return (
    <main className="min-h-screen bg-slate-950 text-white p-6">
      <div className="max-w-6xl mx-auto">

        <PipelineDashboard />

        <StreamingChat
          data={sharedData}
          headers={sharedHeaders}
          fileName={sharedFileName}
        />

        <DatasetAnalyzer
          onDataLoad={(rows, cols, name) => {
            setSharedData(rows)
            setSharedHeaders(cols)
            setSharedFileName(name)
          }}
        />

      </div>
    </main>
  )
}