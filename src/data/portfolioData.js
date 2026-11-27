/**
 * Central editable portfolio data store.
 * Persists user edits in localStorage so experience dates, company names,
 * skill proficiency levels, and project URLs/screenshots can be updated live.
 */

import { HIRE_CONFIG } from '../config/hireConfig.js'

export const PORTFOLIO_STORAGE_KEY = 'rajesh-portfolio-config-v1'

export const DEFAULT_PORTFOLIO_DATA = {
  profile: {
    name: HIRE_CONFIG.contact.name,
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
    contactEndpoint: '', // Optional Formspree / backend URL (kept blank until configured)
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
}

export function loadPortfolioData() {
  if (typeof window === 'undefined') return DEFAULT_PORTFOLIO_DATA
  try {
    const raw = window.localStorage.getItem(PORTFOLIO_STORAGE_KEY)
    if (!raw) return DEFAULT_PORTFOLIO_DATA
    const parsed = JSON.parse(raw)
    return {
      profile: { ...DEFAULT_PORTFOLIO_DATA.profile, ...(parsed.profile || {}) },
      skills: Array.isArray(parsed.skills) ? parsed.skills : DEFAULT_PORTFOLIO_DATA.skills,
      experience: Array.isArray(parsed.experience) ? parsed.experience : DEFAULT_PORTFOLIO_DATA.experience,
      projects: Array.isArray(parsed.projects) ? parsed.projects : DEFAULT_PORTFOLIO_DATA.projects,
    }
  } catch {
    return DEFAULT_PORTFOLIO_DATA
  }
}

export function savePortfolioData(data) {
  try {
    window.localStorage.setItem(PORTFOLIO_STORAGE_KEY, JSON.stringify(data))
  } catch {}
}

export function trackSpotlight(e) {
  const r = e.currentTarget.getBoundingClientRect()
  e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`)
  e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`)
}
