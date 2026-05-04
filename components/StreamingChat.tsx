'use client'

import { useState, useRef, useEffect } from 'react'

type Row = Record<string, string | number>

interface Props {
  data?: Row[]
  headers?: string[]
  fileName?: string
}

interface Message {
  role: 'user' | 'assistant'
  content: string
}

export default function StreamingChat({ data = [], headers = [], fileName = '' }: Props) {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  function buildSystemPrompt(): string {
    let system = `You are a GenAI assistant for a data dashboard. You help users understand their data, pipelines, model health metrics, and answer analytical questions.`

    if (data.length > 0 && headers.length > 0) {
      const numericHeaders = headers.filter(h => {
        const sample = data.slice(0, 5).map(r => r[h])
        return sample.some(v => !isNaN(parseFloat(String(v))))
      })
      const textHeaders = headers.filter(h => !numericHeaders.includes(h))
      const sample = data.slice(0, 5)

      system += `

The user has loaded a CSV dataset into the dashboard:
- File name: "${fileName}"
- Total rows: ${data.length}
- Total columns: ${headers.length}
- All columns: ${headers.join(', ')}
- Text/category columns: ${textHeaders.join(', ') || 'none'}
- Numeric columns: ${numericHeaders.join(', ') || 'none'}
- First 5 rows of data:
${JSON.stringify(sample, null, 2)}
- Last 3 rows of data:
${JSON.stringify(data.slice(-3), null, 2)}

Use this real dataset context to answer all questions. Do NOT describe generic sensor or timestamp data — always reference the actual columns and values from this dataset.`
    }

    return system
  }

  async function sendMessage() {
    if (!input.trim() || loading) return

    const userMessage: Message = { role: 'user', content: input.trim() }
    const updatedMessages = [...messages, userMessage]
    setMessages(updatedMessages)
    setInput('')
    setLoading(true)

    const assistantMessage: Message = { role: 'assistant', content: '' }
    setMessages(prev => [...prev, assistantMessage])

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          system: buildSystemPrompt(),
          messages: updatedMessages
        })
      })

      const reader = res.body?.getReader()
      const decoder = new TextDecoder()
      if (!reader) return

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        const chunk = decoder.decode(value)
        setMessages(prev => {
          const updated = [...prev]
          updated[updated.length - 1] = {
            role: 'assistant',
            content: updated[updated.length - 1].content + chunk
          }
          return updated
        })
      }
    } finally {
      setLoading(false)
    }
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  return (
    <div className="rounded-xl border border-slate-700 bg-slate-900 p-5 mt-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-white">💬 Streaming LLM Interface</h2>
        {data.length > 0 && (
          <span className="text-xs bg-green-900 text-green-300 border border-green-700 px-3 py-1 rounded-full">
            📊 Dataset loaded: {fileName} ({data.length} rows)
          </span>
        )}
      </div>

      {/* Placeholder */}
      {messages.length === 0 && (
        <div className="bg-slate-800 rounded-xl p-4 mb-4 text-sm text-slate-400">
          {data.length > 0
            ? `Dataset "${fileName}" is loaded with ${data.length} rows and ${headers.length} columns (${headers.join(', ')}). Ask me anything about it!`
            : 'GenAI assistant online. Ask me about pipeline status, model performance, or anything else.'}
        </div>
      )}

      {/* Messages */}
      <div className="space-y-3 mb-4 max-h-[420px] overflow-y-auto pr-1">
        {messages.map((msg, i) => (
          <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[80%] rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
              msg.role === 'user'
                ? 'bg-blue-600 text-white'
                : 'bg-slate-800 text-slate-200 border border-slate-700'
            }`}>
              {msg.content}
              {loading && i === messages.length - 1 && msg.role === 'assistant' && (
                <span className="inline-block w-1.5 h-4 bg-blue-400 animate-pulse ml-1 align-middle" />
              )}
            </div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="flex gap-2">
        <input
          type="text"
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={
            data.length > 0
              ? `Ask about ${fileName}...`
              : 'Ask about pipeline status, model health...'
          }
          className="flex-1 bg-slate-800 border border-slate-600 text-white text-sm rounded-lg px-4 py-2.5 outline-none focus:border-blue-500 placeholder-slate-500"
        />
        <button
          onClick={sendMessage}
          disabled={loading || !input.trim()}
          className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg disabled:opacity-50 transition-colors"
        >
          {loading ? '...' : 'Send'}
        </button>
      </div>
    </div>
  )
}