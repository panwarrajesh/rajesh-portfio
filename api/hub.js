import { handleApiRequest } from '../server/inquiryServer.js'

export default async function handler(req, res) {
  const rawUrl = String(req.url || '/api/hub')
  const parsed = new URL(rawUrl, 'http://localhost')
  const hubPath = req.query?.hubPath || parsed.searchParams.get('hubPath')
  if (hubPath) {
    parsed.searchParams.delete('hubPath')
    const qs = parsed.searchParams.toString()
    req.url = qs ? `${hubPath}?${qs}` : hubPath
  }
  return handleApiRequest(req, res)
}
