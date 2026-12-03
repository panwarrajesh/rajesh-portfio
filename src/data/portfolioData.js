/**
 * Central editable portfolio data store.
 * Persists user edits in localStorage so experience dates, company names,
 * skill proficiency levels, and project URLs/screenshots can be updated live.
 */

import { HIRE_CONFIG } from '../config/hireConfig.js'

export const PORTFOLIO_STORAGE_KEY = 'rajesh-portfolio-config-v1'

export const UI_PRESETS = [
  {
    name: 'Cobalt Aurora',
    tag: 'Signature Dark',
    mode: 'dark',
    accentRgb: '56 189 248',
    accent2Rgb: '139 92 246',
    bgDark: '5 8 20',
    bgLight: '244 248 255',
    bgAnimation: 'aurora',
    cardStyle: 'glass',
    swatch: 'from-sky-400 via-blue-500 to-violet-500',
  },
  {
    name: 'Emerald Matrix',
    tag: 'Hacker Cyber',
    mode: 'dark',
    accentRgb: '16 185 129',
    accent2Rgb: '6 182 212',
    bgDark: '4 16 14',
    bgLight: '240 253 249',
    bgAnimation: 'matrix',
    cardStyle: 'frosted',
    swatch: 'from-emerald-400 via-teal-400 to-cyan-400',
  },
  {
    name: 'Royal Gold',
    tag: 'Luxury Velvet',
    mode: 'dark',
    accentRgb: '245 158 11',
    accent2Rgb: '236 72 153',
    bgDark: '14 10 9',
    bgLight: '255 250 240',
    bgAnimation: 'orbs',
    cardStyle: 'glass',
    swatch: 'from-amber-400 via-orange-400 to-pink-500',
  },
  {
    name: 'Ultraviolet Warp',
    tag: 'Cosmic Neon',
    mode: 'dark',
    accentRgb: '217 70 239',
    accent2Rgb: '99 102 241',
    bgDark: '11 6 24',
    bgLight: '248 245 255',
    bgAnimation: 'starfield',
    cardStyle: 'frosted',
    swatch: 'from-fuchsia-400 via-purple-500 to-indigo-500',
  },
  {
    name: 'Crimson Ember',
    tag: 'High Energy',
    mode: 'dark',
    accentRgb: '244 63 94',
    accent2Rgb: '249 115 22',
    bgDark: '13 8 12',
    bgLight: '255 245 245',
    bgAnimation: 'particles',
    cardStyle: 'glass',
    swatch: 'from-rose-500 via-red-500 to-orange-500',
  },
  {
    name: 'Oceanic Glass',
    tag: 'Deep Aqua',
    mode: 'dark',
    accentRgb: '20 184 166',
    accent2Rgb: '59 130 246',
    bgDark: '5 14 24',
    bgLight: '240 249 255',
    bgAnimation: 'aurora',
    cardStyle: 'frosted',
    swatch: 'from-teal-400 via-cyan-500 to-blue-500',
  },
  {
    name: 'Azure Daylight',
    tag: 'Crisp Light Pro',
    mode: 'light',
    accentRgb: '37 99 235',
    accent2Rgb: '124 58 237',
    bgDark: '8 13 26',
    bgLight: '241 245 253',
    bgAnimation: 'mesh',
    cardStyle: 'glass',
    swatch: 'from-blue-600 via-indigo-500 to-violet-600',
  },
  {
    name: 'Mint Studio',
    tag: 'Fresh Light Pro',
    mode: 'light',
    accentRgb: '5 150 105',
    accent2Rgb: '2 132 199',
    bgDark: '4 16 14',
    bgLight: '240 250 246',
    bgAnimation: 'aurora',
    cardStyle: 'glass',
    swatch: 'from-emerald-600 via-teal-500 to-sky-600',
  },
  {
    name: 'Champagne Editorial',
    tag: 'Warm Light Pro',
    mode: 'light',
    accentRgb: '225 29 72',
    accent2Rgb: '217 119 6',
    bgDark: '16 10 12',
    bgLight: '253 248 242',
    bgAnimation: 'orbs',
    cardStyle: 'solid',
    swatch: 'from-rose-600 via-amber-500 to-orange-500',
  },
  {
    name: 'Arctic Minimal',
    tag: 'Studio Slate',
    mode: 'light',
    accentRgb: '14 165 233',
    accent2Rgb: '71 85 105',
    bgDark: '9 13 22',
    bgLight: '245 247 251',
    bgAnimation: 'particles',
    cardStyle: 'solid',
    swatch: 'from-sky-500 via-slate-500 to-slate-700',
  },
]

