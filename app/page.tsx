import PipelineMonitor from '@/components/PipelineMonitor'
import ModelHealth from '@/components/ModelHealth'
import ChatPanel from '@/components/ChatPanel'
import DatasetAnalyzer from '@/components/DatasetAnalyzer'

export default function Home() {
  return (
    <main className="min-h-screen p-6">
      <header className="mb-8 flex items-center justify-between border-b border-slate-700 pb-4">
        <div>
          <h1 className="text-2xl font-bold text-white">GenAI Operations Dashboard</h1>
          <p className="text-sm text-slate-400 mt-1">
            Real-time pipeline monitoring · LLM health · Streaming inference
          </p>
        </div>
        <span className="px-3 py-1 rounded-full text-xs font-semibold bg-green-900 text-green-300 border border-green-700">
          ● Live
        </span>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <PipelineMonitor />
        <ModelHealth />
      </div>

      <ChatPanel />
      <DatasetAnalyzer />
    </main>
  )
}