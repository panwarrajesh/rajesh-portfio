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
import BackgroundEngine from './components/BackgroundEngine.jsx'
import { loadPortfolioData, savePortfolioData } from './data/portfolioData.js'
import { PORTFOLIO_COMMAND_EVENT, dispatchPortfolioCommand } from './utils/aiPortfolioController.js'
import { Pencil, SlidersHorizontal, Check } from 'lucide-react'

const SECTION_IDS = ['top', 'about', 'skills', 'projects', 'experience', 'services', 'playground', 'contact']

export default function App() {
  const [theme, setTheme] = useState(() => {
    if (typeof window === 'undefined') return 'dark'
    try {
      const stored = window.localStorage.getItem('rp-theme')
      if (stored === 'light' || stored === 'dark') return stored
    } catch { }
    return 'dark'
  })

  const [portfolioData, setPortfolioData] = useState(loadPortfolioData)
  const [resumeOpen, setResumeOpen] = useState(false)
  const [resumeMode, setResumeMode] = useState('landing')
  const [gamesOpen, setGamesOpen] = useState(false)
  const [launchGameId, setLaunchGameId] = useState(null)
  const [googleHubOpen, setGoogleHubOpen] = useState(false)
  const [editDataOpen, setEditDataOpen] = useState(false)
  const [editInitialTab, setEditInitialTab] = useState('profile')
  const [editMode, setEditMode] = useState(false)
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
    const onAiCommand = (e) => {
      const cmd = e.detail
      if (!cmd?.type) return
      if (cmd.type === 'set-theme' && (cmd.theme === 'light' || cmd.theme === 'dark')) {
        setTheme(cmd.theme)
      } else if (cmd.type === 'patch-ui' && cmd.partial) {
        setPortfolioData((prev) => {
          const next = { ...prev, ui: { ...(prev.ui || {}), ...cmd.partial } }
          savePortfolioData(next)
          return next
        })
      } else if (cmd.type === 'apply-preset' && cmd.preset) {
        if (cmd.preset.mode) setTheme(cmd.preset.mode)
        setPortfolioData((prev) => {
          const next = {
            ...prev,
            ui: {
              ...(prev.ui || {}),
              preset: cmd.preset.name,
              accentRgb: cmd.preset.accentRgb,
              accent2Rgb: cmd.preset.accent2Rgb,
              bgDark: cmd.preset.bgDark,
              bgLight: cmd.preset.bgLight,
              bgAnimation: cmd.preset.bgAnimation || prev.ui?.bgAnimation,
              cardStyle: cmd.preset.cardStyle || prev.ui?.cardStyle,
              ...(cmd.extra || {}),
            },
          }
          savePortfolioData(next)
          return next
        })
      } else if (cmd.type === 'set-edit-mode') {
        setEditMode(Boolean(cmd.value))
      } else if (cmd.type === 'open-studio') {
        setEditInitialTab(cmd.tab || 'profile')
        setEditDataOpen(true)
      } else if (cmd.type === 'open-google-hub') {
        setGoogleHubOpen(true)
      } else if (cmd.type === 'open-games') {
        setLaunchGameId(null)
        setGamesOpen(true)
      } else if (cmd.type === 'open-resume') {
        setResumeMode('landing')
        setResumeOpen(true)
      } else if (cmd.type === 'open-hire') {
        setHireOpen(true)
      } else if (cmd.type === 'open-tekken-3' || (cmd.type === 'open-arcade-game' && cmd.gameId)) {
        const targetGame = cmd.type === 'open-tekken-3' ? 'tekken-3' : cmd.gameId
        setLaunchGameId(targetGame)
        setGamesOpen(true)
        setTimeout(() => window.dispatchEvent(new CustomEvent('launch-arcade-game', { detail: targetGame })), 60)
      } else if (cmd.type === 'scroll-to' && cmd.sectionId) {
        document.getElementById(cmd.sectionId)?.scrollIntoView({ behavior: 'smooth' })
      } else if (cmd.type === 'patch-profile' && cmd.partial) {
        setPortfolioData((prev) => {
          const next = { ...prev, profile: { ...(prev.profile || {}), ...cmd.partial } }
          savePortfolioData(next)
          return next
        })
      }
    }
    window.addEventListener('open-game-arena', onOpenGames)
    window.addEventListener('open-google-hub', onOpenHub)
    window.addEventListener(PORTFOLIO_COMMAND_EVENT, onAiCommand)
    return () => {
      window.removeEventListener('open-game-arena', onOpenGames)
      window.removeEventListener('open-google-hub', onOpenHub)
      window.removeEventListener(PORTFOLIO_COMMAND_EVENT, onAiCommand)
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
    } catch { }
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
  const openResumeUpload = () => {
    setResumeMode('upload')
    setResumeOpen(true)
  }
  const closeResume = () => setResumeOpen(false)

  const handleSaveData = (nextData) => {
    setPortfolioData(nextData)
    savePortfolioData(nextData)
  }

  const openEditStudio = (tab = 'profile') => {
    setEditInitialTab(tab)
    setEditDataOpen(true)
  }

  const patchSectionField = (sectionKey, key, val) => {
    handleSaveData({
      ...portfolioData,
      [sectionKey]: { ...(portfolioData[sectionKey] || {}), [key]: val },
    })
  }

  const patchArrayField = (arrayKey, idx, key, val) => {
    const next = [...(portfolioData[arrayKey] || [])]
    if (!next[idx]) return
    next[idx] = { ...next[idx], [key]: val }
    handleSaveData({ ...portfolioData, [arrayKey]: next })
  }

  const handleUpdateSkillLevel = (skillId, newLevel) => {
    const next = {
      ...portfolioData,
      skills: portfolioData.skills.map((s) => (s.id === skillId ? { ...s, level: newLevel } : s)),
    }
    handleSaveData(next)
  }

  const handleAddSkill = (skill) => {
    handleSaveData({
      ...portfolioData,
      skills: [...portfolioData.skills, skill],
    })
  }

  const handleDeleteSkill = (skillId) => {
    handleSaveData({
      ...portfolioData,
      skills: portfolioData.skills.filter((s) => s.id !== skillId),
    })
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
    <div className="relative min-h-screen selection:bg-sky-500/30 overflow-x-hidden">
      <BackgroundEngine theme={theme} ui={portfolioData.ui} />
      <Preloader />
      <CustomCursor />
      <ScrollProgress />
      <SectionDots activeSection={activeSection} />

      <Navbar
        activeSection={activeSection}
        theme={theme}
        toggleTheme={toggleTheme}
        profile={portfolioData.profile}
        sections={portfolioData.sections}
        ui={portfolioData.ui}
        sidebarLayout={portfolioData.ui?.sidebarLayout || 'left-glass'}
        editMode={editMode}
        onToggleEditMode={() => setEditMode((m) => !m)}
        onOpenResume={openResume}
        onOpenGames={() => {
          setLaunchGameId(null)
          setGamesOpen(true)
        }}
        onOpenGame={(gameId) => {
          setLaunchGameId(gameId)
          setGamesOpen(true)
          setTimeout(() => window.dispatchEvent(new CustomEvent('launch-arcade-game', { detail: gameId })), 60)
        }}
        onOpenEditData={() => openEditStudio('profile')}
        onOpenUiModal={() => dispatchPortfolioCommand({ type: 'open-ui-modal' })}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
      />

      {editMode && (
        <div className="fixed top-3 left-1/2 -translate-x-1/2 z-[120] flex flex-wrap items-center gap-2 px-3.5 py-2 rounded-2xl border border-sky-400/50 bg-white/95 dark:bg-[#0B1024]/95 backdrop-blur-xl shadow-2xl">
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold text-sky-500 dark:text-sky-300">
            <Pencil size={12} />
            <span>Live Edit ON — kisi bhi text ko click karke edit karein</span>
          </span>
          <button
            type="button"
            onClick={() => openEditStudio('profile')}
            className="inline-flex items-center gap-1 px-2.5 h-7 rounded-lg border border-paper-200 dark:border-white/15 font-mono text-[10.5px] text-ink-700 dark:text-paper-50 hover:border-sky-400"
          >
            <SlidersHorizontal size={11} /> Full Studio
          </button>
          <button
            type="button"
            onClick={() => setEditMode(false)}
            className="inline-flex items-center gap-1 px-2.5 h-7 rounded-lg pro-gradient-bg text-white font-mono text-[10.5px] font-semibold"
          >
            <Check size={11} /> Done
          </button>
        </div>
      )}

      <div
        className={`relative z-10 transition-[padding] duration-300 ${
          portfolioData.ui?.sidebarLayout === 'top-bar'
            ? ''
            : portfolioData.ui?.sidebarLayout === 'compact-rail' || sidebarCollapsed
              ? 'lg:pl-[76px]'
              : 'lg:pl-[228px]'
        }`}
      >
        <main>
          <Hero
            profile={portfolioData.profile}
            hero={portfolioData.hero}
            portfolioData={portfolioData}
            theme={theme}
            editMode={editMode}
            onPatchProfile={(key, val) => patchSectionField('profile', key, val)}
            onPatchHero={(key, val) => patchSectionField('hero', key, val)}
            onOpenEditStudio={() => openEditStudio('profile')}
            onOpenResume={openResume}
          />
          <ResumeEditor />
          {portfolioData.sections?.about !== false && (
            <About
              profile={portfolioData.profile}
              about={portfolioData.about}
              projectCount={portfolioData.projects.length}
              editMode={editMode}
              onPatchProfile={(key, val) => patchSectionField('profile', key, val)}
              onPatchAbout={(key, val) => patchSectionField('about', key, val)}
              onOpenEditData={() => openEditStudio('about')}
            />
          )}
          {portfolioData.sections?.skills !== false && (
            <Skills
              skills={portfolioData.skills}
              editMode={editMode}
              onUpdateSkillLevel={handleUpdateSkillLevel}
              onPatchSkill={(idx, key, val) => patchArrayField('skills', idx, key, val)}
              onAddSkill={handleAddSkill}
              onDeleteSkill={handleDeleteSkill}
              onOpenEditData={() => openEditStudio('skills')}
            />
          )}
          {portfolioData.sections?.projects !== false && (
            <Projects
              projects={portfolioData.projects}
              editMode={editMode}
              onPatchProject={(idx, key, val) => patchArrayField('projects', idx, key, val)}
              onOpenEditData={() => openEditStudio('projects')}
            />
          )}
          {portfolioData.sections?.experience !== false && (
            <Experience
              experience={portfolioData.experience}
              editMode={editMode}
              onPatchExperience={(idx, key, val) => patchArrayField('experience', idx, key, val)}
              onOpenEditData={() => openEditStudio('experience')}
            />
          )}
          {portfolioData.sections?.services !== false && (
            <Services
              services={portfolioData.services}
              editMode={editMode}
              onPatchService={(idx, key, val) => patchArrayField('services', idx, key, val)}
              onOpenEditData={() => openEditStudio('services')}
            />
          )}
          {portfolioData.sections?.playground !== false && (
            <Playground
              profile={portfolioData.profile}
              skills={portfolioData.skills}
              onOpenGames={() => setGamesOpen(true)}
              onOpenGoogleHub={() => setGoogleHubOpen(true)}
            />
          )}
          {portfolioData.sections?.resume !== false && (
            <Resume
              onOpen={openResume}
              onOpenBlank={openResumeBlank}
              onOpenUpload={openResumeUpload}
              resumeOpen={resumeOpen}
            />
          )}
          {portfolioData.sections?.contact !== false && (
            <Contact
              profile={portfolioData.profile}
              contactSection={portfolioData.contactSection}
              editMode={editMode}
              onPatchContact={(key, val) => patchSectionField('contactSection', key, val)}
              onOpenEditData={() => openEditStudio('contact')}
              onOpenHireModal={() => setHireOpen(true)}
            />
          )}
        </main>

        <Footer
          profile={portfolioData.profile}
          footer={portfolioData.footer}
          editMode={editMode}
          onPatchFooter={(key, val) => patchSectionField('footer', key, val)}
          onPatchProfile={(key, val) => patchSectionField('profile', key, val)}
          onPreview404={() => setIs404(true)}
          onOpenEditData={() => openEditStudio('contact')}
        />
      </div>

      <ThemeEngine
        theme={theme}
        onSetTheme={(nextMode) => setTheme(nextMode)}
        ui={portfolioData.ui}
        onUpdateUi={(nextUi) => handleSaveData({ ...portfolioData, ui: nextUi })}
        editMode={editMode}
        onToggleEditMode={() => setEditMode((m) => !m)}
        onOpenStudio={() => openEditStudio('ui')}
      />
      <RajeshAIWidget
        data={portfolioData}
        theme={theme}
        onOpenResume={openResume}
        onOpenGames={() => setGamesOpen(true)}
      />
      <ResumeEngine open={resumeOpen} onClose={closeResume} initialMode={resumeMode} />
      <GameArena
        open={gamesOpen}
        onClose={() => {
          setGamesOpen(false)
          setLaunchGameId(null)
        }}
        initialGameId={launchGameId}
        onConsumeInitialGame={() => setLaunchGameId(null)}
      />
      <GoogleHubModal open={googleHubOpen} onClose={() => setGoogleHubOpen(false)} />
      <HireMeModal open={hireOpen} onClose={() => setHireOpen(false)} profile={portfolioData.profile} />
      <EditDataModal
        open={editDataOpen}
        onClose={() => setEditDataOpen(false)}
        data={portfolioData}
        onSave={handleSaveData}
        initialTab={editInitialTab}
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
