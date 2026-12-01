import React, { useEffect, useState } from 'react'
import Preloader from './components/Preloader.jsx'
import CustomCursor from './components/CustomCursor.jsx'
import ScrollProgress from './components/ScrollProgress.jsx'
import Navbar from './components/Navbar.jsx'
import Hero from './components/Hero.jsx'
import About from './components/About.jsx'
import Skills from './components/Skills.jsx'
import Projects from './components/Projects.jsx'
import Experience from './components/Experience.jsx'
import Services from './components/Services.jsx'
import Playground from './components/Playground.jsx'
import Resume from './components/Resume.jsx'
import Contact from './components/Contact.jsx'
import Footer from './components/Footer.jsx'
import ThemeEngine from './components/ThemeEngine.jsx'
import ResumeEngine from './components/ResumeEngine.jsx'
import ResumeEditor from './components/Resumeeditor.jsx'
import CommandPalette from './components/CommandPalette.jsx'
import GameArena from './components/GameArena.jsx'
import EditDataModal from './components/EditDataModal.jsx'
import HireMeModal from './components/HireMeModal.jsx'
import NotFoundPage from './components/NotFoundPage.jsx'
import SectionDots from './components/SectionDots.jsx'
import RajeshAIWidget from './components/RajeshAIWidget.jsx'
import GoogleHubModal from './components/GoogleHubModal.jsx'
import { loadPortfolioData, savePortfolioData } from './data/portfolioData.js'

const SECTION_IDS = ['top', 'about', 'skills', 'projects', 'experience', 'services', 'playground', 'contact']

