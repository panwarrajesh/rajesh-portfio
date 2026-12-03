export const RESUME_STORAGE_KEY = 'rp-resume-data-v2'

export const RESUME_ACCENT_SWATCHES = [
  { name: 'Cobalt Sky', hex: '#0284C7' },
  { name: 'Electric Violet', hex: '#7C3AED' },
  { name: 'Emerald Teal', hex: '#059669' },
  { name: 'Executive Slate', hex: '#1E293B' },
  { name: 'Royal Crimson', hex: '#E11D48' },
  { name: 'Amber Gold', hex: '#D97706' },
]

export const DEFAULT_RESUME_DATA = {
  name: 'Rajesh Panwar',
  title: 'Full Stack Developer | React.js · Node.js · JavaScript',
  photo: '/images/profile.jpg',
  email: 'panwarrajesh2003@gmail.com',
  phone: '+91 7082589114',
  location: 'Palwal, Haryana, India',
  links: 'github.com/panwarrajesh',
  accentHex: '#0284C7',
  summary:
    'Full Stack Developer (BCA, Glocal University, 2024) with ~2 years of experience building modern, scalable web applications with React.js, Angular, Node.js, Express.js, MySQL, and Prisma ORM across HRMS, CRM, and SFA systems.',
  skills: [
    'HTML5', 'CSS3', 'JavaScript', 'React.js', 'Angular', 'Tailwind CSS',
    'Node.js', 'Express.js', 'REST APIs', 'MySQL', 'Prisma ORM',
    'Git', 'GitHub', 'VS Code', 'Postman',
  ],
  education: [{ degree: 'Bachelor of Computer Applications (BCA)', institute: 'Glocal University · 2024' }],
  experience: [
    {
      role: 'Full Stack / Frontend Developer',
      company: 'Organization (Editable)',
      duration: 'Approx. 2 Years',
      desc: 'Built responsive UIs with React.js & Angular and integrated Node.js / Express REST APIs with MySQL & Prisma ORM for HRMS, CRM, and SFA workflows.',
    },
  ],
  projects: [
    { title: 'Rajesh Video Studio', desc: 'Interactive browser-based video and photo editing application.' },
    { title: 'Rajesh AI', desc: 'Personal AI assistant & prompt workflow web application.' },
    { title: 'HRMS', desc: 'Human Resource Management System with attendance, leave, and employee modules.' },
    { title: 'CRM / SFA', desc: 'Business pipeline and Sales Force Automation applications.' },
    { title: 'LocalMart', desc: 'Local marketplace web app with product discovery and cart flows.' },
  ],
  tables: [],
  customSections: [],
  languages: ['Hindi', 'English'],
  declaration:
    'I hereby declare that the above information is true to the best of my knowledge and belief.',
}

export const EMPTY_RESUME_DATA = {
  name: '',
  title: '',
  photo: '',
  email: '',
  phone: '',
  location: '',
  links: '',
  accentHex: '#0284C7',
  summary: '',
  skills: [],
  education: [],
  experience: [],
  projects: [],
  tables: [],
  customSections: [],
  languages: [],
  declaration: '',
}

export function createAcademicTablePreset() {
  return {
    id: `tbl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: 'Academic Qualifications',
    columns: ['Examination / Degree', 'Board / University', 'Year', 'Percentage / CGPA'],
    rows: [
      ['Bachelor of Computer Applications (BCA)', 'Glocal University', '2024', 'First Division'],
      ['12th (Senior Secondary)', 'Board of School Education', '—', '—'],
      ['10th (High School)', 'Board of School Education', '—', '—'],
    ],
  }
}

export function createCustomTablePreset() {
  return {
    id: `tbl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: 'Custom Details Table',
    columns: ['Item / Category', 'Details', 'Year / Status'],
    rows: [
      ['Sample Entry 1', 'Edit or add your details here', 'Completed'],
      ['Sample Entry 2', 'Click + Row or + Col anytime', 'Active'],
    ],
  }
}

