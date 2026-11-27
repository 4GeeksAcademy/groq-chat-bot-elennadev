'use client'

import { useState } from 'react'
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
        <div className="system-status"><span className="status-dot" />All systems operational</div>
        <button className="icon-button header-new" type="button" onClick={onNewConversation} aria-label="Start a new conversation" title="New conversation">
          <Plus size={17} /><span>New conversation</span>
        </button>
        <button className="avatar-button" type="button" aria-label="Account menu">JD</button>
      </div>
    </header>
  )
}

type MessageBubbleProps = {
  message: Message
  index: number
}

function MessageBubble({ message, index }: MessageBubbleProps) {
  const isUser = message.role === 'user'
  return (
    <article className={`message-row ${isUser ? 'message-row-user' : 'message-row-assistant'}`} aria-label={`${isUser ? 'Your' : 'Assistant'} message ${index + 1}`}>
      {!isUser && <div className="message-avatar assistant-avatar"><Sparkles size={15} /></div>}
      <div className="message-content-wrap">
        {!isUser && <div className="message-author">Consulting AI <span>·</span> <time>10:42 AM</time></div>}
        <div className={`message-bubble ${isUser ? 'user-bubble' : 'assistant-bubble'}`}>
          {message.content.split('\n').map((line, lineIndex) => line ? <p key={`${line.slice(0, 12)}-${lineIndex}`}>{line.split(/(\*\*.*?\*\*)/g).map((part, partIndex) => part.startsWith('**') && part.endsWith('**') ? <strong key={partIndex}>{part.slice(2, -2)}</strong> : part)}</p> : <div key={lineIndex} className="paragraph-gap" />)}
        </div>
        {isUser && <div className="message-meta user-meta"><time>10:41 AM</time><Check size={13} /></div>}
        {!isUser && index === 1 && <div className="message-actions"><button type="button" aria-label="Copy response" title="Copy response"><Check size={13} /> Copied-ready</button><button type="button" aria-label="More response actions"><MoreHorizontal size={15} /></button></div>}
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
      <div className="conversation-topline"><span className="eyebrow"><MessageSquareText size={13} /> STRATEGY SESSION</span><span className="session-date">Today, November 27</span></div>
      <div className="date-divider"><span>Today</span></div>
      <div className="messages-list" aria-live="polite">
        {messages.map((message, index) => <MessageBubble key={`${message.role}-${index}`} message={message} index={index} />)}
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
}

function ChatInput({ value, onChange, onSend, errorMessage, onDismissError }: ChatInputProps) {
  const canSend = value.trim().length > 0
  return (
    <div className="composer-area">
      {errorMessage && <div className="error-banner" role="alert"><CircleAlert size={15} /><span>{errorMessage}</span><button onClick={onDismissError} type="button" aria-label="Dismiss error"><X size={15} /></button></div>}
      <div className="composer">
        <label htmlFor="message-input" className="sr-only">Write a message</label>
        <textarea id="message-input" value={value} onChange={(event) => onChange(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing && event.keyCode !== 229) { event.preventDefault(); onSend() } }} placeholder="Ask a question or share a brief…" rows={2} />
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
      <div className="model-card"><div className="model-icon"><Bot size={16} /></div><div className="model-copy"><span>ACTIVE MODEL</span><strong>{stats.model}</strong></div><span className="model-active-dot" aria-label="Model active" /></div>
      <div className="session-card"><div className="session-card-icon"><Activity size={15} /></div><div><strong>Session active</strong><span>Started today at 10:38 AM</span></div></div>
      <div className="panel-divider" />
      <button className="clear-button" type="button" onClick={onClear}><Trash2 size={15} />Clear conversation</button>
      <div className="panel-footer"><span className="footer-shield">◈</span><span>Enterprise-grade privacy<br />and data protection</span></div>
    </aside>
  )
}

const initialMessages: Message[] = [
  { role: 'user', content: 'We are preparing for our annual strategy review. What are the three most important questions our leadership team should align on before setting next year\'s priorities?' },
  { role: 'assistant', content: 'A productive strategy review starts with clarity on where the organization can create the most value. I would align your leadership team around three questions:\n\n**1. Where will we choose to play?** Which customer segments, markets, and needs are most important to us—and where will we deliberately not compete?\n\n**2. How will we win?** What distinct capabilities or advantages allow us to serve those customers better than alternatives?\n\n**3. What must be true?** Which measurable outcomes, investments, and trade-offs will signal that the strategy is working?' },
]

const initialStats: Stats = {
  promptTokens: 184,
  completionTokens: 276,
  model: 'Claude 3.7 Sonnet',
  lastResponseTime: 1248,
  tokensPerSecond: 42.3,
}

export default function ChatInterface() {
  const [messages, setMessages] = useState<Message[]>(initialMessages)
  const [stats, setStats] = useState<Stats>(initialStats)
  const [value, setValue] = useState('')
  const [isThinking, setIsThinking] = useState(true)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  function handleSend() {
    const content = value.trim()
    if (!content) return
    if (content.toLowerCase().includes('error')) {
      setErrorMessage('This prototype is not connected to a live model. Try another demo prompt.')
      return
    }
    setMessages((current) => [...current, { role: 'user', content }])
    setValue('')
    setIsThinking(true)
    setErrorMessage(null)
    setStats((current) => ({ ...current, promptTokens: current.promptTokens + 48, completionTokens: current.completionTokens + 12, lastResponseTime: 1320 }))
  }

  function handleClear() {
    setMessages([])
    setIsThinking(false)
    setErrorMessage(null)
    setStats({ ...initialStats, promptTokens: 0, completionTokens: 0, lastResponseTime: 0, tokensPerSecond: 0 })
  }

  return (
    <main className="app-shell" id="main">
      <Header onNewConversation={handleClear} />
      <div className="workspace-heading"><div className="heading-copy"><div className="breadcrumb"><span>Workspace</span><span className="breadcrumb-slash">/</span><span>Conversations</span></div><h1>Strategy review preparation</h1><p>A thoughtful space to work through your most important decisions.</p></div><button className="session-menu" type="button" aria-label="More conversation options"><MoreHorizontal size={20} /></button></div>
      <div className="content-grid">
        <section className="chat-panel" aria-label="Chat conversation">
          <div className="chat-panel-header"><div className="assistant-presence"><div className="assistant-mark"><Sparkles size={16} /></div><div><strong>Consulting AI</strong><span><i /> Ready to assist</span></div></div><div className="chat-tools"><span className="model-pill"><span /> Sonnet 3.7</span><button type="button" className="chat-tool-button" aria-label="More chat actions"><MoreHorizontal size={17} /></button></div></div>
          <ChatWindow messages={messages} isThinking={isThinking} />
          <ChatInput value={value} onChange={setValue} onSend={handleSend} errorMessage={errorMessage} onDismissError={() => setErrorMessage(null)} />
        </section>
        <StatsPanel stats={stats} onClear={handleClear} />
      </div>
      <footer className="page-footer"><span>© 2026 Consulting AI</span><span className="footer-links"><button type="button">Privacy</button><i /> <button type="button">Terms</button><i /> <button type="button">Help center</button></span><span className="footer-version">Secure workspace <span>·</span> v1.4.2</span></footer>
    </main>
  )
}
