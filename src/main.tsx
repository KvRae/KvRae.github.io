import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { consoleGreeting } from './utils/consoleGreeting.ts'
import { initAnalytics } from './utils/analytics.ts'

const root = createRoot(document.getElementById('root')!)

// ?reel-export: the bare intro reel that `npm run reel` records to MP4 (loaded on its own, never part of the site)
if (new URLSearchParams(window.location.search).has('reel-export')) {
  import('./reel/ReelExport.tsx').then(({ default: ReelExport }) => root.render(<ReelExport />))
} else if (new URLSearchParams(window.location.search).has('teaser-export')) {
  // ?teaser-export: the LinkedIn teaser that `npm run teaser` records to a GIF
  import('./reel/TeaserExport.tsx').then(({ default: TeaserExport }) => root.render(<TeaserExport />))
} else {
  consoleGreeting()
  initAnalytics()
  root.render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}
