import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { kwRegex } from '../engine/rules'
import type { Band, Contact, WfStatus } from '../types'

const Svg = ({ children, s = 18 }: { children: ReactNode; s?: number }) => (
  <svg width={s} height={s} viewBox="0 0 20 20" aria-hidden fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">{children}</svg>
)
export const I = {
  search: <Svg><circle cx="9" cy="9" r="5.5" /><path d="M13.2 13.2 17 17" /></Svg>,
  signals: <Svg><path d="M3 11.5h3l2-6 4 10 2-4h3" /></Svg>,
  chart: <Svg><path d="M4 16V10M10 16V4M16 16v-4" /></Svg>,
  building: <Svg><path d="M4 17V5a1.5 1.5 0 0 1 1.5-1.5h5A1.5 1.5 0 0 1 12 5v12M12 9h2.5A1.5 1.5 0 0 1 16 10.500V17M2.500 17h15M7 7h2M7 10h2M7 13h2" /></Svg>,
  people: <Svg><circle cx="7.500" cy="7" r="2.700" /><path d="M2.500 16c0-2.800 2.200-4.500 5-4.500s5 1.700 5 4.500M13 4.600a2.600 2.600 0 0 1 0 4.900M14.500 11.900c1.900.5 3 2 3 4.100" /></Svg>,
  deals: <Svg><rect x="3" y="3.500" width="4" height="13" rx="1.200" /><rect x="8.500" y="3.500" width="4" height="8.500" rx="1.200" /><path d="M15.200 3.500h.6a1.200 1.200 0 0 1 1.200 1.200v4.600" /></Svg>,
  history: <Svg><path d="M3.500 10a6.500 6.500 0 1 0 2-4.700L3.500 7M3.500 3.500V7H7M10 6.500V10l2.500 1.500" /></Svg>,
  mail: <Svg><rect x="2.500" y="4.500" width="15" height="11" rx="2" /><path d="m3.500 6 6.500 5 6.500-5" /></Svg>,
  phone: <Svg><path d="M4.500 3h2.300l1.400 3.500-1.700 1.300a10 10 0 0 0 4.700 4.700l1.300-1.700L16 12.200v2.300A1.800 1.800 0 0 1 14 16.300 12 12 0 0 1 2.700 5 1.800 1.800 0 0 1 4.500 3z" /></Svg>,
  x: <Svg><path d="m5 5 10 10M15 5 5 15" /></Svg>,
  check: <Svg><path d="m4.500 10.500 3.500 3.500 7.500-8" /></Svg>,
  minus: <Svg><path d="M6 10h8" /></Svg>,
  left: <Svg><path d="M12 5l-5 5 5 5" /></Svg>,
  right: <Svg><path d="M8 5l5 5-5 5" /></Svg>,
  down: <Svg s={16}><path d="m5.500 8 4.500 4.500L14.500 8" /></Svg>,
  settings: <Svg><path d="M3 6h7M14 6h3M3 14h3M10 14h7" /><circle cx="12" cy="6" r="2" /><circle cx="8" cy="14" r="2" /></Svg>,
  plus: <Svg><path d="M10 4.500v11M4.500 10h11" /></Svg>,
  lock: <Svg s={16}><rect x="4.500" y="9" width="11" height="7.500" rx="2" /><path d="M7 9V6.500a3 3 0 0 1 6 0V9" /></Svg>,
}

export const BAND_LABEL: Record<Band, string> = { hot: 'Hot', warm: 'Warm', cold: 'Cold' }
export const Score = ({ score, band, big }: { score: number; band: Band; big?: boolean }) => (
  <span className={`score ${band}${big ? ' big' : ''}`}><b>{score}</b>{BAND_LABEL[band]}</span>
)

const ST: Record<WfStatus, string> = { new: 'New', claimed: 'Claimed', dismissed: 'Dismissed', converted: 'Won' }
export const Status = ({ s }: { s: WfStatus }) => <span className={`st st-${s}`}>{ST[s]}</span>

const ES: Record<Contact['emailStatus'], string> = { verified: 'Verified', 'catch-all': 'Unconfirmed', 'not found': 'Not found' }
export const EmailStatus = ({ s }: { s: Contact['emailStatus'] }) => <span className={`es es-${s.replace(' ', '-')}`}>{ES[s]}</span>

const HUES = ['#0b7a68', '#6d4fd8', '#d9574a', '#1b6fc2', '#b5720a', '#0e8fa3', '#a63f86', '#4c5b75']
const hue = (n: string) => HUES[[...n].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % HUES.length]
/** round for people, rounded square for companies */
export const Avatar = ({ name, co, big }: { name: string; co?: boolean; big?: boolean }) => (
  <span className={`av${co ? ' co' : ''}${big ? ' big' : ''}`} style={{ background: hue(name) }} aria-hidden>{name.split(' ').map((x) => x[0]).slice(0, 2).join('')}</span>
)

