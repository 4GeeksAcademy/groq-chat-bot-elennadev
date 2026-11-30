'use client'

import { useEffect, useState } from 'react'
import {
  Activity,
  ArrowDown,
  ArrowUpRight,
  BarChart3,
  Bot,
  Check,
  CircleAlert,
  Clock3,
  Command,
  CornerDownLeft,
  LoaderCircle,
  MessageSquareText,
  MoreHorizontal,
  Plus,
  RotateCcw,
  Send,
  Sparkles,
  Trash2,
  UserRound,
  X,
  Zap,
} from 'lucide-react'

type Message = {
  role: 'user' | 'assistant'
  content: string
}

type Stats = {
  promptTokens: number
  completionTokens: number
  model: string
  lastResponseTime: number
  tokensPerSecond: number
}

type HeaderProps = {
  onNewConversation: () => void
}

function Header({ onNewConversation }: HeaderProps) {
  return (
    <header className="app-header">
      <a className="brand" href="#main" aria-label="Consulting AI Assistant home">
        <span className="brand-mark"><Command size={18} strokeWidth={1.8} /></span>
        <span className="brand-name">Consulting<span>AI</span></span>
        <span className="brand-divider" />
        <span className="brand-product">Assistant</span>
      </a>
      <div className="header-right">
        <button className="icon-button header-new" type="button" onClick={onNewConversation} aria-label="Start a new conversation" title="New conversation">
          <Plus size={17} /><span>New conversation</span>
        </button>
      </div>
    </header>
  )
}

type MessageBubbleProps = {
  message: Message
}

function MessageBubble({ message }: MessageBubbleProps) {
  const isUser = message.role === 'user'
  return (
    <article className={`message-row ${isUser ? 'message-row-user' : 'message-row-assistant'}`} aria-label={isUser ? 'Your message' : 'Assistant message'}>
      {!isUser && <div className="message-avatar assistant-avatar"><Sparkles size={15} /></div>}
      <div className="message-content-wrap">
        {!isUser && <div className="message-author">Consulting AI</div>}
        <div className={`message-bubble ${isUser ? 'user-bubble' : 'assistant-bubble'}`}>
          {message.content.split('\n').map((line, lineIndex) => line ? <p key={`${line.slice(0, 12)}-${lineIndex}`}>{line.split(/(\*\*.*?\*\*)/g).map((part, partIndex) => part.startsWith('**') && part.endsWith('**') ? <strong key={partIndex}>{part.slice(2, -2)}</strong> : part)}</p> : <div key={lineIndex} className="paragraph-gap" />)}
        </div>
        {isUser && <div className="message-meta user-meta"><Check size={13} /></div>}
      </div>
      {isUser && <div className="message-avatar user-avatar"><UserRound size={15} /></div>}
    </article>
  )
}

type ChatWindowProps = {
  messages: Message[]
  isThinking: boolean
}

function ChatWindow({ messages, isThinking }: ChatWindowProps) {
  return (
    <section className="conversation" aria-label="Conversation">
      <div className="conversation-topline"><span className="eyebrow"><MessageSquareText size={13} /> STRATEGY SESSION</span></div>
      <div className="date-divider"><span>Today</span></div>
      <div className="messages-list" aria-live="polite">
        {messages.map((message, index) => <MessageBubble key={`${message.role}-${index}`} message={message} />)}
        {isThinking && <div className="message-row message-row-assistant thinking-row"><div className="message-avatar assistant-avatar"><Sparkles size={15} /></div><div className="thinking-bubble"><span className="thinking-spinner"><LoaderCircle size={14} /></span><span>Thinking</span><span className="thinking-dots"><i /><i /><i /></span></div></div>}
      </div>
      <div className="conversation-footnote"><span className="footnote-rule" />Responses are AI-generated and may require verification<span className="footnote-rule" /></div>
    </section>
  )
}

type ChatInputProps = {
  value: string
  onChange: (value: string) => void
  onSend: () => void
  errorMessage: string | null
  onDismissError: () => void
  isThinking: boolean
}

function ChatInput({ value, onChange, onSend, errorMessage, onDismissError, isThinking }: ChatInputProps) {
  const canSend = value.trim().length > 0 && !isThinking
  return (
    <div className="composer-area">
      {errorMessage && <div className="error-banner" role="alert"><CircleAlert size={15} /><span>{errorMessage}</span><button onClick={onDismissError} type="button" aria-label="Dismiss error"><X size={15} /></button></div>}
      <div className="composer">
        <label htmlFor="message-input" className="sr-only">Write a message</label>
        <textarea id="message-input" value={value} onChange={(event) => onChange(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing && event.keyCode !== 229) { event.preventDefault(); onSend() } }} placeholder="Ask a question or share a brief…" rows={2} disabled={isThinking} />
        <div className="composer-bottom"><span className="composer-hint"><CornerDownLeft size={12} /> <span>to send</span><kbd>Shift</kbd><span>+</span><kbd>Enter</kbd><span>for new line</span></span><button className="send-button" type="button" onClick={onSend} disabled={!canSend} aria-label="Send message">Send <Send size={14} /></button></div>
      </div>
      <p className="privacy-note"><span className="privacy-lock">◆</span> Your conversations are private and secure</p>
    </div>
  )
}

