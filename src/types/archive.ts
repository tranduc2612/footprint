export type VlogSource = {
  url: string
  title?: string
  titleEn?: string
}

export type Vlog = VlogSource & {
  youtubeId: string
}

export type Visit = {
  id: string
  place: string
  region: string
  title: string
  date: string
  endDate?: string
  stayDays?: number
  previousIds?: string[]
  year: number
  images: string[]
  vlogs: Vlog[]
  cover: string
  coverPosition?: string
  note: string
}

export type VisitSource = Omit<Visit, 'vlogs'> & {
  vlogs?: VlogSource[]
}

export type Moment = {
  src: string
  alt: string
  place: string
  date: string
}

export type Place = {
  name: string
  region: string
  visits: number
  latitude: number
  longitude: number
}

export type ArchiveData = {
  stats: {
    places: number
    trips: number
    moments: number
  }
  heroImage: string
  places: Place[]
  visits: Visit[]
  gallery: Moment[]
}

export type ArchiveSource = Omit<ArchiveData, 'visits'> & {
  visits: VisitSource[]
}
