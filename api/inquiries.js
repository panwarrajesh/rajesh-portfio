import { handleApiRequest } from '../server/inquiryServer.js'

export default async function handler(req, res) {
  req.url = '/api/inquiries'
  return handleApiRequest(req, res)
}
