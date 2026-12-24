import { useEffect, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { kwRegex } from '../engine/rules'
import type { Band } from '../types'

const P = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'square' as const, strokeLinejoin: 'miter' as const }
const Svg = ({ children, s = 14 }: { children: ReactNode; s?: number }) => (
  <svg width={s} height={s} viewBox="0 0 16 16" aria-hidden {...P}>{children}</svg>
)
export const I = {
  lock: <Svg><rect x="3.5" y="7" width="9" height="6.5" /><path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" /></Svg>,
  play: <Svg><path d="M4.5 3v10l8-5z" fill="currentColor" stroke="none" /></Svg>,
  mail: <Svg><rect x="2" y="3.5" width="12" height="9" /><path d="M2 4l6 5 6-5" /></Svg>,
  phone: <Svg><path d="M3 2.5h3l1 3-1.5 1.2a8 8 0 0 0 3.8 3.8L10.5 9l3 1v3A1 1 0 0 1 12.5 14 10.5 10.5 0 0 1 2 3.5a1 1 0 0 1 1-1z" /></Svg>,
  link: <Svg><path d="M6.5 9.5l3-3M7 4.5l1-1a2.5 2.5 0 0 1 3.5 3.5l-1 1M9 11.5l-1 1A2.5 2.5 0 0 1 4.5 9l1-1" /></Svg>,
  x: <Svg><path d="M3.5 3.5l9 9M12.5 3.5l-9 9" /></Svg>,
  check: <Svg><path d="M3 8.5l3.2 3L13 4.5" /></Svg>,
  arrow: <Svg><path d="M3 8h10M9 4l4 4-4 4" /></Svg>,
  out: <Svg><path d="M6 3H3v10h10v-3M9 3h4v4M13 3L7.5 8.5" /></Svg>,
  plus: <Svg><path d="M8 3v10M3 8h10" /></Svg>,
  send: <Svg><path d="M2 8l12-5-4 11-2.5-4.5z" /><path d="M7.5 9.5L14 3" /></Svg>,
  db: <Svg><ellipse cx="8" cy="4" rx="5" ry="1.8" /><path d="M3 4v8c0 1 2.2 1.8 5 1.8s5-.8 5-1.8V4M3 8c0 1 2.2 1.8 5 1.8S13 9 13 8" /></Svg>,
  dots: <Svg><path d="M3 8h.01M8 8h.01M13 8h.01" strokeWidth={2.2} strokeLinecap="round" /></Svg>,
}

export const BandTag = ({ band, solid }: { band: Band; solid?: boolean }) => (
  <span className={`band band-${band}${solid ? ' solid' : ''}`}><i />{band}</span>
)

export const ScoreCell = ({ score, band }: { score: number; band: Band }) => (
  <span className={`score score-${band}`}>
    <b>{score}</b>
    <span className="score-track"><span style={{ width: `${score}%` }} /></span>
  </span>
)

export const Lamp = ({ state }: { state: 'idle' | 'running' | 'done' }) => <span className={`lamp lamp-${state}`} />

export function useNow(ms = 1000) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), ms)
    return () => window.clearInterval(t)
  }, [ms])
  return now
}

/** marks every matched keyword inside a piece of text */
export function Highlight({ text, words, neg = [] }: { text: string; words: string[]; neg?: string[] }) {
  const all = [...words.map((w) => ({ w, n: false })), ...neg.map((w) => ({ w, n: true }))]
  if (!all.length) return <>{text}</>
  const hits: { s: number; e: number; n: boolean }[] = []
  for (const { w, n } of all) {
    const re = new RegExp(kwRegex(w).source, 'gi')
    let m: RegExpExecArray | null
    while ((m = re.exec(text))) hits.push({ s: m.index, e: m.index + m[0].length, n })
  }
  hits.sort((a, b) => a.s - b.s || b.e - a.e)
  const out: ReactNode[] = []
  let pos = 0
  hits.forEach((h, i) => {
    if (h.s < pos) return
    out.push(text.slice(pos, h.s))
    out.push(<mark key={i} className={h.n ? 'neg' : ''}>{text.slice(h.s, h.e)}</mark>)
    pos = h.e
  })
  out.push(text.slice(pos))
  return <>{out}</>
}

export const Toggle = ({ on, onChange, disabled }: { on: boolean; onChange?: (v: boolean) => void; disabled?: boolean }) => (
  <button type="button" role="switch" aria-checked={on} disabled={disabled} className={`tog${on ? ' on' : ''}`} onClick={() => onChange?.(!on)}><i /></button>
)

export function Drawer({ open, onClose, width = 640, children }: { open: boolean; onClose: () => void; width?: number; children: ReactNode }) {
  useEffect(() => {
    if (!open) return
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape' && !document.querySelector('.modal')) onClose() }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="scrim" onMouseDown={onClose}>
      <aside className="drawer" style={{ width }} onMouseDown={(e) => e.stopPropagation()}>{children}</aside>
    </div>
  )
}

export function Modal({ onClose, title, children, width = 620 }: { onClose: () => void; title: ReactNode; children: ReactNode; width?: number }) {
  // Esc closes the popup only, not the drawer underneath it
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopImmediatePropagation(); onClose() } }
    window.addEventListener('keydown', k, true)
    return () => window.removeEventListener('keydown', k, true)
  }, [onClose])
  // portalled to <body>: a drawer mid-animation is a transformed ancestor and would trap position:fixed
  return createPortal(
    <div className="scrim center" onMouseDown={onClose}>
      <div className="modal" style={{ width }} onMouseDown={(e) => e.stopPropagation()}>
        <header className="modal-h"><span>{title}</span><button className="ibtn" onClick={onClose} aria-label="Close">{I.x}</button></header>
        {children}
      </div>
    </div>,
    document.body,
  )
}

export const Label = ({ children, right }: { children: ReactNode; right?: ReactNode }) => (
  <div className="lbl"><span>{children}</span>{right && <em>{right}</em>}</div>
)

export const KV = ({ rows }: { rows: [string, ReactNode][] }) => (
  <dl className="kv">{rows.map(([k, v]) => (<div key={k}><dt>{k}</dt><dd>{v}</dd></div>))}</dl>
)
