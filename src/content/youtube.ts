const youtubeIdPattern = /^[\w-]{11}$/

// Accepts the link formats YouTube hands out: youtu.be/ID, watch?v=ID, shorts/ID, embed/ID, live/ID.
export function parseYouTubeId(url: string) {
  const value = url.trim()
  if (youtubeIdPattern.test(value)) return value

  try {
    const link = new URL(value)
    const host = link.hostname.replace(/^(www\.|m\.|music\.)/, '')
    if (host === 'youtu.be') {
      const id = link.pathname.split('/')[1]
      return youtubeIdPattern.test(id) ? id : null
    }
    if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
      const fromQuery = link.searchParams.get('v')
      if (fromQuery && youtubeIdPattern.test(fromQuery)) return fromQuery
      const [kind, id] = link.pathname.split('/').filter(Boolean)
      if (['shorts', 'embed', 'live', 'v'].includes(kind) && youtubeIdPattern.test(id)) return id
    }
  } catch {
    return null
  }
  return null
}

export const youtubeThumbnail = (id: string, size: 'hq' | 'maxres' = 'hq') =>
  `https://i.ytimg.com/vi/${id}/${size === 'maxres' ? 'maxresdefault' : 'hqdefault'}.jpg`

export const youtubeEmbedUrl = (id: string) =>
  `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1`

export const youtubeWatchUrl = (id: string) => `https://www.youtube.com/watch?v=${id}`
