import { BG_ANIMATIONS, UI_PRESETS } from '../data/portfolioData.js'

export const PORTFOLIO_COMMAND_EVENT = 'rajesh-portfolio-command'

export function dispatchPortfolioCommand(detail) {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new CustomEvent(PORTFOLIO_COMMAND_EVENT, { detail }))
}

export function buildPortfolioTourReply(data = {}) {
  const name = data.profile?.name || 'Rajesh Panwar'
  const projCount = Array.isArray(data.projects) ? data.projects.length : 5
  const skillCount = Array.isArray(data.skills) ? data.skills.length : 15
  return (
    `पंवार जी, आपकी पूरी ${name} Portfolio में यह सब सेट है:\n` +
    `• Sidebar / Topbar: सभी सेक्शन लिंक, HIRE, Games, Resume PDF, Inline Edit और Studio।\n` +
    `• 00 Hero: 3D Hologram Voice AI Orb, Mute, हिंदी/EN भाषा, और KPI हाइलाइट्स।\n` +
    `• 01 About & 02 Skills (${skillCount} Skills): कहानी, एजुकेशन और 3D स्किल स्लाइडर।\n` +
    `• 03 Projects (${projCount} Apps) & 04 Experience: इंटरैक्टिव ऐप प्रीव्यू और टाइमलाइन।\n` +
    `• 05 Services & 06 Playground: 3D Tech Constellation, Live Code, 50 Games Arcade और Google API Hub।\n` +
    `• 06B Pro Resume Studio: 10 टेम्पलेट्स, Marks Table builder, Print और A4 PDF डाउनलोड।\n` +
    `• नीचे कोने में 🎨 Pro UI & BG Engine Modal (थीम, बैकग्राउंड एनीमेशन, Sidebar व AI लुक बदलने के लिए) और मुझसे बोलकर भी आप थीम/बैकग्राउंड बदल सकते हैं!`
  )
}

/**
 * Executes live UI, Background, Theme, Sidebar, Modal, and Navigation commands
 * triggered by natural Hindi / Hinglish / English voice or chat requests.
 */