export default function App() {
  const [theme, setTheme] = useState(() => {
    if (typeof window === 'undefined') return 'dark'
    try {
      const stored = window.localStorage.getItem('rp-theme')
      if (stored === 'light' || stored === 'dark') return stored
    } catch {}
    return 'dark'
  })

  const [portfolioData, setPortfolioData] = useState(loadPortfolioData)
  const [resumeOpen, setResumeOpen] = useState(false)
  const [resumeMode, setResumeMode] = useState('landing')
  const [gamesOpen, setGamesOpen] = useState(false)
  const [googleHubOpen, setGoogleHubOpen] = useState(false)
  const [editDataOpen, setEditDataOpen] = useState(false)
  const [hireOpen, setHireOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [activeSection, setActiveSection] = useState('top')
  const [is404, setIs404] = useState(() => {
    if (typeof window === 'undefined') return false
    const path = window.location.pathname
    return path !== '/' && path !== '/index.html'
  })

  useEffect(() => {
    const onOpenGames = () => setGamesOpen(true)
    const onOpenHub = () => setGoogleHubOpen(true)
    window.addEventListener('open-game-arena', onOpenGames)
    window.addEventListener('open-google-hub', onOpenHub)
    return () => {
      window.removeEventListener('open-game-arena', onOpenGames)
      window.removeEventListener('open-google-hub', onOpenHub)
    }
  }, [])

  useEffect(() => {
    const root = document.documentElement
    if (theme === 'dark') root.classList.add('dark')
    else root.classList.remove('dark')
    root.style.colorScheme = theme
    const metaTheme = document.querySelector('meta[name="theme-color"]')
    if (metaTheme) metaTheme.setAttribute('content', theme === 'dark' ? '#050814' : '#F8FAFC')
    try {
      window.localStorage.setItem('rp-theme', theme)
    } catch {}
  }, [theme])

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined' || is404) return
    const obs = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting)
        if (visible.length > 0) {
          visible.sort((a, b) => b.intersectionRatio - a.intersectionRatio)
          setActiveSection(visible[0].target.id)
        }
      },
      { rootMargin: '-25% 0px -55% 0px', threshold: [0.1, 0.35, 0.7] }
    )
    SECTION_IDS.forEach((id) => {
      const el = document.getElementById(id)
      if (el) obs.observe(el)
    })
    return () => obs.disconnect()
  }, [is404])

  useEffect(() => {
    document.body.style.overflow = resumeOpen ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [resumeOpen])

  const toggleTheme = () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))
  const openResume = () => {
    setResumeMode('landing')
    setResumeOpen(true)
  }
  const openResumeBlank = () => {
    setResumeMode('blank')
    setResumeOpen(true)
  }
  const closeResume = () => setResumeOpen(false)

  const handleSaveData = (nextData) => {
    setPortfolioData(nextData)
    savePortfolioData(nextData)
  }

  const handleUpdateSkillLevel = (skillId, newLevel) => {
    const next = {
      ...portfolioData,
      skills: portfolioData.skills.map((s) => (s.id === skillId ? { ...s, level: newLevel } : s)),
    }
    handleSaveData(next)
  }

  if (is404) {
    return (
      <NotFoundPage
        onGoHome={() => {
          if (typeof window !== 'undefined' && window.history?.pushState) {
            window.history.pushState({}, '', '/')
          }
          setIs404(false)
        }}
      />
    )
  }

  return (
    <div className="min-h-screen selection:bg-sky-500/30 overflow-x-hidden">
      <Preloader />
      <CustomCursor />
      <ScrollProgress />
      <SectionDots activeSection={activeSection} />

      <Navbar
        activeSection={activeSection}
        theme={theme}
        toggleTheme={toggleTheme}
        onOpenResume={openResume}
        onOpenGames={() => setGamesOpen(true)}
        onOpenEditData={() => setEditDataOpen(true)}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
      />

      <div className={`transition-[padding] duration-300 ${sidebarCollapsed ? 'lg:pl-[76px]' : 'lg:pl-[224px]'}`}>
        <main>
          <Hero profile={portfolioData.profile} onOpenResume={openResume} />
          <ResumeEditor />
          <About
            profile={portfolioData.profile}
            projectCount={portfolioData.projects.length}
            onOpenEditData={() => setEditDataOpen(true)}
          />
          <Skills skills={portfolioData.skills} onUpdateSkillLevel={handleUpdateSkillLevel} />
          <Projects projects={portfolioData.projects} onOpenEditData={() => setEditDataOpen(true)} />
          <Experience experience={portfolioData.experience} onOpenEditData={() => setEditDataOpen(true)} />
          <Services />
          <Playground onOpenGames={() => setGamesOpen(true)} onOpenGoogleHub={() => setGoogleHubOpen(true)} />
          <Resume onOpen={openResume} onOpenBlank={openResumeBlank} />
          <Contact
            profile={portfolioData.profile}
            onOpenEditData={() => setEditDataOpen(true)}
            onOpenHireModal={() => setHireOpen(true)}
          />
        </main>

        <Footer
          profile={portfolioData.profile}
          onPreview404={() => setIs404(true)}
          onOpenEditData={() => setEditDataOpen(true)}
        />
      </div>

      <ThemeEngine theme={theme} />
      <RajeshAIWidget
        data={portfolioData}
        onOpenResume={openResume}
        onOpenGames={() => setGamesOpen(true)}
      />
      <ResumeEngine open={resumeOpen} onClose={closeResume} initialMode={resumeMode} />
      <GameArena open={gamesOpen} onClose={() => setGamesOpen(false)} />
      <GoogleHubModal open={googleHubOpen} onClose={() => setGoogleHubOpen(false)} />
      <HireMeModal open={hireOpen} onClose={() => setHireOpen(false)} profile={portfolioData.profile} />
      <EditDataModal
        open={editDataOpen}
        onClose={() => setEditDataOpen(false)}
        data={portfolioData}
        onSave={handleSaveData}
      />
      <CommandPalette
        theme={theme}
        toggleTheme={toggleTheme}
        onOpenResume={openResume}
        onOpenGames={() => setGamesOpen(true)}
        onOpenEditData={() => setEditDataOpen(true)}
        email={portfolioData.profile.email}
      />
    </div>
  )
}
