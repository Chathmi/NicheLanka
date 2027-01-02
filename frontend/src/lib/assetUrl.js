// Old uploads are stored as relative paths like /uploads/<file>.jpg.
// In production the frontend and API are on different hosts, so point those at the API host.
let base = import.meta.env.VITE_API_URL || ''
if (base.endsWith('/')) {
  base = base.slice(0, -1)
}

export function resolveAssetUrl(url) {
  if (!url) {
    return url
  }
  if (url.startsWith('/uploads/')) {
    return base + url
  }
  return url
}