export function normalizeResumeData(raw) {
  if (!raw || typeof raw !== 'object') return DEFAULT_RESUME_DATA
  return {
    ...EMPTY_RESUME_DATA,
    ...raw,
    accentHex: raw.accentHex || '#0284C7',
    skills: Array.isArray(raw.skills) ? raw.skills : [],
    education: Array.isArray(raw.education) ? raw.education : [],
    experience: Array.isArray(raw.experience) ? raw.experience : [],
    projects: Array.isArray(raw.projects) ? raw.projects : [],
    tables: Array.isArray(raw.tables)
      ? raw.tables.map((t, idx) => ({
          id: t?.id || `tbl-${idx}`,
          title: String(t?.title || 'Table'),
          columns: Array.isArray(t?.columns) && t.columns.length > 0 ? t.columns.map(String) : ['Column 1', 'Column 2'],
          rows: Array.isArray(t?.rows) ? t.rows.map((r) => (Array.isArray(r) ? r.map((c) => String(c ?? '')) : [])) : [],
        }))
      : [],
    customSections: Array.isArray(raw.customSections)
      ? raw.customSections.map((s, idx) => ({
          id: s?.id || `sec-${idx}`,
          title: String(s?.title || 'Custom Section'),
          items: Array.isArray(s?.items) ? s.items.map(String) : [],
        }))
      : [],
    languages: Array.isArray(raw.languages) ? raw.languages : [],
  }
}

export function loadSavedResume() {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(RESUME_STORAGE_KEY)
    return raw ? normalizeResumeData(JSON.parse(raw)) : null
  } catch {
    return null
  }
}

export function saveResumeToStorage(data) {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(RESUME_STORAGE_KEY, JSON.stringify(data))
  } catch {}
}

export function hexToRgbTuple(hex = '#0284C7') {
  const clean = String(hex || '#0284C7').replace('#', '').trim()
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16) || 2
    const g = parseInt(clean[1] + clean[1], 16) || 132
    const b = parseInt(clean[2] + clean[2], 16) || 199
    return `${r} ${g} ${b}`
  }
  if (clean.length >= 6) {
    const r = parseInt(clean.slice(0, 2), 16) || 2
    const g = parseInt(clean.slice(2, 4), 16) || 132
    const b = parseInt(clean.slice(4, 6), 16) || 199
    return `${r} ${g} ${b}`
  }
  return '2 132 199'
}

/* ---------------------------------------------------------------- */
/* Resume Text & File Parser (PDF, DOCX, TXT, JSON)                 */
/* ---------------------------------------------------------------- */

const SECTION_HEADERS = [
  { key: 'summary', re: /^(professional\s+summary|career\s+summary|summary|career\s+objective|objective|profile|about\s+me)\s*:?$/i },
  { key: 'skills', re: /^(technical\s+skills|skills\s*(&|and)?\s*proficiencies|core\s+skills|key\s+skills|skills)\s*:?$/i },
  { key: 'experience', re: /^(work\s+experience|professional\s+experience|employment\s+history|internships?|experience)\s*:?$/i },
  { key: 'education', re: /^(educational\s+background|education|academic\s+background|academic\s+qualifications|qualifications)\s*:?$/i },
  { key: 'projects', re: /^(personal\s+projects|academic\s+projects|key\s+projects|projects)\s*:?$/i },
  { key: 'certifications', re: /^(certifications?|certificates|courses|training)\s*:?$/i },
  { key: 'achievements', re: /^(achievements?|awards|honors)\s*:?$/i },
  { key: 'languages', re: /^(languages\s+known|language\s+proficiency|languages)\s*:?$/i },
  { key: 'declaration', re: /^(declaration|self\s+declaration)\s*:?$/i },
]

const MONTHS = 'Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec'
const DATE_RANGE_RE = new RegExp(
  `(\\b(?:${MONTHS})[a-z]*\\.?\\s+\\d{4}\\b|\\b\\d{4}\\b)\\s*(?:-|to|–|—)\\s*(present|\\b(?:${MONTHS})[a-z]*\\.?\\s+\\d{4}\\b|\\d{4})`,
  'i'
)