type StatRowProps = {
  icon: typeof Activity
  label: string
  value: string
}

function StatRow({ icon: Icon, label, value }: StatRowProps) {
  return <div className="stat-row"><div className="stat-label"><Icon size={14} strokeWidth={1.8} /><span>{label}</span></div><strong>{value}</strong></div>
}

type StatsPanelProps = {
  stats: Stats
  onClear: () => void
}

function StatsPanel({ stats, onClear }: StatsPanelProps) {
  const totalTokens = stats.promptTokens + stats.completionTokens
  const promptShare = totalTokens > 0 ? (stats.promptTokens / totalTokens) * 100 : 0
  return (
    <aside className="stats-panel" aria-label="Session statistics">
      <div className="panel-heading"><div><span className="eyebrow panel-eyebrow">OVERVIEW</span><h2>Session stats</h2></div><button className="panel-more" type="button" aria-label="More session options"><MoreHorizontal size={17} /></button></div>
      <div className="token-card"><div className="token-card-top"><span>Total tokens</span><span className="token-card-icon"><BarChart3 size={15} /></span></div><div className="token-total">{totalTokens.toLocaleString()}<span> tokens</span></div><div className="token-track"><span style={{ width: `${totalTokens > 0 ? Math.max(18, Math.min(100, promptShare)) : 0}%` }} /></div><div className="token-legend"><span><i className="legend-prompt" />Prompt <strong>{stats.promptTokens.toLocaleString()}</strong></span><span><i className="legend-completion" />Completion <strong>{stats.completionTokens.toLocaleString()}</strong></span></div></div>
      <div className="stats-section"><div className="section-label">PERFORMANCE</div><div className="stats-list"><StatRow icon={ArrowUpRight} label="Prompt tokens" value={stats.promptTokens.toLocaleString()} /><StatRow icon={ArrowDown} label="Completion tokens" value={stats.completionTokens.toLocaleString()} /><StatRow icon={Clock3} label="Response time" value={`${stats.lastResponseTime} ms`} /><StatRow icon={Zap} label="Tokens / second" value={`${stats.tokensPerSecond} t/s`} /></div></div>
      <div className="model-card"><div className="model-icon"><Bot size={16} /></div><div className="model-copy"><span>ACTIVE MODEL</span><strong>{stats.model || '—'}</strong></div><span className="model-active-dot" aria-label="Model active" /></div>
      <div className="session-card"><div className="session-card-icon"><Activity size={15} /></div><div><strong>Session active</strong></div></div>
      <div className="panel-divider" />
      <button className="clear-button" type="button" onClick={onClear}><Trash2 size={15} />Clear conversation</button>
      <div className="panel-footer"><span className="footer-shield">◈</span><span>Enterprise-grade privacy<br />and data protection</span></div>
    </aside>
  )
}

type ChatApiResponse =
  | {
      reply: string
      model: string
      usage: { prompt_tokens: number; completion_tokens: number; total_tokens: number }
    }
  | { error: string }

const NETWORK_ERROR_MESSAGE = 'No se pudo conectar con el servicio. Comprueba tu conexión.'
const UNEXPECTED_ERROR_MESSAGE = 'Ha ocurrido un error inesperado. Inténtalo de nuevo.'

const STORAGE_KEY = 'groq-chat-session'

// Validación mínima de lo guardado en localStorage.
function isStoredSession(value: unknown): value is { messages: Message[]; stats: Stats } {
  if (typeof value !== 'object' || value === null) return false
  const { messages, stats } = value as { messages?: unknown; stats?: unknown }
  if (!Array.isArray(messages)) return false
  const validMessages = messages.every(
    (m) => typeof m === 'object' && m !== null && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string',
  )
  if (!validMessages || typeof stats !== 'object' || stats === null) return false
  const s = stats as Record<string, unknown>
  return (
    typeof s.promptTokens === 'number' &&
    typeof s.completionTokens === 'number' &&
    typeof s.model === 'string' &&
    typeof s.lastResponseTime === 'number' &&
    typeof s.tokensPerSecond === 'number'
  )
}

const initialMessages: Message[] = []

