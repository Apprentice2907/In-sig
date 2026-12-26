import '@fontsource-variable/manrope'
import '@fontsource-variable/figtree'
import '@fontsource-variable/source-sans-3'
import '@fontsource-variable/lexend-deca'
import './styles.css'
import './crm.css'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { prefill } from './engine/scan'

prefill()

createRoot(document.getElementById('root')!).render(<App />)
