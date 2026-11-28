import { useEffect, useRef, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import { useLanguage } from '../content/language'
import type { Moment } from '../types/archive'

type MomentLightboxProps = {
  moments: Moment[]
  activeIndex: number | null
  onChange: (index: number) => void
  onClose: () => void
}

export default function MomentLightbox({ moments, activeIndex, onChange, onClose }: MomentLightboxProps) {
  const { t } = useLanguage()
  const moment = activeIndex === null ? null : moments[activeIndex]
  const isOpen = activeIndex !== null
  const stageRef = useRef<HTMLElement>(null)
  const closeButtonRef = useRef<HTMLButtonElement>(null)

  // Move focus into the dialog when it opens and give it back to the opener when it closes.
  useEffect(() => {
    if (!isOpen) return
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null
    closeButtonRef.current?.focus()
    return () => { if (opener?.isConnected) opener.focus({ preventScroll: true }) }
  }, [isOpen])

  useEffect(() => {
    if (activeIndex === null) return

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
      if (event.key === 'ArrowLeft') onChange((activeIndex - 1 + moments.length) % moments.length)
      if (event.key === 'ArrowRight') onChange((activeIndex + 1) % moments.length)
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [activeIndex, moments.length, onChange, onClose])

  if (!moment) return null

  const showNavigation = moments.length > 1
  const changeImage = (direction: -1 | 1) => {
    if (activeIndex === null) return
    onChange((activeIndex + direction + moments.length) % moments.length)
  }

  // Keep Tab inside the modal dialog.
  const trapFocus = (event: ReactKeyboardEvent<HTMLElement>) => {
    if (event.key !== 'Tab') return
    const focusable = Array.from(stageRef.current?.querySelectorAll<HTMLElement>('button') ?? [])
    if (focusable.length === 0) return
    const first = focusable[0]
    const last = focusable[focusable.length - 1]
    if (event.shiftKey && (document.activeElement === first || !stageRef.current?.contains(document.activeElement))) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && (document.activeElement === last || !stageRef.current?.contains(document.activeElement))) {
      event.preventDefault()
      first.focus()
    }
  }

  return (
    <div className="photo-viewer" role="presentation" onClick={(event) => { if (!(event.target as Element).closest('img, button')) onClose() }}>
      <section className="photo-viewer-stage" ref={stageRef} role="dialog" aria-modal="true" aria-label={t.lightbox} onKeyDown={trapFocus}>
        <img className="photo-viewer-image" src={moment.src} alt={moment.alt} />
        <button className="photo-viewer-close" ref={closeButtonRef} onClick={onClose} type="button" aria-label={t.closePhoto}><span className="photo-viewer-glyph" aria-hidden="true">×</span></button>
        {showNavigation && (
          <>
            <button className="photo-viewer-arrow photo-viewer-previous" onClick={() => changeImage(-1)} type="button" aria-label={t.previousPhoto}><span className="photo-viewer-glyph" aria-hidden="true">←</span></button>
            <button className="photo-viewer-arrow photo-viewer-next" onClick={() => changeImage(1)} type="button" aria-label={t.nextPhoto}><span className="photo-viewer-glyph" aria-hidden="true">→</span></button>
          </>
        )}
      </section>
    </div>
  )
}