const initialStats: Stats = {
  promptTokens: 0,
  completionTokens: 0,
  model: '',
  lastResponseTime: 0,
  tokensPerSecond: 0,
}

export default function ChatInterface() {
  const [messages, setMessages] = useState<Message[]>(initialMessages)
  const [stats, setStats] = useState<Stats>(initialStats)
  const [value, setValue] = useState('')
  const [isThinking, setIsThinking] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  // Estado (no ref) para que el guardado no pise el historial antes de cargar (plan §3.2).
  const [isLoaded, setIsLoaded] = useState(false)

  // Carga: localStorage solo existe en el navegador, por eso va dentro de useEffect (plan §3.1).
  // Se desactiva react-hooks/set-state-in-effect a propósito: hay que sincronizar con un sistema
  // externo (localStorage) después de hidratar, y leerlo durante el render daría hydration mismatch.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (saved) {
        const parsed: unknown = JSON.parse(saved)
        if (isStoredSession(parsed)) {
          setMessages(parsed.messages)
          setStats(parsed.stats)
        }
      }
    } catch {
      // Datos corruptos: se ignoran y se empieza limpio.
    }
    setIsLoaded(true)
  }, [])
  /* eslint-enable react-hooks/set-state-in-effect */

  // Guardado: solo después de haber cargado.
  useEffect(() => {
    if (!isLoaded) return
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ messages, stats }))
  }, [messages, stats, isLoaded])

  async function handleSend() {
    const content = value.trim()
    if (!content || isThinking) return

    // Se calcula una vez y se usa tanto en el estado como en el body (plan §3.3).
    const nextMessages: Message[] = [...messages, { role: 'user', content }]
    setMessages(nextMessages)
    setValue('')
    setErrorMessage(null)
    setIsThinking(true)

    const startedAt = performance.now()

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: nextMessages }),
      })
      const data = (await response.json()) as ChatApiResponse
      // Incluye red + API Route + generación (se explica en el README).
      const responseTime = Math.round(performance.now() - startedAt)

      if (!response.ok || !('reply' in data)) {
        // La API Route ya devuelve un mensaje legible en español.
        setErrorMessage('error' in data ? data.error : UNEXPECTED_ERROR_MESSAGE)
        return
      }

      setMessages((current) => [...current, { role: 'assistant', content: data.reply }])

      const { prompt_tokens, completion_tokens } = data.usage
      const tokensPerSecond = responseTime > 0 ? Math.round((completion_tokens / (responseTime / 1000)) * 10) / 10 : 0
      setStats((prev) => ({
        promptTokens: prev.promptTokens + prompt_tokens,
        completionTokens: prev.completionTokens + completion_tokens,
        model: data.model,
        lastResponseTime: responseTime,
        tokensPerSecond,
      }))
    } catch {
      setErrorMessage(NETWORK_ERROR_MESSAGE)
    } finally {
      setIsThinking(false)
    }
  }

  function handleClear() {
    setMessages([])
    setIsThinking(false)
    setErrorMessage(null)
    setStats(initialStats)
    localStorage.removeItem(STORAGE_KEY)
  }

  return (
    <main className="app-shell" id="main">
      <Header onNewConversation={handleClear} />
      <div className="workspace-heading"><div className="heading-copy"><div className="breadcrumb"><span>Workspace</span><span className="breadcrumb-slash">/</span><span>Conversations</span></div><h1>Strategy review preparation</h1><p>A thoughtful space to work through your most important decisions.</p></div><button className="session-menu" type="button" aria-label="More conversation options"><MoreHorizontal size={20} /></button></div>
      <div className="content-grid">
        <section className="chat-panel" aria-label="Chat conversation">
          <div className="chat-panel-header"><div className="assistant-presence"><div className="assistant-mark"><Sparkles size={16} /></div><div><strong>Consulting AI</strong><span><i /> Ready to assist</span></div></div><div className="chat-tools"><span className="model-pill"><span /> {stats.model || '—'}</span><button type="button" className="chat-tool-button" aria-label="More chat actions"><MoreHorizontal size={17} /></button></div></div>
          <ChatWindow messages={messages} isThinking={isThinking} />
          <ChatInput value={value} onChange={setValue} onSend={handleSend} errorMessage={errorMessage} onDismissError={() => setErrorMessage(null)} isThinking={isThinking} />
        </section>
        <StatsPanel stats={stats} onClear={handleClear} />
      </div>
      <footer className="page-footer"><span>© 2026 Consulting AI</span><span className="footer-links"><button type="button">Privacy</button><i /> <button type="button">Terms</button><i /> <button type="button">Help center</button></span><span className="footer-version">Secure workspace</span></footer>
    </main>
  )
}
