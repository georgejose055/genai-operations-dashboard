'use client'

import { useState } from 'react'

type EscalationType = 'email' | 'whatsapp' | 'admin' | null

interface EscalationTicket {
  id: string
  name: string
  email: string
  issue: string
  priority: 'low' | 'medium' | 'high' | 'critical'
  timestamp: string
  status: 'pending' | 'assigned' | 'resolved'
  type: EscalationType
}

const SUPPORT_EMAIL = 'support@genai-dashboard.com'
const WHATSAPP_NUMBER = '911234567890'
const ADMIN_EMAIL = 'admin@genai-dashboard.com'

const ticketStore: EscalationTicket[] = []

function generateTicketId() {
  return 'TKT-' + Date.now().toString(36).toUpperCase().slice(-6)
}

export default function HumanEscalation() {
  const [isOpen, setIsOpen] = useState(false)
  const [step, setStep] = useState<'select' | 'form' | 'success'>('select')
  const [selectedType, setSelectedType] = useState<EscalationType>(null)
  const [tickets, setTickets] = useState<EscalationTicket[]>([])
  const [showAdminPanel, setShowAdminPanel] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [lastTicket, setLastTicket] = useState<EscalationTicket | null>(null)

  const [form, setForm] = useState({
    name: '',
    email: '',
    issue: '',
    priority: 'medium' as EscalationTicket['priority']
  })

  function resetModal() {
    setStep('select')
    setSelectedType(null)
    setForm({ name: '', email: '', issue: '', priority: 'medium' })
    setLastTicket(null)
  }

  function handleClose() {
    setIsOpen(false)
    setTimeout(resetModal, 300)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.name || !form.email || !form.issue) return

    setSubmitting(true)
    await new Promise(r => setTimeout(r, 1200))

    const ticket: EscalationTicket = {
      id: generateTicketId(),
      name: form.name,
      email: form.email,
      issue: form.issue,
      priority: form.priority,
      timestamp: new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }),
      status: 'pending',
      type: selectedType
    }

    ticketStore.unshift(ticket)
    setTickets([...ticketStore])
    setLastTicket(ticket)
    setSubmitting(false)
    setStep('success')

    if (selectedType === 'whatsapp') {
      const msg = encodeURIComponent(
        `🆘 Support Request [${ticket.id}]\nName: ${form.name}\nPriority: ${form.priority.toUpperCase()}\nIssue: ${form.issue}`
      )
      window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${msg}`, '_blank')
    }

    if (selectedType === 'email') {
      const subject = encodeURIComponent(`[${ticket.id}] ${form.priority.toUpperCase()} - Support Request`)
      const body = encodeURIComponent(
        `Ticket ID: ${ticket.id}\nName: ${form.name}\nEmail: ${form.email}\nPriority: ${form.priority}\n\nIssue Description:\n${form.issue}\n\nSubmitted: ${ticket.timestamp}`
      )
      window.open(`mailto:${SUPPORT_EMAIL}?subject=${subject}&body=${body}`, '_blank')
    }
  }

  const priorityColors: Record<EscalationTicket['priority'], string> = {
    low: 'text-green-400 bg-green-400/10 border-green-400/30',
    medium: 'text-yellow-400 bg-yellow-400/10 border-yellow-400/30',
    high: 'text-orange-400 bg-orange-400/10 border-orange-400/30',
    critical: 'text-red-400 bg-red-400/10 border-red-400/30'
  }

  const statusColors: Record<EscalationTicket['status'], string> = {
    pending: 'text-yellow-400 bg-yellow-400/10',
    assigned: 'text-blue-400 bg-blue-400/10',
    resolved: 'text-green-400 bg-green-400/10'
  }

  const escalationOptions = [
    {
      type: 'email' as EscalationType,
      icon: '📧',
      title: 'Email Support',
      desc: 'Send a detailed support request via email',
      badge: 'Response in 2-4h',
      badgeColor: 'bg-blue-500/20 text-blue-300'
    },
    {
      type: 'whatsapp' as EscalationType,
      icon: '💬',
      title: 'WhatsApp Chat',
      desc: 'Get instant help via WhatsApp',
      badge: 'Fastest response',
      badgeColor: 'bg-green-500/20 text-green-300'
    },
    {
      type: 'admin' as EscalationType,
      icon: '🔔',
      title: 'Notify Admin',
      desc: 'Escalate critical issues to admin dashboard',
      badge: 'For critical issues',
      badgeColor: 'bg-red-500/20 text-red-300'
    },
  ]

  return (
    <>
      {/* Floating Button + Admin Panel */}
      <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-2">

        {/* Admin Panel */}
        {showAdminPanel && (
          <div className="w-[420px] max-h-[480px] overflow-y-auto rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl mb-2">
            <div className="sticky top-0 bg-slate-900 border-b border-slate-700 px-5 py-3 flex items-center justify-between rounded-t-2xl">
              <div className="flex items-center gap-2">
                <span className="text-base">🛡️</span>
                <span className="text-sm font-semibold text-white">Admin Dashboard</span>
                <span className="text-xs bg-red-500/20 text-red-300 px-2 py-0.5 rounded-full border border-red-500/30">
                  {tickets.filter(t => t.status === 'pending').length} Pending
                </span>
              </div>
              <button
                onClick={() => setShowAdminPanel(false)}
                className="text-slate-500 hover:text-white text-lg leading-none"
              >×</button>
            </div>

            <div className="p-4 space-y-3">
              {tickets.length === 0 ? (
                <p className="text-slate-500 text-sm text-center py-6">No tickets yet</p>
              ) : (
                tickets.map(ticket => (
                  <div key={ticket.id} className="bg-slate-800 rounded-xl p-4 border border-slate-700">
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-mono text-slate-400">{ticket.id}</span>
                        <span className={`text-xs px-2 py-0.5 rounded-full border font-medium ${priorityColors[ticket.priority]}`}>
                          {ticket.priority.toUpperCase()}
                        </span>
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusColors[ticket.status]}`}>
                          {ticket.status}
                        </span>
                      </div>
                      <button
                        onClick={() => {
                          const updated = tickets.map(t =>
                            t.id === ticket.id
                              ? {
                                  ...t,
                                  status: (
                                    t.status === 'pending' ? 'assigned' :
                                    t.status === 'assigned' ? 'resolved' : 'pending'
                                  ) as EscalationTicket['status']
                                }
                              : t
                          )
                          setTickets(updated)
                          ticketStore.length = 0
                          ticketStore.push(...updated)
                        }}
                        className="text-xs text-blue-400 hover:text-blue-300 whitespace-nowrap"
                      >
                        Advance →
                      </button>
                    </div>
                    <p className="text-sm text-white font-medium truncate">{ticket.name}</p>
                    <p className="text-xs text-slate-400 truncate mt-0.5">{ticket.email}</p>
                    <p className="text-xs text-slate-300 mt-2 line-clamp-2">{ticket.issue}</p>
                    <div className="flex items-center justify-between mt-2">
                      <span className="text-xs text-slate-500">{ticket.timestamp}</span>
                      <span className="text-xs text-slate-500">
                        {ticket.type === 'email' ? '📧' : ticket.type === 'whatsapp' ? '💬' : '🔔'} {ticket.type}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Ticket Count Badge */}
        {tickets.length > 0 && (
          <button
            onClick={() => setShowAdminPanel(p => !p)}
            className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-800 border border-slate-600 text-slate-300 text-xs font-medium hover:bg-slate-700 transition-colors shadow-lg"
          >
            <span className="w-2 h-2 rounded-full bg-yellow-400 animate-pulse" />
            {tickets.length} Ticket{tickets.length > 1 ? 's' : ''}
          </button>
        )}

        {/* Main CTA Button */}
        <button
          onClick={() => { setIsOpen(true); resetModal() }}
          className="flex items-center gap-2 px-5 py-3 rounded-full bg-red-600 hover:bg-red-700 text-white font-semibold text-sm shadow-2xl transition-all hover:scale-105 active:scale-95"
        >
          <span className="text-base">🆘</span>
          Contact Human Support
        </button>
      </div>

      {/* Modal */}
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          onClick={e => { if (e.target === e.currentTarget) handleClose() }}
        >
          <div className="w-full max-w-md bg-slate-900 rounded-2xl border border-slate-700 shadow-2xl overflow-hidden">

            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-700">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-red-500/20 flex items-center justify-center text-base">🆘</div>
                <div>
                  <p className="text-sm font-semibold text-white">Contact Human Support</p>
                  <p className="text-xs text-slate-400">We'll get back to you shortly</p>
                </div>
              </div>
              <button onClick={handleClose} className="text-slate-500 hover:text-white text-xl leading-none">×</button>
            </div>

            {/* Step 1 — Select Channel */}
            {step === 'select' && (
              <div className="p-6 space-y-3">
                <p className="text-xs text-slate-400 mb-4">Choose how you'd like to reach us:</p>
                {escalationOptions.map(opt => (
                  <button
                    key={opt.type}
                    onClick={() => { setSelectedType(opt.type); setStep('form') }}
                    className="w-full flex items-center gap-4 p-4 rounded-xl bg-slate-800 border border-slate-700 hover:border-slate-500 hover:bg-slate-800/80 text-left transition-all group"
                  >
                    <span className="text-2xl">{opt.icon}</span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-semibold text-white">{opt.title}</span>
                        <span className={`text-xs px-2 py-0.5 rounded-full ${opt.badgeColor}`}>{opt.badge}</span>
                      </div>
                      <p className="text-xs text-slate-400 mt-0.5">{opt.desc}</p>
                    </div>
                    <span className="text-slate-600 group-hover:text-slate-400 transition-colors">→</span>
                  </button>
                ))}
              </div>
            )}

            {/* Step 2 — Form */}
            {step === 'form' && (
              <form onSubmit={handleSubmit} className="p-6 space-y-4">
                <button
                  type="button"
                  onClick={() => setStep('select')}
                  className="flex items-center gap-1 text-xs text-slate-400 hover:text-white mb-1 transition-colors"
                >
                  ← Back
                </button>

                <div className="flex items-center gap-2 p-3 rounded-xl bg-slate-800 border border-slate-700">
                  <span className="text-lg">{escalationOptions.find(o => o.type === selectedType)?.icon}</span>
                  <span className="text-sm font-medium text-white">{escalationOptions.find(o => o.type === selectedType)?.title}</span>
                </div>

                <div>
                  <label className="text-xs text-slate-400 block mb-1.5">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                    placeholder="Your name"
                    className="w-full bg-slate-800 border border-slate-600 text-white text-sm rounded-lg px-3 py-2.5 outline-none focus:border-blue-500 placeholder-slate-500"
                  />
                </div>

                <div>
                  <label className="text-xs text-slate-400 block mb-1.5">Email Address *</label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                    placeholder="you@example.com"
                    className="w-full bg-slate-800 border border-slate-600 text-white text-sm rounded-lg px-3 py-2.5 outline-none focus:border-blue-500 placeholder-slate-500"
                  />
                </div>

                <div>
                  <label className="text-xs text-slate-400 block mb-1.5">Priority</label>
                  <div className="grid grid-cols-4 gap-2">
                    {(['low', 'medium', 'high', 'critical'] as const).map(p => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setForm(f => ({ ...f, priority: p }))}
                        className={`py-1.5 rounded-lg text-xs font-medium border transition-all capitalize ${
                          form.priority === p
                            ? priorityColors[p]
                            : 'bg-slate-800 border-slate-700 text-slate-400 hover:border-slate-500'
                        }`}
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-xs text-slate-400 block mb-1.5">Describe your issue *</label>
                  <textarea
                    required
                    rows={3}
                    value={form.issue}
                    onChange={e => setForm(f => ({ ...f, issue: e.target.value }))}
                    placeholder="Describe the problem in detail..."
                    className="w-full bg-slate-800 border border-slate-600 text-white text-sm rounded-lg px-3 py-2.5 outline-none focus:border-blue-500 placeholder-slate-500 resize-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting || !form.name || !form.email || !form.issue}
                  className="w-full py-3 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white font-semibold text-sm transition-colors"
                >
                  {submitting ? (
                    <span className="flex items-center justify-center gap-2">
                      <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Submitting...
                    </span>
                  ) : (
                    `Submit via ${escalationOptions.find(o => o.type === selectedType)?.title}`
                  )}
                </button>
              </form>
            )}

            {/* Step 3 — Success */}
            {step === 'success' && lastTicket && (
              <div className="p-6 text-center">
                <div className="w-14 h-14 rounded-full bg-green-500/20 flex items-center justify-center text-2xl mx-auto mb-4">✅</div>
                <p className="text-lg font-semibold text-white mb-1">Request Submitted!</p>
                <p className="text-sm text-slate-400 mb-4">
                  Your ticket has been created and our team has been notified.
                </p>

                <div className="bg-slate-800 rounded-xl p-4 border border-slate-700 text-left mb-4">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-mono text-blue-400">{lastTicket.id}</span>
                    <span className={`text-xs px-2 py-0.5 rounded-full border ${priorityColors[lastTicket.priority]}`}>
                      {lastTicket.priority.toUpperCase()}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400">Name: <span className="text-white">{lastTicket.name}</span></p>
                  <p className="text-xs text-slate-400 mt-1">Email: <span className="text-white">{lastTicket.email}</span></p>
                  <p className="text-xs text-slate-400 mt-1">Channel: <span className="text-white capitalize">{lastTicket.type}</span></p>
                  <p className="text-xs text-slate-400 mt-1">Submitted: <span className="text-white">{lastTicket.timestamp}</span></p>
                </div>

                {selectedType === 'email' && (
                  <p className="text-xs text-slate-500 mb-4">
                    📧 Your email client should have opened. If not,{' '}
                    <a href={`mailto:${SUPPORT_EMAIL}`} className="text-blue-400 hover:underline">
                      click here to email us
                    </a>
                  </p>
                )}
                {selectedType === 'whatsapp' && (
                  <p className="text-xs text-slate-500 mb-4">
                    💬 WhatsApp should have opened. If not,{' '}
                    <a
                      href={`https://wa.me/${WHATSAPP_NUMBER}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-green-400 hover:underline"
                    >
                      click here to open WhatsApp
                    </a>
                  </p>
                )}
                {selectedType === 'admin' && (
                  <p className="text-xs text-slate-500 mb-4">
                    🔔 Admin has been notified. Check the ticket panel (bottom right) for status updates.
                  </p>
                )}

                <button
                  onClick={handleClose}
                  className="w-full py-2.5 rounded-xl bg-slate-700 hover:bg-slate-600 text-white font-medium text-sm transition-colors"
                >
                  Close
                </button>
              </div>
            )}

          </div>
        </div>
      )}
    </>
  )
}