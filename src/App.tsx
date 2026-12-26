import { useEffect, useState } from 'react'
import { healStaleRun } from './engine/scan'
import { Crm } from './sections/Crm'
import { Delivery } from './sections/Delivery'
import { Sales } from './sections/Sales'
import { resetDemo, useEngine } from './store'
import { I, Modal, Popover } from './ui/bits'

const MENU = [
  { key: 'delivery', label: 'Delivery', icon: I.search },
  { key: 'sales', label: 'Sales desk', icon: I.signals },
  { key: 'crm', label: 'CRM', icon: I.people },
]

export type Design = 1 | 2 | 3
/** each design has its own link: /?design=1, /?design=2, /?design=3 */
const readDesign = (): Design => {
  const v = Number(new URLSearchParams(window.location.search).get('design'))
  return v === 2 || v === 3 ? v : 1
}
const design = readDesign()

const parse = () => {
  const [, sec = '', sub = '', id = ''] = window.location.hash.replace(/^#/, '').split('/')
  return { sec: MENU.some((m) => m.key === sec) ? sec : 'delivery', sub: decodeURIComponent(sub), id: decodeURIComponent(id) }
}

export function App() {
  const [route, setRoute] = useState(parse)
  const [menu, setMenu] = useState(false)
  const [ask, setAsk] = useState(false)
  const running = useEngine((s) => s.run.status === 'running')
  const speed = useEngine((s) => s.speed)
  const delivered = useEngine((s) => Object.values(s.signals).filter((x) => x.delivered).length)
  useEffect(() => { document.querySelector('.page')?.scrollTo(0, 0) }, [route])
  useEffect(() => {
    const h = () => setRoute(parse())
    window.addEventListener('hashchange', h)
    const t = window.setInterval(healStaleRun, 3000)
    return () => { window.removeEventListener('hashchange', h); window.clearInterval(t) }
  }, [])

  if (route.sec === 'crm') return <Crm sub={route.sub} id={route.id} />

  return (
    <div className={`app d${design}`}>
      <header className="top">
        <a className="brand" href="#/delivery"><b>Upstream</b><span>for Rex Edge</span></a>
        <nav aria-label="Main">
          {MENU.map((m) => (
            <a key={m.key} href={`#/${m.key}`} className={route.sec === m.key ? 'on' : ''} aria-current={route.sec === m.key ? 'page' : undefined}>
              {m.icon}<span>{m.label}</span>
              {m.key === 'delivery' && running && <i className="spin" title="Scan running" />}
              {m.key === 'sales' && delivered > 0 && <em>{delivered}</em>}
            </a>
          ))}
        </nav>
        <Popover label="Demo options" open={menu} setOpen={setMenu} className="demo" right>
          <p>All companies, people and articles here are invented.</p>
          <label>Scan speed
            <select value={speed} onChange={(e) => useEngine.setState({ speed: +e.target.value })}><option value={1}>Normal</option><option value={2}>2× faster</option><option value={4}>4× faster</option></select>
          </label>
          <button className="btn" onClick={() => { setMenu(false); setAsk(true) }}>Reset demo</button>
        </Popover>
      </header>
      {route.sec === 'delivery' && <Delivery design={design} />}
      {route.sec === 'sales' && <Sales id={route.sub} design={design} />}
      {ask && (
        <Modal title="Reset the demo?" onClose={() => setAsk(false)} width={420}>
          <div className="modal-b"><p>This clears the scan, sales actions and CRM changes, and puts the settings back to default. Delivery and Sales desk stay empty until you start a scan.</p></div>
          <div className="modal-f"><button className="btn" onClick={() => setAsk(false)}>Cancel</button><button className="btn primary" disabled={running} onClick={() => { resetDemo(); setAsk(false) }}>{running ? 'Wait for the scan to finish' : 'Reset demo'}</button></div>
        </Modal>
      )}
    </div>
  )
}