const isBulletLine = (line) => /^[•\-*▪◦·]\s*/.test(line)
const stripBullet = (line) => line.replace(/^[•\-*▪◦·]\s*/, '').replace(/^["'“]+|["'”]+$/g, '').trim()
const isDateLine = (line) => DATE_RANGE_RE.test(line)
const wordCount = (line) => line.split(/\s+/).filter(Boolean).length
const looksLikeHeaderLine = (line) => wordCount(line) <= 8 && !/[.!?]$/.test(line.trim())

function uniq(arr) {
  const seen = new Set()
  return arr.filter((v) => {
    const k = v.toLowerCase()
    if (seen.has(k)) return false
    seen.add(k)
    return true
  })
}

function parseEducation(lines) {
  if (!lines.length) return []
  const markerRe = /^\([A-Za-z.]{2,8}\)$/
  if (lines.some((l) => markerRe.test(l))) {
    const entries = []
    let current = null
    for (const l of lines) {
      if (markerRe.test(l)) {
        if (current) entries.push(current)
        current = []
      } else if (current) {
        current.push(l)
      }
    }
    if (current) entries.push(current)
    return entries.filter((e) => e.length > 0).map((e) => ({ degree: e[0], institute: e.slice(1).join(', ') }))
  }

  // Pair up obvious degree/institute lines if multiple lines exist
  if (lines.length >= 2 && lines.length <= 6 && lines.every((l) => l.length < 110)) {
    return lines.map((l) => {
      const parts = l.split(/\s+[—–-]\s+|\s*,\s*/)
      return { degree: parts[0] || l, institute: parts.slice(1).join(', ') }
    })
  }
  return [{ degree: lines[0], institute: lines.slice(1).join(', ') }]
}

function parseExperience(lines) {
  const entries = []
  let pendingHeader = []
  let current = null

  for (const raw of lines) {
    const line = stripBullet(raw)
    if (!line) continue

    if (isDateLine(line)) {
      current = {
        role: pendingHeader[0] || '',
        company: pendingHeader.slice(1).join(' · '),
        duration: line,
        desc: [],
      }
      entries.push(current)
      pendingHeader = []
    } else if (looksLikeHeaderLine(line) && (!current || current.desc.length > 0)) {
      pendingHeader.push(line)
    } else if (current) {
      current.desc.push(line)
    } else {
      pendingHeader.push(line)
    }
  }

  if (entries.length === 0 && lines.length > 0) {
    return [{ role: stripBullet(lines[0]), company: '', duration: '', desc: lines.slice(1).map(stripBullet).join(' ') }]
  }

  return entries.map((e) => ({ role: e.role, company: e.company, duration: e.duration, desc: e.desc.join(' ') }))
}

function parseProjects(lines) {
  const entries = []
  let current = null
  for (const raw of lines) {
    if (!raw) continue
    const bullet = isBulletLine(raw)
    const stripped = stripBullet(raw)
    if (!stripped) continue
    const isTitle = !bullet && wordCount(stripped) <= 9 && !/[.!?]$/.test(stripped)
    if (isTitle || !current) {
      current = { title: stripped, desc: [] }
      entries.push(current)
    } else {
      current.desc.push(stripped)
    }
  }
  return entries.map((e) => ({ title: e.title, desc: e.desc.join(' ') }))
}

export function parseResumeText(rawText) {
  const lines = String(rawText || '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)

  if (!lines.length) return null

  const joined = lines.join(' ')
  const emailMatch = joined.match(/[\w.+-]+@[\w-]+\.[\w.-]+/)
  const phoneMatch = joined.match(/(\+?\d[\d\s().-]{7,}\d)/)
  const linkedinMatch = joined.match(/(https?:\/\/)?(www\.)?linkedin\.com\/[^\s,]+/i)
  const githubMatch = joined.match(/(https?:\/\/)?(www\.)?github\.com\/[^\s,]+/i)

  let name = ''
  for (const l of lines.slice(0, 6)) {
    if (/[\w.+-]+@[\w-]+\.[\w.-]+/.test(l)) continue
    if (/\d{3,}/.test(l.replace(/\D/g, '')) && l.replace(/\D/g, '').length >= 7) continue
    if (SECTION_HEADERS.some((h) => h.re.test(l))) continue
    if (l.length <= 48 && /^[A-Za-z .'-]+$/.test(l)) {
      name = l
      break
    }
  }

  const found = []
  lines.forEach((l, idx) => {
    for (const h of SECTION_HEADERS) {
      if (h.re.test(l)) {
        found.push({ key: h.key, idx })
        break
      }
    }
  })
  found.sort((a, b) => a.idx - b.idx)

  if (!found.length) return null

  const sections = {}
  found.forEach((f, i) => {
    const end = i + 1 < found.length ? found[i + 1].idx : lines.length
    sections[f.key] = lines.slice(f.idx + 1, end).filter(Boolean)
  })

  const result = { ...EMPTY_RESUME_DATA }
  if (name) result.name = name
  if (emailMatch) result.email = emailMatch[0]
  if (phoneMatch) result.phone = phoneMatch[0].replace(/\s+/g, ' ').trim()
  result.links = [linkedinMatch?.[0], githubMatch?.[0]].filter(Boolean).join(' · ')

  if (sections.summary) {
    result.summary = sections.summary.map(stripBullet).join(' ').trim()
  }

  if (sections.skills) {
    result.skills = uniq(
      sections.skills
        .flatMap((l) => stripBullet(l).split(/,|·|\u2022|\|/))
        .map((s) => s.trim())
        .filter((s) => s.length > 0 && s.length <= 40)
    )
  }

  if (sections.education) result.education = parseEducation(sections.education)
  if (sections.experience) result.experience = parseExperience(sections.experience)
  if (sections.projects) result.projects = parseProjects(sections.projects)

  const customSections = []
  if (sections.certifications?.length) {
    customSections.push({
      id: `sec-cert-${Date.now()}`,
      title: 'Certifications',
      items: sections.certifications.map(stripBullet).filter(Boolean),
    })
  }
  if (sections.achievements?.length) {
    customSections.push({
      id: `sec-ach-${Date.now()}`,
      title: 'Achievements & Awards',
      items: sections.achievements.map(stripBullet).filter(Boolean),
    })
  }
  result.customSections = customSections

  if (sections.languages) {
    result.languages = uniq(
      sections.languages
        .flatMap((l) => stripBullet(l).split(/,|·|\u2022|\|/))
        .map((s) => s.trim())
        .filter((s) => s.length > 0 && s.length <= 40)
    )
  }
  if (sections.declaration) {
    result.declaration = sections.declaration.map(stripBullet).join(' ').trim()
  }

  return normalizeResumeData(result)
}

async function extractPdfText(file) {
  const pdfjsLib = await import('pdfjs-dist')
  try {
    const workerMod = await import('pdfjs-dist/build/pdf.worker.min.js?url')
    pdfjsLib.GlobalWorkerOptions.workerSrc = workerMod.default
  } catch {
    pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.js`
  }

  const buf = await file.arrayBuffer()
  const doc = await pdfjsLib.getDocument({ data: buf }).promise
  let text = ''
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i)
    const content = await page.getTextContent()
    const rows = {}
    content.items.forEach((item) => {
      const y = Math.round(item.transform[5])
      if (!rows[y]) rows[y] = []
      rows[y].push(item)
    })
    const ys = Object.keys(rows).map(Number).sort((a, b) => b - a)
    const pageLines = ys
      .map((y) =>
        rows[y]
          .sort((a, b) => a.transform[4] - b.transform[4])
          .map((it) => it.str)
          .join(' ')
          .replace(/\s+/g, ' ')
          .trim()
      )
      .filter(Boolean)
    text += pageLines.join('\n') + '\n'
  }
  return text
}

export async function importResumeFile(file) {
  if (!file) throw new Error('No file selected.')
  const lower = file.name.toLowerCase()

  if (file.type === 'application/json' || lower.endsWith('.json')) {
    const raw = await file.text()
    const parsedJson = JSON.parse(raw)
    return { data: normalizeResumeData(parsedJson), partial: false, format: 'json' }
  }

  let text = ''
  if (file.type === 'application/pdf' || lower.endsWith('.pdf')) {
    text = await extractPdfText(file)
  } else if (
    lower.endsWith('.docx') ||
    file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ) {
    const mammoth = await import('mammoth')
    const buf = await file.arrayBuffer()
    const result = await mammoth.extractRawText({ arrayBuffer: buf })
    text = result.value
  } else if (file.type === 'text/plain' || lower.endsWith('.txt')) {
    text = await file.text()
  } else {
    throw new Error('Unsupported format — please upload a PDF, DOCX, TXT, or JSON resume file.')
  }

  const cleanText = text.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim()
  const parsed = parseResumeText(cleanText)
  if (parsed) {
    return { data: parsed, partial: false, format: lower.split('.').pop() }
  }
  return {
    data: normalizeResumeData({
      ...EMPTY_RESUME_DATA,
      summary: cleanText.slice(0, 6000) || 'Paste or edit your resume details here.',
    }),
    partial: true,
    format: lower.split('.').pop(),
  }
}

/* ---------------------------------------------------------------- */
/* Shared A4 PDF Export & Isolated Crisp Print Engine                */
/* ---------------------------------------------------------------- */

export async function exportResumePdf(element, filename = 'Resume.pdf', { fitMode = 'single' } = {}) {
  if (!element) throw new Error('Resume preview not ready.')

  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
    import('html2canvas'),
    import('jspdf'),
  ])

  const imgs = Array.from(element.querySelectorAll('img'))
  await Promise.all(
    imgs.map((img) =>
      img.complete
        ? Promise.resolve()
        : new Promise((resolve) => {
            img.addEventListener('load', resolve, { once: true })
            img.addEventListener('error', resolve, { once: true })
            setTimeout(resolve, 2500)
          })
    )
  )
  if (document.fonts?.ready) {
    await document.fonts.ready.catch(() => {})
  }

  const canvas = await html2canvas(element, {
    scale: 2.2,
    backgroundColor: '#ffffff',
    useCORS: true,
    allowTaint: true,
    imageTimeout: 15000,
    windowWidth: 1200,
    scrollX: 0,
    scrollY: 0,
    onclone: (clonedDoc, clonedEl) => {
      const pane = clonedDoc.querySelector('[data-resume-pane="true"]')
      if (pane) {
        pane.style.position = 'static'
        pane.style.left = '0'
        pane.style.top = '0'
        pane.style.width = 'auto'
        pane.style.display = 'block'
      }
      // Remove any broken images inside clone so html2canvas never aborts
      clonedEl.querySelectorAll('img').forEach((im) => {
        if (!im.complete || im.naturalWidth === 0) im.remove()
      })
      clonedEl.style.width = '794px'
      clonedEl.style.maxWidth = '794px'
      clonedEl.style.minWidth = '794px'
      clonedEl.style.boxShadow = 'none'
      clonedEl.style.borderRadius = '0'
    },
  })

  const imgData = canvas.toDataURL('image/png')
  const pageWidthMm = 210
  const pxToMm = pageWidthMm / canvas.width
  const totalHeightMm = canvas.height * pxToMm

  if (fitMode === 'a4-pages') {
    const a4HeightMm = 297
    const pdf = new jsPDF({ orientation: 'p', unit: 'mm', format: 'a4' })
    let heightLeft = totalHeightMm
    let position = 0
    pdf.addImage(imgData, 'PNG', 0, position, pageWidthMm, totalHeightMm)
    heightLeft -= a4HeightMm
    while (heightLeft > 2) {
      position -= a4HeightMm
      pdf.addPage()
      pdf.addImage(imgData, 'PNG', 0, position, pageWidthMm, totalHeightMm)
      heightLeft -= a4HeightMm
    }
    pdf.save(filename)
    return
  }

  const pdf = new jsPDF({
    orientation: 'p',
    unit: 'mm',
    format: [pageWidthMm, Math.max(297, totalHeightMm)],
  })
  pdf.addImage(imgData, 'PNG', 0, 0, pageWidthMm, totalHeightMm)
  pdf.save(filename)
}

export function printResumeElement(element, docTitle = 'Resume') {
  if (!element || typeof document === 'undefined') return false

  const clone = element.cloneNode(true)
  clone.style.width = '100%'
  clone.style.maxWidth = '794px'
  clone.style.margin = '0 auto'
  clone.style.boxShadow = 'none'
  clone.style.borderRadius = '0'

  const styleMarkup = Array.from(document.querySelectorAll('style, link[rel="stylesheet"]'))
    .map((el) => el.outerHTML)
    .join('\n')

  const iframe = document.createElement('iframe')
  iframe.setAttribute('aria-hidden', 'true')
  iframe.style.position = 'fixed'
  iframe.style.right = '0'
  iframe.style.bottom = '0'
  iframe.style.width = '0'
  iframe.style.height = '0'
  iframe.style.border = '0'
  document.body.appendChild(iframe)

  const doc = iframe.contentWindow?.document
  if (!doc) {
    iframe.remove()
    return false
  }

  doc.open()
  doc.write(`<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${String(docTitle).replace(/</g, '&lt;')}</title>
  ${styleMarkup}
  <style>
    @page { size: A4; margin: 10mm; }
    html, body {
      background: #ffffff !important;
      color: #1A1F2B !important;
      margin: 0 !important;
      padding: 0 !important;
      background-image: none !important;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
  </style>
</head>
<body>${clone.outerHTML}</body>
</html>`)
  doc.close()

  const triggerPrint = () => {
    try {
      iframe.contentWindow?.focus()
      iframe.contentWindow?.print()
    } finally {
      setTimeout(() => iframe.remove(), 1200)
    }
  }

  setTimeout(triggerPrint, 320)
  return true
}