export function tryHandleAiPortfolioCommand(
  rawMessage,
  { portfolioData = {}, theme = 'dark', isOwnerAuthenticated = false } = {}
) {
  const raw = String(rawMessage || '').trim()
  const q = raw.toLowerCase()
  if (!q) return null

  const currentUi = portfolioData.ui || {}

  // 1. Portfolio Tour / "Meri portfolio ke baare mein bata / kahan kya hai"
  if (
    /((portfolio|site|website|page)\s*(me|mein)?\s*(kahan|kha|kya|baare|bare|tour|explain|samjhao|batao|btao|dikha)|kahan\s+kya\s+hai|poori\s+portfolio|puri\s+portfolio)/.test(q) ||
    /पोर्टफोलियो\s*(में|के\s*बारे|कहाँ\s*क्या)/.test(raw)
  ) {
    return { text: buildPortfolioTourReply(portfolioData) }
  }

  // 2. Open UI Engine Modal / Studio / Resume / Games / Google Hub
  if (/(ui\s*(engine|modal|settings?)|theme\s*(modal|settings?)|design\s*modal)\s*(khol|open|dikha|chalu|on)/.test(q)) {
    dispatchPortfolioCommand({ type: 'open-ui-modal' })
    return { text: 'जी पंवार जी! मैंने Pro UI Engine Modal खोल दिया है — यहाँ से आप Sidebar, AI Modal, Theme Presets और Background सब बदल सकते हैं।' }
  }

  if (/(inline\s*edit|live\s*edit|page\s*edit)\s*(on|chalu|start|khol|enable|off|band)/.test(q)) {
    const turnOff = /\b(off|band|stop|close|hatana)\b/.test(q)
    dispatchPortfolioCommand({ type: 'set-edit-mode', value: !turnOff })
    return {
      text: turnOff
        ? 'Live Inline Edit Mode बंद कर दिया गया है।'
        : 'Live Inline Edit Mode चालू हो गया है — अब पेज पर किसी भी टेक्स्ट को क्लिक करके एडिट कर लीजिए।',
    }
  }

  if (/(portfolio\s*studio|edit\s*studio|full\s*studio)\s*(khol|open|chalu)/.test(q)) {
    dispatchPortfolioCommand({ type: 'open-studio', tab: 'profile' })
    return { text: 'मैंने Full Portfolio Studio खोल दिया है — यहाँ से आप हर सेक्शन एडिट या नया आइटम जोड़ सकते हैं।' }
  }

  if (/(tekken\s*3?|tekken\s*game|fighting\s*game)/.test(q)) {
    dispatchPortfolioCommand({ type: 'open-tekken-3' })
    return { text: 'जी पंवार जी! Tekken 3 Arcade Game खोल रही हूँ — आप इसे Full Screen में भी खेल सकते हैं!' }
  }

  if (/(google\s*(api)?\s*hub|api\s*hub)\s*(khol|open|dikha|chalu)/.test(q)) {
    dispatchPortfolioCommand({ type: 'open-google-hub' })
    return { text: 'Google API Hub खोल रही हूँ पंवार जी!' }
  }

  // 3. Light / Dark Mode Switch
  if (/(light\s*(mode|ui|theme)|din\s*wala\s*theme|white\s*theme).*(kar|on|laga|change|switch|bana|chahiye|dikha)?/.test(q) && /\b(light|white)\b/.test(q) && /(mode|ui|theme|kar|laga|on|bana|chahiye)/.test(q)) {
    dispatchPortfolioCommand({ type: 'set-theme', theme: 'light' })
    return { text: 'जी पंवार जी, मैंने Crisp Light UI चालू कर दिया है! देखिए अब पेज बहुत साफ़ और क्लासी दिख रहा है।' }
  }

  if (/(dark\s*(mode|ui|theme)|black\s*theme|night\s*mode)/.test(q) && /(mode|ui|theme|kar|laga|on|bana|chahiye)/.test(q)) {
    dispatchPortfolioCommand({ type: 'set-theme', theme: 'dark' })
    return { text: 'Dark Mode UI सक्रिय कर दिया गया है पंवार जी!' }
  }

  // 4. Sidebar Layout Change via AI ("sidebar upar kar / sidebar change kar / top bar bana")
  if (/(sidebar|sider|navbar|nav\s*bar|menu\s*bar)/.test(q) && /(change|badal|upar|top|left|compact|rail|mini|design|ui|style|kar|laga|bana)/.test(q)) {
    let nextLayout = currentUi.sidebarLayout || 'left-glass'
    if (/(upar|top|header|horizontal)/.test(q)) nextLayout = 'top-bar'
    else if (/(compact|rail|chota|chhota|icon|mini)/.test(q)) nextLayout = 'compact-rail'
    else if (/(left|side|normal|default)/.test(q)) nextLayout = 'left-glass'
    else {
      const order = ['left-glass', 'top-bar', 'compact-rail']
      nextLayout = order[(order.indexOf(nextLayout) + 1) % order.length]
    }
    const labels = {
      'left-glass': 'Left Glass Sidebar',
      'top-bar': 'Top Sticky Header Bar',
      'compact-rail': 'Compact Icon Rail',
    }
    dispatchPortfolioCommand({ type: 'patch-ui', partial: { sidebarLayout: nextLayout } })
    return { text: `मैंने Sidebar UI बदलकर "${labels[nextLayout]}" कर दिया है पंवार जी!` }
  }

  // 5. AI Modal / Widget UI Style Change via AI
  if (/(ai\s*(ka|ke|modal|widget|box|chat)?\s*(ui|design|theme|look|style|color)|chat\s*modal\s*change)/.test(q) && /(change|badal|kar|laga|bana)/.test(q)) {
    const styles = ['aurora-glass', 'neon-cyber', 'minimal-clean', 'royal-obsidian']
    const cur = currentUi.aiTheme || 'aurora-glass'
    const nextAiTheme = styles[(styles.indexOf(cur) + 1) % styles.length]
    dispatchPortfolioCommand({ type: 'patch-ui', partial: { aiTheme: nextAiTheme } })
    return { text: `मैंने अपने AI Chat Modal का स्टाइल "${nextAiTheme}" में बदल दिया है! कैसा लग रहा है पंवार जी?` }
  }

  // 6. Specific Background Animation or "Background change kar / apne aap background bana"
  const mentionsBg = /(background|backgound|backoung|bg|wallpaper|piche|peeche|animation)/.test(q)
  const mentionsChangeOrAuto = /(change|badal|bada|bacnge|kar|laga|lagao|bana|new|naya|mast|achi|accha|apne\s*aap|auto|apni\s*ap)/.test(q)

  if (mentionsBg && mentionsChangeOrAuto) {
    let nextAnim = null
    if (/matrix|code|rain|hacker/.test(q)) nextAnim = 'matrix'
    else if (/star|space|warp|cosmic/.test(q)) nextAnim = 'starfield'
    else if (/particle|network|web|neural|dots/.test(q)) nextAnim = 'particles'
    else if (/orb|bokeh|bubble|circle/.test(q)) nextAnim = 'orbs'
    else if (/mesh|clean|simple|minimal/.test(q)) nextAnim = 'mesh'
    else if (/aurora|northern|glow/.test(q)) nextAnim = 'aurora'
    else {
      const idx = BG_ANIMATIONS.findIndex((b) => b.id === (currentUi.bgAnimation || 'aurora'))
      nextAnim = BG_ANIMATIONS[(idx + 1) % BG_ANIMATIONS.length].id
    }
    const meta = BG_ANIMATIONS.find((b) => b.id === nextAnim) || BG_ANIMATIONS[0]
    const extraUi = {}
    if (/fast|tez|dynamic/.test(q)) extraUi.bgSpeed = 1.8
    else if (/slow|dheeme|calm/.test(q)) extraUi.bgSpeed = 0.5

    // If user asked AI to invent/make an awesome new background+UI look on its own
    if (/(apne\s*aap|apni\s*ap|khud|auto)/.test(q) && /(ui|theme|bana|design)/.test(q)) {
      const pIdx = UI_PRESETS.findIndex((p) => p.name === currentUi.preset)
      const chosen = UI_PRESETS[(pIdx + 1) % UI_PRESETS.length]
      dispatchPortfolioCommand({
        type: 'apply-preset',
        preset: chosen,
        extra: { bgAnimation: nextAnim, ...extraUi },
      })
      return {
        text: `लीजिए पंवार जी! मैंने अपने हिसाब से नया "${chosen.name}" थीम और "${meta.label}" एनिमेटेड बैकग्राउंड तैयार कर दिया है। अगर कुछ और बदलना हो तो बताइएगा!`,
      }
    }

    dispatchPortfolioCommand({ type: 'patch-ui', partial: { bgAnimation: nextAnim, ...extraUi } })
    return {
      text: `जी पंवार जी! मैंने बैकग्राउंड एनीमेशन बदलकर "${meta.label}" (${meta.hint}) लगा दिया है।`,
    }
  }

  // 7. Theme Preset Switch ("theme change kar / royal gold laga / azure daylight kar")
  const matchedPreset = UI_PRESETS.find((p) => q.includes(p.name.toLowerCase()))
  if (matchedPreset) {
    dispatchPortfolioCommand({ type: 'apply-preset', preset: matchedPreset })
    return {
      text: `मैंने "${matchedPreset.name}" (${matchedPreset.tag}) थीम सेट कर दी है पंवार जी!`,
    }
  }

  if (/(theme|ui|design|color|look)\s*(change|badal|naya|new|apne\s*aap|auto|mast|pro|bana|kar|laga)/.test(q)) {
    const pIdx = UI_PRESETS.findIndex((p) => p.name === currentUi.preset)
    const nextPreset = UI_PRESETS[(pIdx + 1) % UI_PRESETS.length]
    dispatchPortfolioCommand({ type: 'apply-preset', preset: nextPreset })
    return {
      text: `लीजिए पंवार जी! मैंने नया "${nextPreset.name}" (${nextPreset.tag}) थीम और "${nextPreset.bgAnimation}" बैकग्राउंड लगा दिया है।`,
    }
  }

  // 8. Scroll / Navigate to any Portfolio Section
  const sectionMap = [
    { re: /(about\s*(section|me)?|mere\s*baare)\s*(dikha|open|khol|le\s*chal|scroll|par\s*ja)/, id: 'about', label: 'About Me' },
    { re: /(skills?\s*(section)?)\s*(dikha|open|khol|le\s*chal|scroll|par\s*ja)/, id: 'skills', label: 'Skills & Technologies' },
    { re: /(projects?\s*(section)?)\s*(dikha|open|khol|le\s*chal|scroll|par\s*ja)/, id: 'projects', label: 'Projects Showcase' },
    { re: /(experience|timeline)\s*(dikha|open|khol|le\s*chal|scroll|par\s*ja)/, id: 'experience', label: 'Experience Timeline' },
    { re: /(services?\s*(section)?)\s*(dikha|open|khol|le\s*chal|scroll|par\s*ja)/, id: 'services', label: 'Services' },
    { re: /(playground|3d\s*sphere)\s*(dikha|open|khol|le\s*chal|scroll|par\s*ja)/, id: 'playground', label: 'Interactive Playground' },
    { re: /(contact|hire)\s*(section|form)?\s*(dikha|open|khol|le\s*chal|scroll|par\s*ja)/, id: 'contact', label: 'Contact & Hire Me' },
  ]
  for (const s of sectionMap) {
    if (s.re.test(q)) {
      dispatchPortfolioCommand({ type: 'scroll-to', sectionId: s.id })
      return { text: `जी, आपको सीधे ${s.label} सेक्शन पर ले चल रही हूँ!` }
    }
  }

  // 9. Owner-only Profile Availability / Quick Portfolio Text Updates via AI
  if (/(availability|status)\s*(busy|open|available)/.test(q) || /(busy|available)\s*(kar\s*do|kar\s*de|set\s*kar)/.test(q)) {
    if (!isOwnerAuthenticated) {
      return {
        text: 'पंवार जी की प्रोफ़ाइल जानकारी बदलने के लिए पहले ऊपर Login से Owner PIN या Phone Face verify कर लीजिए।',
      }
    }
    const busy = /\bbusy\b/.test(q)
    dispatchPortfolioCommand({
      type: 'patch-profile',
      partial: {
        isAvailable: !busy,
        availabilityStatus: busy ? 'Busy · Limited Availability' : 'Open to Opportunities',
      },
    })
    return {
      text: busy
        ? 'आपका लाइव स्टेटस अब "Busy · Limited Availability" सेट कर दिया गया है पंवार जी।'
        : 'आपका लाइव स्टेटस वापस "Open to Opportunities" (Green Glow) सेट कर दिया गया है पंवार जी!',
    }
  }

  return null
}
