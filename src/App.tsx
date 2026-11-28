import { useEffect, useLayoutEffect, useRef } from 'react'
import { Link, Route, Routes, useLocation, useNavigationType } from 'react-router-dom'
import './App.css'
import { brandName, LanguageProvider, LanguageToggle, useLanguage } from './content/language'
import HomePage from './pages/HomePage'
import TripDetailPage from './pages/TripDetailPage'

const scrollPositionsKey = 'routeScrollPositions'

function readScrollPositions(): Record<string, number> {
  try {
    const saved = JSON.parse(window.sessionStorage.getItem(scrollPositionsKey) ?? '{}')
    return saved && typeof saved === 'object' ? saved : {}
  } catch {
    return {}
  }
}

// Scroll back to a saved position. Right after the page remounts it can still be too short (images decoding),
// so keep retrying while it grows, until the target is reached, the user scrolls, or 2 seconds pass.
function restoreScrollPosition(top: number) {
  const scroll = () => window.scrollTo({ top, left: 0, behavior: 'instant' })
  const reached = () => Math.abs(window.scrollY - top) <= 1
  scroll()
  if (reached() || !('ResizeObserver' in window)) return

  const userEvents = ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const
  const observer = new ResizeObserver(() => {
    scroll()
    if (reached()) stop()
  })
  const timer = window.setTimeout(() => stop(), 2000)
  function stop() {
    observer.disconnect()
    window.clearTimeout(timer)
    userEvents.forEach((name) => window.removeEventListener(name, stop))
  }
  observer.observe(document.body)
  userEvents.forEach((name) => window.addEventListener(name, stop, { passive: true }))
}

function RouteScrollManager() {
  const location = useLocation()
  const navigationType = useNavigationType()
  const lastLocation = useRef<typeof location | null>(null)
  const currentKey = useRef(location.key)
  const scrollPositions = useRef<Record<string, number>>(readScrollPositions())
  const entryScrollY = useRef<number | undefined>(undefined)

  useLayoutEffect(() => {
    window.history.scrollRestoration = 'manual'
  }, [])

  // Remember the scroll position of every history entry so the browser Back button can return to it.
  // Read the saved value before the new page renders any scroll event that could overwrite it.
  useLayoutEffect(() => {
    entryScrollY.current = scrollPositions.current[location.key]
    currentKey.current = location.key
  }, [location.key])

  useEffect(() => {
    const persist = () => {
      try {
        window.sessionStorage.setItem(scrollPositionsKey, JSON.stringify(scrollPositions.current))
      } catch {
        // Scroll restoration is a convenience; ignore unavailable storage.
      }
    }
    const remember = () => { scrollPositions.current[currentKey.current] = window.scrollY }

    // Also record right before a link click or Back/Forward, in case no scroll event fired yet (e.g. a background tab).
    window.addEventListener('scroll', remember, { passive: true })
    window.addEventListener('click', remember, true)
    window.addEventListener('popstate', remember)
    window.addEventListener('pagehide', persist)
    return () => {
      window.removeEventListener('scroll', remember)
      window.removeEventListener('click', remember, true)
      window.removeEventListener('popstate', remember)
      window.removeEventListener('pagehide', persist)
      persist()
    }
  }, [])

  useEffect(() => {
    if (lastLocation.current === location) return
    const isInitialLocation = lastLocation.current === null
    lastLocation.current = location
    try {
      window.sessionStorage.setItem(scrollPositionsKey, JSON.stringify(scrollPositions.current))
    } catch {
      // Ignore unavailable storage.
    }

    if (location.pathname.startsWith('/trips/')) {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
      return
    }

    if (isInitialLocation) {
      window.sessionStorage.removeItem('tripReturnScrollY')
      const initialAnchorId = location.hash.replace(/^#/, '')
      window.requestAnimationFrame(() => {
        const initialAnchor = initialAnchorId ? document.getElementById(initialAnchorId) : null
        if (initialAnchor) {
          initialAnchor.scrollIntoView({ behavior: 'instant', block: 'start' })
        } else {
          window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
        }
      })
      return
    }

    const restore = (top: number) => restoreScrollPosition(top)
    const historyScrollY = entryScrollY.current
    if (navigationType === 'POP' && typeof historyScrollY === 'number') {
      window.sessionStorage.removeItem('tripReturnScrollY')
      restore(historyScrollY)
      return
    }

    const savedScrollY = window.sessionStorage.getItem('tripReturnScrollY')
    if (savedScrollY !== null) {
      restore(Number(savedScrollY))
      window.sessionStorage.removeItem('tripReturnScrollY')
      return
    }

    const anchorId = (location.hash || location.state?.scrollToHash || '').replace(/^#/, '')
    if (anchorId) window.requestAnimationFrame(() => document.getElementById(anchorId)?.scrollIntoView({ behavior: 'smooth' }))
  }, [location, navigationType])

  return null
}

function NotFoundPage() {
  const { t } = useLanguage()

  useEffect(() => {
    document.title = `${t.notFoundTitle} | ${brandName}`
  }, [t.notFoundTitle])

  return (
    <div className="site-shell trip-page">
      <main className="trip-not-found">
        <header className="trip-topbar">
          <Link className="wordmark" to="/#top" aria-label={t.homeLinkDetail}>
            <span className="wordmark-symbol" aria-hidden="true">d.</span>
            <span>Dấu Chân<small>{t.brandSubtitle}</small></span>
          </Link>
          <LanguageToggle />
        </header>
        <p className="eyebrow">{t.notFoundEyebrow}</p>
        <h1>{t.notFoundTitle}</h1>
        <Link className="hero-link" to="/">{t.homeButton} <span aria-hidden="true">←</span></Link>
      </main>
    </div>
  )
}

export default function App() {
  return (
    <LanguageProvider>
      <RouteScrollManager />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/trips/:tripId" element={<TripDetailPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </LanguageProvider>
  )
}