export const BG_ANIMATIONS = [
  { id: 'aurora', label: 'Aurora Nebula', hint: 'Flowing northern lights + stars' },
  { id: 'particles', label: 'Neural Network', hint: 'Interactive glowing web nodes' },
  { id: 'starfield', label: 'Cosmic Warp', hint: '3D space star trails' },
  { id: 'matrix', label: 'Code Rain', hint: 'Developer cyber rain' },
  { id: 'orbs', label: 'Hologram Orbs', hint: 'Soft glowing bokeh spheres' },
  { id: 'mesh', label: 'Clean Pro Mesh', hint: 'Minimal studio lighting' },
]

export const FONT_PRESETS = [
  { name: 'Code (default)', display: '"Space Grotesk"', body: '"Inter"' },
  { name: 'Startup', display: '"Sora"', body: '"Manrope"' },
  { name: 'Friendly', display: '"Poppins"', body: '"Roboto"' },
  { name: 'Editorial', display: '"Playfair Display"', body: '"Lora"' },
]

export const DEFAULT_PORTFOLIO_DATA = {
  profile: {
    name: HIRE_CONFIG.contact.name,
    brandPrefix: 'Rajesh',
    brandSuffix: '.dev',
    roleLine: HIRE_CONFIG.contact.role,
    headline: 'Turning Ideas Into Powerful Digital Experiences.',
    supporting:
      'I build modern, scalable and user-friendly web applications with clean architecture and creative problem-solving.',
    education: 'BCA, Glocal University, 2024',
    experienceYears: '~2 Years (Editable)',
    location: HIRE_CONFIG.contact.location,
    phone: HIRE_CONFIG.contact.phoneDisplay,
    email: HIRE_CONFIG.contact.email,
    availabilityStatus: HIRE_CONFIG.availability.status,
    isAvailable: HIRE_CONFIG.availability.isAvailable,
    githubUrl: HIRE_CONFIG.contact.githubUrl,
    linkedinUrl: HIRE_CONFIG.contact.linkedinUrl,
    contactEndpoint: '',
    avatarUrl: '/images/rajesh-face-ref.png',
  },
  hero: {
    headlinePrefix: 'Turning Ideas Into',
    headlineAccent: 'Powerful Digital Experiences.',
    typingPhrases: [
      'Building scalable React.js & Angular frontends.',
      'Architecting Node.js, Express & RESTful APIs.',
      'Engineering HRMS, CRM & SFA business systems.',
      'Designing responsive, accessible web experiences.',
    ],
    hireCtaLabel: 'HIRE RAJESH',
    projectsCtaLabel: 'View My Projects',
    resumeCtaLabel: 'Download Resume',
    contactCtaLabel: 'Contact Me',
    aiCtaLabel: 'Ask Rajesh AI',
    showAvatarInHero: true,
    highlights: [
      { id: 'h1', label: 'Experience', value: '2+ Years Full Stack' },
      { id: 'h2', label: 'Core Stack', value: 'React · Node · MySQL' },
      { id: 'h3', label: 'Systems', value: 'HRMS · CRM · AI Apps' },
    ],
  },
  about: {
    sectionTitle: 'About Me',
    sectionSubtitle: 'Developer journey, technical interests, and clean problem-solving mindset.',
    introHeading:
      'Hi, I am Rajesh Panwar — a Full Stack Developer building clean, scalable web applications from UI components to relational databases.',
    storyParagraph1:
      'After completing my BCA (Glocal University, 2024), I focused on combining modern frontend frameworks like React.js and Angular with Node.js, Express.js, MySQL, and Prisma ORM.',
    storyParagraph2:
      'Across roughly two years of practical development work, I have contributed to HRMS, CRM, and SFA workflows alongside creative full-stack builds like Rajesh Video Studio, Rajesh AI, and LocalMart.',
    mindsetTitle: 'Problem-Solving Mindset & Technical Interests',
    mindsetBody:
      'I enjoy breaking complex business logic into modular components, clean REST endpoints, and intuitive interfaces — keeping code readable, responsive, and easy for teams to extend.',
    coreStackSummary: 'React · Node · JS · Angular',
    domainFocusSummary: 'HRMS / CRM / SFA & Full Stack',
  },
  skills: [
    // Frontend
    { id: 'html5', name: 'HTML5', category: 'Frontend', level: 90 },
    { id: 'css3', name: 'CSS3', category: 'Frontend', level: 88 },
    { id: 'javascript', name: 'JavaScript', category: 'Frontend', level: 88 },
    { id: 'react', name: 'React.js', category: 'Frontend', level: 90 },
    { id: 'angular', name: 'Angular', category: 'Frontend', level: 85 },
    { id: 'tailwind', name: 'Tailwind CSS', category: 'Frontend', level: 92 },
    // Backend
    { id: 'node', name: 'Node.js', category: 'Backend', level: 84 },
    { id: 'express', name: 'Express.js', category: 'Backend', level: 84 },
    { id: 'rest', name: 'REST APIs', category: 'Backend', level: 88 },
    // Database
    { id: 'mysql', name: 'MySQL', category: 'Database', level: 82 },
    { id: 'prisma', name: 'Prisma ORM', category: 'Database', level: 80 },
    // Tools
    { id: 'git', name: 'Git', category: 'Tools', level: 88 },
    { id: 'github', name: 'GitHub', category: 'Tools', level: 88 },
    { id: 'vscode', name: 'VS Code', category: 'Tools', level: 94 },
    { id: 'postman', name: 'Postman', category: 'Tools', level: 86 },
  ],
  experience: [
    {
      id: 'exp-1',
      title: 'Full Stack / Frontend Developer',
      company: 'Organization (Editable — Verify)',
      period: 'Approx. 2 Years Total Experience (Editable)',
      technologies: ['React.js', 'Angular', 'Node.js', 'Express.js', 'MySQL', 'Prisma ORM'],
      responsibilities: [
        'Developed responsive, user-friendly interfaces using React.js, Angular, and Tailwind CSS.',
        'Built and integrated RESTful APIs with Node.js, Express.js, and relational database schemas.',
        'Worked across enterprise workflows including HRMS, CRM, and Sales Force Automation (SFA) modules.',
      ],
      projectsDeveloped: ['HRMS', 'CRM / SFA Modules', 'Admin Dashboards'],
    },
    {
      id: 'edu-1',
      title: 'Bachelor of Computer Applications (BCA)',
      company: 'Glocal University',
      period: 'Graduated 2024',
      technologies: ['JavaScript', 'Web Development', 'DBMS', 'MySQL'],
      responsibilities: [
        'Completed undergraduate studies in Computer Applications with practical focus on web software.',
        'Built full-stack academic and personal projects covering media tools, AI experiments, and marketplaces.',
      ],
      projectsDeveloped: ['Rajesh Video Studio', 'Rajesh AI', 'LocalMart'],
    },
  ],
  projects: [
    {
      id: 'video-studio',
      title: 'Rajesh Video Studio',
      category: 'Media & Frontend',
      description:
        'A browser-based video and photo editing application focused on interactive media controls, timeline previews, and responsive UI workflows.',
      technologies: ['React.js', 'JavaScript', 'Canvas / Media APIs', 'Tailwind CSS'],
      liveUrl: '',
      repoUrl: '',
      screenshotUrl: '',
      highlights: [
        'Interactive video & photo editing canvas controls',
        'Clean modular UI for trimming, adjustments, and export workflows',
      ],
    },
    {
      id: 'rajesh-ai',
      title: 'Rajesh AI',
      category: 'AI & Full Stack',
      description:
        'Personal AI development project exploring prompt workflows, clean conversational UI, and modern API-driven assistant architecture.',
      technologies: ['React.js', 'Node.js', 'REST APIs', 'Tailwind CSS'],
      liveUrl: '',
      repoUrl: '',
      screenshotUrl: '',
      highlights: [
        'Responsive conversational interface with clean state handling',
        'Modular API integration layer for AI responses',
      ],
    },
    {
      id: 'hrms',
      title: 'HRMS',
      category: 'Enterprise Systems',
      description:
        'Human Resource Management System designed for employee records, attendance tracking, leave workflows, and role-based operations.',
      technologies: ['React.js', 'Angular', 'Node.js', 'MySQL', 'Prisma ORM'],
      liveUrl: '',
      repoUrl: '',
      screenshotUrl: '',
      highlights: [
        'Employee directory, department management, and attendance logs',
        'Structured REST APIs backed by relational MySQL tables',
      ],
    },
    {
      id: 'crm-sfa',
      title: 'CRM / SFA',
      category: 'Enterprise Systems',
      description:
        'Customer Relationship Management and Sales Force Automation applications for lead pipelines, field follow-ups, and activity tracking.',
      technologies: ['React.js', 'Angular', 'Node.js', 'Express.js', 'MySQL'],
      liveUrl: '',
      repoUrl: '',
      screenshotUrl: '',
      highlights: [
        'Lead tracking, pipeline stages, and sales team activity logs',
        'Role-based views tailored for business and field sales teams',
      ],
    },
    {
      id: 'localmart',
      title: 'LocalMart',
      category: 'Full Stack',
      description:
        'Local marketplace web application connecting neighborhood buyers and sellers with product discovery, cart flows, and clean checkout UI.',
      technologies: ['React.js', 'Node.js', 'Express.js', 'MySQL', 'Tailwind CSS'],
      liveUrl: '',
      repoUrl: '',
      screenshotUrl: '',
      highlights: [
        'Category browsing, product search, and vendor listing architecture',
        'Mobile-first responsive shopping experience',
      ],
    },
  ],
  services: [
    {
      id: 'srv-frontend',
      icon: 'Layout',
      title: 'Frontend Development',
      desc: 'Interactive, accessible user interfaces built with React.js, Angular, modern JavaScript, and Tailwind CSS.',
    },
    {
      id: 'srv-backend',
      icon: 'Server',
      title: 'Backend Development',
      desc: 'Clean, maintainable server-side architectures and business logic powered by Node.js and Express.js.',
    },
    {
      id: 'srv-fullstack',
      icon: 'Layers',
      title: 'Full Stack Development',
      desc: 'End-to-end web products connecting intuitive frontends with reliable APIs and relational databases.',
    },
    {
      id: 'srv-api',
      icon: 'Plug',
      title: 'API Integration',
      desc: 'Structured REST API design, authentication flows, error handling, and seamless third-party integrations.',
    },
    {
      id: 'srv-responsive',
      icon: 'Smartphone',
      title: 'Responsive Website Development',
      desc: 'Mobile-first layouts tuned for sharp rendering across smartphones, tablets, laptops, and wide monitors.',
    },
    {
      id: 'srv-webapp',
      icon: 'AppWindow',
      title: 'Web Application Development',
      desc: 'Custom dashboards, HRMS, CRM, SFA tools, and data-rich single-page applications built for daily scale.',
    },
    {
      id: 'srv-db',
      icon: 'Database',
      title: 'Database Integration',
      desc: 'Clean relational schema modeling, migrations, and type-safe queries with MySQL and Prisma ORM.',
    },
  ],
  contactSection: {
    sectionTitle: 'Hire Me & Work With Me',
    sectionSubtitle: "Companies, recruiters, founders & clients — let's collaborate on impactful software.",
    bannerTitle: 'Have a Project in Mind?',
    bannerAccent: "Let's Build Something Amazing Together.",
    bannerDesc:
      "I'm open to exciting job opportunities, freelance projects, collaborations and innovative product ideas. Share your timeline or reach me directly on WhatsApp.",
  },
  footer: {
    roleBadge: 'Full Stack Developer',
    techBadge: 'Built with React, Vite & Tailwind',
  },
  sections: {
    about: true,
    skills: true,
    projects: true,
    experience: true,
    services: true,
    playground: true,
    resume: true,
    contact: true,
  },
  ui: {
    preset: 'Cobalt Cyber',
    accentRgb: '56 189 248',
    accent2Rgb: '139 92 246',
    font: 'Code (default)',
    bgDark: '5 8 20',
    bgLight: '248 250 252',
    bgAnimation: 'aurora', // 'aurora' | 'particles' | 'starfield' | 'matrix' | 'orbs' | 'mesh'
    bgSpeed: 1, // 0 = paused, 0.5 = slow, 1 = normal, 1.8 = dynamic
    bgIntensity: 78, // 20..100
    bgGrid: true,
    bgImageUrl: '',
    bgImageOpacity: 35, // 10..90
    sidebarLayout: 'left-glass', // 'left-glass' | 'top-bar' | 'compact-rail'
    aiTheme: 'aurora-glass', // 'aurora-glass' | 'neon-cyber' | 'minimal-clean' | 'royal-obsidian'
    aiPosition: 'bottom-right', // 'bottom-right' | 'bottom-left'
    aiFloatingLabel: 'Ask Rajesh AI',
    cardRadius: 18,
    cardStyle: 'glass', // 'glass' | 'frosted' | 'solid'
    spotlight: true,
    particles: true,
    compactSpacing: false,
  },
}