/** ten rows at a time, with the usual pager underneath */
export function usePage<T>(rows: T[], resetOn: unknown, start = 10) {
  const [size, setSize] = useState(start)
  const [page, setPage] = useState(0)
  useEffect(() => setPage(0), [resetOn, size])
  const last = Math.max(0, Math.ceil(rows.length / size) - 1)
  const p = Math.min(page, last)
  const pager = rows.length > 10 ? (
    <div className="pager">
      <label>Rows per page <select value={size} onChange={(e) => setSize(+e.target.value)}>{[10, 25, 50].map((n) => (<option key={n}>{n}</option>))}</select></label>
      <span>{p * size + 1}–{Math.min(rows.length, (p + 1) * size)} of {rows.length}</span>
      <button className="ibtn" aria-label="Previous page" disabled={p === 0} onClick={() => setPage(p - 1)}>{I.left}</button>
      <button className="ibtn" aria-label="Next page" disabled={p === last} onClick={() => setPage(p + 1)}>{I.right}</button>
    </div>
  ) : null
  return { view: rows.slice(p * size, (p + 1) * size), pager }
}

export const Search = ({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) => (
  <label className="search">{I.search}<input type="search" value={value} placeholder={label} aria-label={label} onChange={(e) => onChange(e.target.value)} /></label>
)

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

export const Toggle = ({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) => (
  <button type="button" role="switch" aria-checked={on} aria-label={label} className={`tog${on ? ' on' : ''}`} onClick={() => onChange(!on)}><i /></button>
)

/** a row of filter tabs with optional counts */
export function Tabs<T extends string>({ items, value, onChange, label }: { items: { key: T; label: string; n?: number }[]; value: T; onChange: (k: T) => void; label: string }) {
  return (
    <div className="tabs" role="group" aria-label={label}>
      {items.map((t) => (<button key={t.key} aria-pressed={value === t.key} className={value === t.key ? 'on' : ''} onClick={() => onChange(t.key)}>{t.label}{t.n != null && <span>{t.n}</span>}</button>))}
    </div>
  )
}

export function Drawer({ open, onClose, label, children }: { open: boolean; onClose: () => void; label: string; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null)
  useEffect(() => {
    if (!open) return
    ref.current?.focus()
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape' && !document.querySelector('.modal')) onClose() }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [open]) // eslint-disable-line
  if (!open) return null
  return createPortal(
    <div className="scrim" onMouseDown={onClose}>
      <aside className="drawer" role="dialog" aria-modal aria-label={label} tabIndex={-1} ref={ref} onMouseDown={(e) => e.stopPropagation()}>{children}</aside>
    </div>, document.body)
}

export const Close = ({ onClick }: { onClick: () => void }) => <button className="ibtn" onClick={onClick} aria-label="Close">{I.x}</button>

export function Modal({ onClose, title, children, width = 600 }: { onClose: () => void; title: string; children: ReactNode; width?: number }) {
  // Esc closes the popup only, not the drawer underneath it
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopImmediatePropagation(); onClose() } }
    window.addEventListener('keydown', k, true)
    return () => window.removeEventListener('keydown', k, true)
  }, [onClose])
  // portalled to <body>: a drawer mid-animation is a transformed ancestor and would trap position:fixed
  return createPortal(
    <div className="scrim center" onMouseDown={onClose}>
      <div className="modal" role="dialog" aria-modal aria-label={title} style={{ width }} onMouseDown={(e) => e.stopPropagation()}>
        <header className="modal-h"><h2>{title}</h2><Close onClick={onClose} /></header>
        {children}
      </div>
    </div>, document.body)
}

export const KV = ({ rows }: { rows: [string, ReactNode][] }) => (
  <dl className="kv">{rows.map(([k, v]) => (<div key={k}><dt>{k}</dt><dd>{v}</dd></div>))}</dl>
)

/** a dropdown button; closes on Esc or a click outside */
export function Popover({ label, open, setOpen, children, className = '', right }: { label: ReactNode; open: boolean; setOpen: (v: boolean) => void; children: ReactNode; className?: string; right?: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const d = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false) }
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', d); document.addEventListener('keydown', k)
    return () => { document.removeEventListener('mousedown', d); document.removeEventListener('keydown', k) }
  }, [open]) // eslint-disable-line
  return (
    <div className={`pop ${className}`} ref={ref}>
      <button className="pop-b" aria-expanded={open} onClick={() => setOpen(!open)}><span>{label}</span>{I.down}</button>
      {open && <div className={`pop-p${right ? ' right' : ''}`}>{children}</div>}
    </div>
  )
}
