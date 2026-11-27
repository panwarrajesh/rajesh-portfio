import { handleApiRequest } from '../../server/inquiryServer.js'

export default async function handler(req, res) {
  req.url = '/api/ai/chat'
  return handleApiRequest(req, res)
}
