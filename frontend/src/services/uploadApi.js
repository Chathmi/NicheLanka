const BASE = import.meta.env.VITE_API_URL || ''

export async function uploadImage(file) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    throw new Error(`${file.name}: choose a JPG, PNG or WebP image.`)
  }
  if (file.size > 5 * 1024 * 1024) throw new Error(`${file.name}: the image must be 5 MB or smaller.`)

  const token = localStorage.getItem('nl_token') || localStorage.getItem('nl_admin_token')
  const res = await fetch(`${BASE}/api/uploads`, {
    method: 'POST',
    headers: { 'Content-Type': file.type, ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: file,
  })
  const body = await res.json().catch(() => null)
  if (!res.ok || !body?.success) throw new Error(body?.error?.message || `${file.name}: upload failed.`)
  return body.data.url
}