export function mergePortfolioData(parsed = {}) {
  const safe = parsed && typeof parsed === 'object' ? parsed : {}
  return {
    profile: { ...DEFAULT_PORTFOLIO_DATA.profile, ...(safe.profile || {}) },
    hero: {
      ...DEFAULT_PORTFOLIO_DATA.hero,
      ...(safe.hero || {}),
      typingPhrases:
        Array.isArray(safe.hero?.typingPhrases) && safe.hero.typingPhrases.length > 0
          ? safe.hero.typingPhrases
          : DEFAULT_PORTFOLIO_DATA.hero.typingPhrases,
      highlights:
        Array.isArray(safe.hero?.highlights) && safe.hero.highlights.length > 0
          ? safe.hero.highlights
          : DEFAULT_PORTFOLIO_DATA.hero.highlights,
    },
    about: { ...DEFAULT_PORTFOLIO_DATA.about, ...(safe.about || {}) },
    skills: Array.isArray(safe.skills) ? safe.skills : DEFAULT_PORTFOLIO_DATA.skills,
    experience: Array.isArray(safe.experience) ? safe.experience : DEFAULT_PORTFOLIO_DATA.experience,
    projects: Array.isArray(safe.projects) ? safe.projects : DEFAULT_PORTFOLIO_DATA.projects,
    services: Array.isArray(safe.services) ? safe.services : DEFAULT_PORTFOLIO_DATA.services,
    contactSection: { ...DEFAULT_PORTFOLIO_DATA.contactSection, ...(safe.contactSection || {}) },
    footer: { ...DEFAULT_PORTFOLIO_DATA.footer, ...(safe.footer || {}) },
    sections: { ...DEFAULT_PORTFOLIO_DATA.sections, ...(safe.sections || {}) },
    ui: { ...DEFAULT_PORTFOLIO_DATA.ui, ...(safe.ui || {}) },
  }
}

