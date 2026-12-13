import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { consoleGreeting } from './utils/consoleGreeting.ts'

const root = createRoot(document.getElementById('root')!)

// ?reel-export: the bare intro reel that `npm run reel` records to MP4 (loaded on its own, never part of the site)
if (new URLSearchParams(window.location.search).has('reel-export')) {
  import('./reel/ReelExport.tsx').then(({ default: ReelExport }) => root.render(<ReelExport />))
} else {
  consoleGreeting()
  root.render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}
