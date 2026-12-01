/**
 * Central Hiring, Contact & Availability Configuration for Rajesh Panwar.
 * Edit `availability` here anytime to update your live status indicator across the portfolio.
 */

export const HIRE_CONFIG = {
  availability: {
    status: 'Open to Opportunities',
    isAvailable: true,
    subtitle: 'Available for Full-Time Roles, Freelance Projects & Collaborations',
    responseTime: 'Usually replies within a few hours',
  },
  contact: {
    name: 'Rajesh Panwar',
    role: 'Full Stack Developer | React.js | Node.js | JavaScript',
    shortRole: 'Full Stack Developer',
    location: 'Badli, Palwal, Haryana',
    phoneDisplay: '7082589114',
    phoneFormatted: '+91 7082589114',
    telHref: 'tel:+917082589114',
    whatsappNumber: '917082589114',
    whatsappMessage:
      'Hello Rajesh, I visited your portfolio and would like to discuss a work opportunity with you.',
    email: 'panwarrajesh2003@gmail.com',
    emailSubject: 'Work Opportunity for Rajesh Panwar',
    // Set actual profile URLs below when ready; leave blank until verified
    githubUrl: '',
    linkedinUrl: '',
  },
  delivery: {
    // Backend API endpoint handled by server/inquiryServer.js (proxied via Vite /api)
    apiEndpoint: '/api/inquiries',
  },
  workTypes: [
    'Full-Time Job',
    'Part-Time Job',
    'Freelance Project',
    'Website Development',
    'React.js Development',
    'Node.js / Backend Development',
    'Full Stack Development',
    'Business Collaboration',
    'Other',
  ],
  budgetOptions: [
    'Prefer to discuss / Not sure yet',
    'Under ₹15,000 ($200)',
    '₹15,000 – ₹50,000 ($200 – $600)',
    '₹50,000 – ₹1,50,000 ($600 – $2,000)',
    '₹1,50,000+ ($2,000+)',
    'Full-Time / Monthly Retainer',
  ],
}

export function buildWhatsAppUrl(message = HIRE_CONFIG.contact.whatsappMessage) {
  return `https://wa.me/${HIRE_CONFIG.contact.whatsappNumber}?text=${encodeURIComponent(message)}`
}

export function buildMailtoUrl({
  email = HIRE_CONFIG.contact.email,
  subject = HIRE_CONFIG.contact.emailSubject,
  body = '',
} = {}) {
  const params = new URLSearchParams()
  if (subject) params.set('subject', subject)
  if (body) params.set('body', body)
  const qs = params.toString()
  return `mailto:${email}${qs ? `?${qs}` : ''}`
}

export function isConfiguredSocialUrl(url) {
  if (!url || typeof url !== 'string') return false
  const trimmed = url.trim()
  if (!/^https?:\/\//i.test(trimmed)) return false
  // Treat bare root domain placeholders as unconfigured
  return !/^https?:\/\/(www\.)?(github|linkedin)\.com\/?$/i.test(trimmed)
}

export function validateEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test((value || '').trim())
}

export function validatePhone(value) {
  const raw = (value || '').trim()
  if (!raw) return false
  if (!/^[+\d\s().-]+$/.test(raw)) return false
  const digits = raw.replace(/\D/g, '')
  return digits.length >= 7 && digits.length <= 15
}

/**
 * Sends a real inquiry to either a user-configured HTTPS endpoint (e.g. Formspree)
 * or the backend API (/api/inquiries). Never fakes success when delivery fails.
 */
export async function submitInquiryRequest(payload, configuredEndpoint = '') {
  const endpoint =
    configuredEndpoint && /^https?:\/\//i.test(configuredEndpoint.trim())
      ? configuredEndpoint.trim()
      : HIRE_CONFIG.delivery.apiEndpoint

  let res
  try {
    res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(payload),
    })
  } catch {
    throw new Error(
      'Unable to reach the inquiry delivery server. Please verify the backend is running or use WhatsApp / Direct Email below.'
    )
  }

  let data = null
  const contentType = res.headers.get('content-type') || ''
  if (contentType.includes('application/json')) {
    try {
      data = await res.json()
    } catch {
      data = null
    }
  }

  if (!res.ok || (data && data.ok === false)) {
    const serverMsg =
      (data && (data.error || data.message)) ||
      `Delivery failed with HTTP ${res.status}. Configure the email backend (.env) or a form endpoint in Edit Data.`
    throw new Error(serverMsg)
  }

  // Require an explicit confirmation for our local API endpoint so an HTML 404/Vite fallback can't spoof success
  if (endpoint.startsWith('/api') && (!data || data.delivered !== true)) {
    throw new Error(
      (data && data.error) ||
        'Email delivery is not configured on the server yet. Please use WhatsApp or Direct Email below.'
    )
  }

  return data || { ok: true, delivered: true }
}
