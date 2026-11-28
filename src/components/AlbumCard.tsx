import { Link } from 'react-router-dom'
import { formattedTripDate, localizedPlace, localizedPlaceWithRegion, localizedTripTitle, tripDayCount, useLanguage } from '../content/language'
import type { Visit } from '../types/archive'

type AlbumCardProps = {
  visit: Visit
  index: number
}

export default function AlbumCard({ visit, index }: AlbumCardProps) {
  const { language, t } = useLanguage()
  const place = localizedPlace(visit.place, language)
  const title = localizedTripTitle(visit.place, language, tripDayCount(visit.id, visit.endDate), visit.stayDays)
  const date = formattedTripDate(visit.id, language, visit.date, visit.endDate)

  const rememberScrollPosition = () => {
    window.sessionStorage.setItem('tripReturnScrollY', String(window.scrollY))
  }

  return (
    <article className={`album-card album-card-${index % 3}`} data-reveal>
      {/* The title link below is the card's single tab stop; this cover link only widens the click area. */}
      <Link className="album-cover" to={`/trips/${visit.id}`} onClick={rememberScrollPosition} tabIndex={-1} aria-hidden="true">
        <img src={visit.cover} alt={`${place}: ${title}`} loading="lazy" style={visit.coverPosition ? { objectPosition: visit.coverPosition } : undefined} />
        <span className="cover-shade" />
        <span className="cover-open" aria-hidden="true">↗</span>
        <span className="cover-media">
          <span aria-hidden="true">▧</span> {visit.images.length} {t.photoCount}
          {visit.vlogs.length > 0 && <span className="cover-video"><span aria-hidden="true">▶</span>{t.vlogCountText(visit.vlogs.length)}</span>}
        </span>
      </Link>
      <div className="album-card-copy">
        <div className="album-card-meta">
          <span className="album-location">{localizedPlaceWithRegion(visit.place, visit.region, language)}</span>
          <span className="album-date">{date}</span>
        </div>
        <Link className="album-title-button" to={`/trips/${visit.id}`} onClick={rememberScrollPosition} aria-label={t.openTrip(title)}>
          <span>{title}</span><span aria-hidden="true">↗</span>
        </Link>
        <p>{language === 'vi' ? visit.note : t.photoFromTrip(place, date)}</p>
      </div>
    </article>
  )
}
