import { useRef, useState } from 'react'
import { useLanguage } from '../content/language'
import { youtubeEmbedUrl, youtubeThumbnail, youtubeWatchUrl } from '../content/youtube'
import type { Vlog } from '../types/archive'

type TripVlogsProps = {
  vlogs: Vlog[]
  place: string
}

export default function TripVlogs({ vlogs, place }: TripVlogsProps) {
  const { language, t } = useLanguage()
  const [activeIndex, setActiveIndex] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [lowResPosters, setLowResPosters] = useState<string[]>([])
  // The poster button disappears when playback starts; move focus to the player so it does not fall back to <body>.
  const focusPlayerRef = useRef(false)

  if (vlogs.length === 0) return null

  const hasEpisodes = vlogs.length > 1
  const vlogTitle = (vlog: Vlog, index: number) => {
    const title = language === 'en' ? vlog.titleEn ?? vlog.title : vlog.title
    if (title) return title
    return hasEpisodes ? `${t.vlogFallbackTitle(place)} · ${t.vlogPart(index + 1)}` : t.vlogFallbackTitle(place)
  }
  const active = vlogs[activeIndex]
  const activeTitle = vlogTitle(active, activeIndex)
  const usesLowResPoster = lowResPosters.includes(active.youtubeId)

  const selectVlog = (index: number) => {
    setActiveIndex(index)
    setIsPlaying(true)
  }

  return (
    <section className="trip-vlogs" id="trip-vlogs" aria-labelledby="trip-vlogs-title">
      <div className="trip-gallery-heading">
        <div>
          <p className="eyebrow"><span className="eyebrow-mark" aria-hidden="true">✳</span> {t.vlogEyebrow}</p>
          <h2 id="trip-vlogs-title">{t.vlogHeading(place)}</h2>
        </div>
        <p>{t.vlogCountText(vlogs.length)}</p>
      </div>

      <div className={`vlog-layout${hasEpisodes ? ' has-episodes' : ''}`}>
        <div className="vlog-main">
          <div className="vlog-player">
            {isPlaying ? (
              <iframe
                key={active.youtubeId}
                ref={(frame) => {
                  if (frame && focusPlayerRef.current) {
                    focusPlayerRef.current = false
                    frame.focus()
                  }
                }}
                src={youtubeEmbedUrl(active.youtubeId)}
                title={t.vlogPlayer(activeTitle)}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                referrerPolicy="strict-origin-when-cross-origin"
                allowFullScreen
              />
            ) : (
              <button className="vlog-poster" type="button" onClick={() => { focusPlayerRef.current = true; setIsPlaying(true) }} aria-label={t.playVlog(activeTitle)}>
                <img
                  key={active.youtubeId}
                  src={youtubeThumbnail(active.youtubeId, usesLowResPoster ? 'hq' : 'maxres')}
                  alt=""
                  onLoad={(event) => {
                    // YouTube answers a missing maxres thumbnail with a 120px placeholder image.
                    if (!usesLowResPoster && event.currentTarget.naturalWidth <= 120) setLowResPosters((ids) => [...ids, active.youtubeId])
                  }}
                  onError={() => { if (!usesLowResPoster) setLowResPosters((ids) => [...ids, active.youtubeId]) }}
                />
                <span className="vlog-poster-shade" />
                <span className="vlog-play" aria-hidden="true">
                  <svg viewBox="0 0 24 24"><path d="M8 5.5v13l10.5-6.5z" /></svg>
                </span>
              </button>
            )}
          </div>

          <div className="vlog-meta">
            <p>{hasEpisodes && <span>{isPlaying && `${t.nowPlaying} · `}{t.vlogPart(activeIndex + 1)}/{vlogs.length}</span>}<strong>{activeTitle}</strong></p>
            <a href={youtubeWatchUrl(active.youtubeId)} target="_blank" rel="noreferrer">{t.watchOnYouTube} <span aria-hidden="true">↗</span></a>
          </div>
        </div>

        {hasEpisodes && (
          <div className="vlog-side">
            <ol className="vlog-list" aria-label={t.vlogList}>
              {vlogs.map((vlog, index) => (
                <li key={vlog.youtubeId}>
                  <button
                    className={`vlog-item${index === activeIndex ? ' is-active' : ''}`}
                    type="button"
                    onClick={() => selectVlog(index)}
                    aria-current={index === activeIndex ? 'true' : undefined}
                    aria-label={t.playVlog(vlogTitle(vlog, index))}
                  >
                    <span className="vlog-item-index" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                    <span className="vlog-item-thumb">
                      <img src={youtubeThumbnail(vlog.youtubeId)} alt="" loading="lazy" />
                      <span aria-hidden="true">▶</span>
                    </span>
                    <span className="vlog-item-title">{vlogTitle(vlog, index)}</span>
                  </button>
                </li>
              ))}
            </ol>
          </div>
        )}
      </div>
    </section>
  )
}
