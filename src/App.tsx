import { useEffect, useRef, useState } from 'react'
import { META } from './data'
import { healStaleRun } from './engine/scan'
import { fmtClock } from './engine/rules'
import { Crm } from './sections/Crm'
import { Delivery } from './sections/Delivery'
import { Sales } from './sections/Sales'
import { resetDemo, useDesk, useEngine } from './store'
import { Lamp } from './ui/bits'

const SECTIONS = [
  { key: 'delivery', n: '01', label: 'Delivery', who: 'operator console' },
  { key: 'sales', n: '02', label: 'Sales desk', who: 'signals and briefs' },
  { key: 'crm', n: '03', label: 'CRM', who: 'accounts and analytics' },
] as const

const parse = () => {
  const [, sec = 'delivery', sub = ''] = window.location.hash.replace(/^#/, '').split('/')
  return { sec: SECTIONS.some((s) => s.key === sec) ? sec : 'delivery', sub }
}

export function App() {
  const [route, setRoute] = useState(parse)
  const run = useEngine((s) => s.run)
  const hot = useEngine((s) => Object.values(s.signals).filter((x) => x.delivered && x.band === 'hot').length)
  const delivered = useEngine((s) => Object.values(s.signals).filter((x) => x.delivered).length)
  const cfgRev = useDesk((s) => s.cfgRev)
  const sheet = SECTIONS.findIndex((s) => s.key === route.sec)
  const mainRef = useRef<HTMLElement>(null)
  useEffect(() => { mainRef.current?.scrollTo(0, 0) }, [route.sec, route.sub])
  useEffect(() => {
    const h = () => setRoute(parse())
    window.addEventListener('hashchange', h)
    const t = window.setInterval(healStaleRun, 3000)
    return () => { window.removeEventListener('hashchange', h); window.clearInterval(t) }
  }, [])

  return (
    <div className="app">
      <header className="top">
        <a className="brand" href="#/delivery"><span className="mark" aria-hidden><i /><i /><i /></span><b>UPSTREAM</b><span>intent signal engine</span></a>
        <span className="ws">Rex Edge<small>SS pipe & tube · polymers</small></span>
        <nav className="secnav">
          {SECTIONS.map((s) => (
            <a key={s.key} href={`#/${s.key}`} className={route.sec === s.key ? 'on' : ''}>
              <span className="mono">{s.n}</span><b>{s.label}</b><small>{s.who}</small>
              {s.key === 'sales' && delivered > 0 && <i className="badge">{delivered}</i>}
            </a>
          ))}
        </nav>
        <div className="top-r">
          <span className="estat"><Lamp state={run.status} />{run.status === 'running' ? `scan #${run.id} running` : run.id ? `scan #${run.id} · ${fmtClock(run.endedAt)}${hot ? ` · ${hot} hot` : ''}` : 'engine idle'}</span>
          <span className="synth" title={META.note}>synthetic data · seed {META.seed}</span>
          <button className="lnk" onClick={() => { if (window.confirm('Reset the demo? This clears the scan, sales actions and CRM changes.')) resetDemo() }}>reset demo</button>
        </div>
      </header>
      <main ref={mainRef}>
        {route.sec === 'delivery' && <Delivery />}
        {route.sec === 'sales' && <Sales />}
        {route.sec === 'crm' && <Crm sub={route.sub} />}
      </main>
      <footer className="tblock">
        <div className="tb-note"><span>Note</span>{META.note}</div>
        <div><span>Drg no</span>UPS-REX-00{sheet + 1}</div>
        <div><span>Title</span>{SECTIONS[sheet].label}</div>
        <div><span>Ruleset</span>r{cfgRev}</div>
        <div><span>Scan</span>{run.id ? `#${run.id}` : '—'}</div>
        <div><span>Date</span>{new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</div>
        <div><span>Sheet</span>{sheet + 1} of 3</div>
      </footer>
    </div>
  )
}