export function loadPortfolioData() {
  if (typeof window === 'undefined') return DEFAULT_PORTFOLIO_DATA
  try {
    const raw = window.localStorage.getItem(PORTFOLIO_STORAGE_KEY)
    if (!raw) return DEFAULT_PORTFOLIO_DATA
    return mergePortfolioData(JSON.parse(raw))
  } catch {
    return DEFAULT_PORTFOLIO_DATA
  }
}

export function savePortfolioData(data) {
  try {
    window.localStorage.setItem(PORTFOLIO_STORAGE_KEY, JSON.stringify(data))
  } catch {}
}

export function resizeImageFileToDataUrl(file, maxDim = 800, quality = 0.84) {
  return new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error('No file selected'))
      return
    }
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Failed to read image file'))
    reader.onload = () => {
      const img = new Image()
      img.onerror = () => reject(new Error('Invalid image file'))
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1))
        const w = Math.max(64, Math.round(img.width * scale))
        const h = Math.max(64, Math.round(img.height * scale))
        const canvas = document.createElement('canvas')
        canvas.width = w
        canvas.height = h
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          reject(new Error('Canvas unavailable'))
          return
        }
        ctx.drawImage(img, 0, 0, w, h)
        resolve(canvas.toDataURL('image/jpeg', quality))
      }
      img.src = String(reader.result || '')
    }
    reader.readAsDataURL(file)
  })
}

export function trackSpotlight(e) {
  if (typeof document !== 'undefined' && document.documentElement.dataset.spotlight === 'off') return
  const r = e.currentTarget.getBoundingClientRect()
  e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`)
  e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`)
}
