import { BG_ANIMATIONS, FONT_PRESETS, UI_PRESETS } from '../data/portfolioData.js'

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
    `• 00 Hero: 3D Hologram Voice AI Orb, Live Suno-Bolo कॉल मोड, Mute, हिंदी/EN भाषा।\n` +
    `• 01 About & 02 Skills (${skillCount} Skills): कहानी, एजुकेशन और 3D स्किल स्लाइडर।\n` +
    `• 03 Projects (${projCount} Apps) & 04 Experience: इंटरैक्टिव ऐप प्रीव्यू और टाइमलाइन।\n` +
    `• 05 Services & 06 Playground: 3D Tech Constellation, Live Code, 50 Games Arcade (Chess & Tekken 3) और Google API Hub।\n` +
    `• 06B Pro Resume Studio: 10 टेम्पलेट्स, Marks Table builder, Print और A4 PDF डाउनलोड।\n` +
    `• आप मुझसे बोलकर भी थीम, बैकग्राउंड, फ़ॉन्ट, साइडबार, गेम्स या कोई भी सेक्शन तुरंत बदल सकते हैं!`
  )
}

/**
 * Executes live UI, Background, Theme, Font, Sidebar, Voice Mute/Resume, Modal, and Navigation commands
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

  // 0. Live Voice Mute / Quiet / Stop Speaking & Unmute / Speak Again Control
  if (
    /\b(ab mat bol|ab mat bolo|mat bol|mat bolo|nahi bolna|nhi bolna|ab nahi bolna|ab nhi bolna|chup ho jao|chup raho|chup kar|shant ho jao|shant raho|bolna band|awaz band|aawaz band|voice off|stop speaking|be quiet|shut up|mute voice|mute karo)\b/.test(
      q
    ) ||
    /^(chup|mute|silent)[\s!.]*$/.test(q) ||
    /अब मत बोल|मत बोल|नहीं बोलना|चुप हो जा|चुप रहो|आवाज़ बंद|बोलना बंद|शांत हो/.test(raw)
  ) {
    dispatchPortfolioCommand({ type: 'ai-voice-control', mode: 'mute' })
    return {
      voiceAction: 'mute',
      silentAck: true,
      text: 'ठीक है पंवार जी, अब मैं बिल्कुल चुप हूँ — जब बोलने को कहेंगे तभी बोलूँगी। 🤫',
    }
  }

  if (
    /\b(ab bol|ab bolo|bolna chalu|bol sakti|awaz chalu|aawaz chalu|awaz kholo|voice on|unmute|speak now|haan boliye)\b/.test(
      q
    ) ||
    /^(bolo|bolo ji|suna ho|suna ho ji|unmute)[\s!.]*$/.test(q) ||
    /अब बोलो|बोलो जी|आवाज़ चालू|बोल सकती/.test(raw)
  ) {
    dispatchPortfolioCommand({ type: 'ai-voice-control', mode: 'unmute' })
    return {
      voiceAction: 'unmute',
      text: 'जी पंवार जी! बोलिए, मैं ध्यान से सुन रही हूँ और बात करने के लिए बिल्कुल तैयार हूँ! 😊',
    }
  }

  // 0B. Kids / Mirror Echo Mode ("mera bacha baat karna chahta hai / jaisa bolu waisa bolo")
  if (
    /\b(echo\s*mode\s*(on|chalu|start|enable)|kids\s*mode\s*(on|chalu|start)|repeat\s*mode\s*(on|chalu|start)|mera\s*bacha|mere\s*bach|bacha\s*baat|baccha\s*baat|bachhe\s*baat|jaisa\s*(main|me|mai|vo|wo)?\s*bolu\s*waisa|same\s*to\s*same\s*bol|mere\s*piche\s*bol|copy\s*karo)\b/.test(
      q
    ) ||
    /मेरा बच्चा|बच्चा बात|जैसा बोलूँ|जैसा वो बोले|रिपीट मोड/.test(raw)
  ) {
    dispatchPortfolioCommand({ type: 'ai-echo-mode', value: true })
    return {
      echoAction: true,
      text: 'अरे वाह! हेलो प्यारे छोटे दोस्त! 🐥✨ अब तुम जो भी बोलोगे, मैं बिल्कुल तुम्हारे जैसा ही मज़े से बोलूँगी — चलो बोलो "Hello"!',
    }
  }

  if (
    /\b(echo\s*(mode\s*)?(off|band|stop|close)|kids\s*mode\s*(off|band)|repeat\s*(off|band)|normal\s*mode|ab\s*samajh\s*ke\s*baat)\b/.test(
      q
    ) ||
    /इको मोड बंद|नॉर्मल मोड/.test(raw)
  ) {
    dispatchPortfolioCommand({ type: 'ai-echo-mode', value: false })
    return {
      echoAction: false,
      text: 'जी पंवार जी! Echo / Kids Mode बंद कर दिया है — अब मैं फिर से आपकी समझदार AI दोस्त बन गई हूँ! 😊',
    }
  }

  // 1. Portfolio Tour / "Meri portfolio ke baare mein bata / kahan kya hai"
  if (
    /((portfolio|site|website|page)\s*(me|mein)?\s*(kahan|kha|kya|baare|bare|tour|explain|samjhao|batao|btao|dikha)|kahan\s+kya\s+hai|poori\s+portfolio|puri\s+portfolio)/.test(
      q
    ) ||
    /पोर्टफोलियो\s*(में|के\s*बारे|कहाँ\s*क्या)/.test(raw)
  ) {
    return { text: buildPortfolioTourReply(portfolioData) }
  }

  // 2. Open UI Engine Modal / Studio / Resume / Games / Chess / Tekken 3 / Hire / Google Hub
  if (
    /(ui\s*(engine|modal|settings?|panel)|theme\s*(modal|settings?|panel)|design\s*modal)\s*(khol|open|dikha|chalu|on)/.test(q) ||
    /\bopen\s*(ui|theme)\s*(engine|panel|modal)\b/.test(q)
  ) {
    dispatchPortfolioCommand({ type: 'open-ui-modal' })
    return { text: 'जी पंवार जी! मैंने Pro UI Engine Modal खोल दिया है — यहाँ से आप Sidebar, Theme Presets और Background सब बदल सकते हैं!' }
  }

  if (/(inline\s*edit|live\s*edit|page\s*edit)\s*(on|chalu|start|khol|enable|off|band)/.test(q)) {
    const turnOff = /\b(off|band|stop|close|hatana)\b/.test(q)
    dispatchPortfolioCommand({ type: 'set-edit-mode', value: !turnOff })
    return {
      text: turnOff
        ? 'Live Inline Edit Mode बंद कर दिया गया है पंवार जी!'
        : 'Live Inline Edit Mode चालू हो गया है — अब पेज पर किसी भी टेक्स्ट को क्लिक करके एडिट कर लीजिए!',
    }
  }

  if (/(portfolio\s*studio|edit\s*studio|full\s*studio|admin\s*studio)\s*(khol|open|chalu|dikha)/.test(q)) {
    dispatchPortfolioCommand({ type: 'open-studio', tab: 'profile' })
    return { text: 'मैंने Full Portfolio Studio खोल दिया है पंवार जी — यहाँ से आप हर सेक्शन एडिट या नया आइटम जोड़ सकते हैं!' }
  }

  if (/\b(chess|shatranj)\b|शतरंज/.test(q) && /(khol|open|khel|play|dikha|chalu|kar|start)/.test(q)) {
    dispatchPortfolioCommand({ type: 'open-arcade-game', gameId: 'chess' })
    return { text: 'जी पंवार जी! मैंने Pro Grandmaster Chess खोल दिया है — बढ़िया चाल चलिए! ♟️' }
  }

  if (/(tekken\s*3?|tekken\s*game|fighting\s*game)/.test(q)) {
    dispatchPortfolioCommand({ type: 'open-tekken-3' })
    return { text: 'जी पंवार जी! Tekken 3 Arcade Game खोल रही हूँ — आप इसे Full Screen में भी खेल सकते हैं! 🥊' }
  }

  if (/\b(games?|arcade)\b|गेम|गेम्स/.test(q) && /(khol|open|khel|play|dikha|chalu|laga)/.test(q)) {
    dispatchPortfolioCommand({ type: 'open-games' })
    return { text: 'लीजिए पंवार जी! 50+ गेम्स वाला Rajesh Arcade खोल दिया है — मनपसंद गेम चुनिए!' }
  }

  if (/\b(resume|cv|biodata)\b|रिज़्यूमे|बायोडाटा/.test(q) && /(khol|open|dikha|chalu|download|banao|pdf)/.test(q)) {
    dispatchPortfolioCommand({ type: 'open-resume' })
    return { text: 'जी पंवार जी! Pro Resume Studio खोल रही हूँ — यहाँ से आप टेम्पलेट चुनकर A4 PDF डाउनलोड कर सकते हैं!' }
  }

  if (/\b(hire\s*(me|rajesh)?|hiring\s*form)\b/.test(q) && /(khol|open|form|modal|dikha|chalu)/.test(q)) {
    dispatchPortfolioCommand({ type: 'open-hire' })
    return { text: 'लीजिए पंवार जी! Hire Inquiry फॉर्म खोल दिया है!' }
  }

  if (/(google\s*(api)?\s*hub|api\s*hub)\s*(khol|open|dikha|chalu)/.test(q)) {
    dispatchPortfolioCommand({ type: 'open-google-hub' })
    return { text: 'Google API Hub खोल रही हूँ पंवार जी!' }
  }

  // 3. UI Reset to Default
  if (/(ui|theme|design)\s*(reset|default|pehle\s*jaisa|wapas\s*pehle)/.test(q) || /रीसेट/.test(raw)) {
    const def = UI_PRESETS[0]
    dispatchPortfolioCommand({
      type: 'apply-preset',
      preset: def,
      extra: { font: 'Code (default)', cardRadius: 18, sidebarLayout: 'left-glass', cardStyle: 'glass', spotlight: true },
    })
    return { text: `जी पंवार जी! पूरा UI डिफ़ॉल्ट "${def.name}" पर रीसेट कर दिया है।` }
  }

  // 4. Light / Dark Mode Switch
  if (/\b(light|white|day)\b/.test(q) && /(mode|ui|theme|kar|laga|on|bana|chahiye|switch|dikha)/.test(q)) {
    dispatchPortfolioCommand({ type: 'set-theme', theme: 'light' })
    return { text: 'जी पंवार जी, मैंने Crisp Light UI चालू कर दिया है! देखिए अब पेज बहुत साफ़ और क्लासी दिख रहा है।' }
  }

  if (/\b(dark|black|night)\b/.test(q) && /(mode|ui|theme|kar|laga|on|bana|chahiye|switch|dikha)/.test(q)) {
    dispatchPortfolioCommand({ type: 'set-theme', theme: 'dark' })
    return { text: 'Dark Mode UI सक्रिय कर दिया गया है पंवार जी!' }
  }

  // 5. Font Switch via AI
  if (/\b(font|fonts|writing\s*style|text\s*style)\b/.test(q) && /(change|badal|kar|laga|bana|switch|editorial|startup|friendly|code)/.test(q)) {
    const matchedFont = FONT_PRESETS.find((f) => q.includes(f.name.toLowerCase().split(' ')[0]))
    let nextFont = matchedFont
    if (!nextFont) {
      const idx = FONT_PRESETS.findIndex((f) => f.name === (currentUi.font || 'Code (default)'))
      nextFont = FONT_PRESETS[(idx + 1) % FONT_PRESETS.length]
    }
    dispatchPortfolioCommand({ type: 'patch-ui', partial: { font: nextFont.name } })
    return { text: `जी पंवार जी! पोर्टफोलियो का फ़ॉन्ट बदलकर "${nextFont.name}" कर दिया है।` }
  }

  // 6. Card Style & Radius Switch via AI
  if (/(card\s*(style|design|look)|frosted|solid\s*ui|glass\s*ui|neon\s*(card|ui|glow))/.test(q) && /(change|badal|kar|laga|bana|frosted|solid|glass|neon)/.test(q)) {
    const nextCard = /neon/.test(q)
      ? 'neon'
      : /frosted/.test(q)
        ? 'frosted'
        : /solid/.test(q)
          ? 'solid'
          : /glass/.test(q)
            ? 'glass'
            : (currentUi.cardStyle === 'glass' ? 'frosted' : currentUi.cardStyle === 'frosted' ? 'neon' : currentUi.cardStyle === 'neon' ? 'solid' : 'glass')
    dispatchPortfolioCommand({ type: 'patch-ui', partial: { cardStyle: nextCard } })
    return { text: `मैंने सभी कार्ड्स का स्टाइल बदलकर "${nextCard}" कर दिया है पंवार जी!` }
  }

  // 7. Sidebar Layout Change via AI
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

  // 8. AI Modal / Widget UI Style Change via AI
  if (/(ai\s*(ka|ke|modal|widget|box|chat)?\s*(ui|design|theme|look|style|color)|chat\s*modal\s*change)/.test(q) && /(change|badal|kar|laga|bana)/.test(q)) {
    const styles = ['aurora-glass', 'neon-cyber', 'minimal-clean', 'royal-obsidian']
    const cur = currentUi.aiTheme || 'aurora-glass'
    const nextAiTheme = styles[(styles.indexOf(cur) + 1) % styles.length]
    dispatchPortfolioCommand({ type: 'patch-ui', partial: { aiTheme: nextAiTheme } })
    return { text: `मैंने अपने AI Chat Modal का स्टाइल "${nextAiTheme}" में बदल दिया है! कैसा लग रहा है पंवार जी?` }
  }

  // 9. Specific Background Animation or "Background change kar / apne aap background bana"
  const mentionsBg = /(background|backgound|backoung|bg|wallpaper|piche|peeche|animation)/.test(q)
  const mentionsChangeOrAuto = /(change|badal|bada|bacnge|kar|laga|lagao|bana|new|naya|mast|achi|accha|achha|apne\s*aap|auto|apni\s*ap)/.test(q)

  if (mentionsBg && mentionsChangeOrAuto) {
    let nextAnim = null
    if (/cyber\s*grid|synthwave|laser/.test(q)) nextAnim = 'cybergrid'
    else if (/firefl|jugnu/.test(q)) nextAnim = 'fireflies'
    else if (/neon\s*rain|barish|rain/.test(q)) nextAnim = 'rain'
    else if (/dna|helix|wave/.test(q)) nextAnim = 'dna'
    else if (/snow|barf/.test(q)) nextAnim = 'snow'
    else if (/meteor|galaxy|constellation/.test(q)) nextAnim = 'constellation'
    else if (/matrix|code|hacker/.test(q)) nextAnim = 'matrix'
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

    if (/(apne\s*aap|apni\s*ap|khud|auto)/.test(q) && /(ui|theme|bana|design)/.test(q)) {
      const pIdx = UI_PRESETS.findIndex((p) => p.name === currentUi.preset)
      const chosen = UI_PRESETS[(pIdx + 1) % UI_PRESETS.length]
      dispatchPortfolioCommand({
        type: 'apply-preset',
        preset: chosen,
        extra: { bgAnimation: nextAnim, ...extraUi },
      })
      return {
        text: `लीजिए पंवार जी! मैंने अपने हिसाब से नया "${chosen.name}" थीम और "${meta.label}" एनिमेटेड बैकग्राउंड तैयार कर दिया है।`,
      }
    }

    dispatchPortfolioCommand({ type: 'patch-ui', partial: { bgAnimation: nextAnim, ...extraUi } })
    return {
      text: `जी पंवार जी! मैंने बैकग्राउंड एनीमेशन बदलकर "${meta.label}" (${meta.hint}) लगा दिया है।`,
    }
  }

  // 10. Theme Preset Switch by name, vibe/color, or general "ui change kar do"
  const matchedPreset = UI_PRESETS.find((p) => q.includes(p.name.toLowerCase()))
  if (matchedPreset) {
    dispatchPortfolioCommand({ type: 'apply-preset', preset: matchedPreset })
    return {
      text: `मैंने "${matchedPreset.name}" (${matchedPreset.tag}) थीम सेट कर दी है पंवार जी!`,
    }
  }

  const vibeMap = [
    { re: /\b(green|emerald|hacker|cyber|matrix)\b/, name: 'Emerald Matrix' },
    { re: /\b(gold|golden|luxury|royal|peela|amber)\b/, name: 'Royal Gold' },
    { re: /\b(purple|violet|neon|cosmic|magenta)\b/, name: 'Ultraviolet Warp' },
    { re: /\b(red|crimson|lal|laal|fire|orange)\b/, name: 'Crimson Ember' },
    { re: /\b(ocean|aqua|teal|blue|neela)\b/, name: 'Oceanic Glass' },
    { re: /\b(mint|fresh)\b/, name: 'Mint Studio' },
  ]
  if (/(theme|ui|design|color|colour|look|style|kar|laga|bana|change|badal)/.test(q)) {
    for (const v of vibeMap) {
      if (v.re.test(q)) {
        const chosen = UI_PRESETS.find((p) => p.name === v.name)
        if (chosen) {
          dispatchPortfolioCommand({ type: 'apply-preset', preset: chosen })
          return {
            text: `लीजिए पंवार जी! मैंने "${chosen.name}" (${chosen.tag}) थीम और "${chosen.bgAnimation}" बैकग्राउंड लगा दिया है!`,
          }
        }
      }
    }
  }

  if (
    /(theme|ui|design|color|colour|look|interface)\s*(ko|ka)?\s*(change|badal|bdal|naya|new|apne\s*aap|auto|mast|achi|achhi|accha|achha|pro|bana|kar|laga|switch)/.test(
      q
    ) ||
    /\b(change|badal|switch|update)\s*(the\s*)?(ui|theme|design|look|color)\b/.test(q) ||
    /यूआई\s*(बदल|चेंज|नया)|थीम\s*(बदल|चेंज)/.test(raw)
  ) {
    const pIdx = UI_PRESETS.findIndex((p) => p.name === currentUi.preset)
    const nextPreset = UI_PRESETS[(pIdx + 1) % UI_PRESETS.length]
    dispatchPortfolioCommand({ type: 'apply-preset', preset: nextPreset })
    return {
      text: `लीजिए पंवार जी! मैंने तुरंत पूरा UI बदलकर "${nextPreset.name}" (${nextPreset.tag}) थीम और "${nextPreset.bgAnimation}" बैकग्राउंड लगा दिया है — कैसा लग रहा है?`,
    }
  }

  // 11. Scroll / Navigate to any Portfolio Section (top, about, skills, projects, experience, services, playground, resume, contact)
  if (/(upar|top\s*pe|sabse\s*upar|scroll\s*up)\s*(jao|chalo|le\s*chal|kar)?/.test(q)) {
    dispatchPortfolioCommand({ type: 'scroll-to', sectionId: 'top' })
    return { text: 'जी पंवार जी! सबसे ऊपर Hero सेक्शन पर आ गए हैं।' }
  }
  if (/(neeche|bottom|footer|niche)\s*(jao|chalo|le\s*chal|scroll)/.test(q)) {
    dispatchPortfolioCommand({ type: 'scroll-to', sectionId: 'contact' })
    return { text: 'नीचे Contact सेक्शन पर ले चल रही हूँ पंवार जी!' }
  }

  const sectionMap = [
    { re: /(about\s*(section|me)?|mere\s*baare)\s*(dikha|open|khol|le\s*chal|scroll|par\s*ja|pe\s*ja|pe\s*chal)/, id: 'about', label: 'About Me' },
    { re: /(skills?\s*(section)?)\s*(dikha|open|khol|le\s*chal|scroll|par\s*ja|pe\s*ja|pe\s*chal)/, id: 'skills', label: 'Skills & Technologies' },
    { re: /(projects?\s*(section)?)\s*(dikha|open|khol|le\s*chal|scroll|par\s*ja|pe\s*ja|pe\s*chal)/, id: 'projects', label: 'Projects Showcase' },
    { re: /(experience|timeline)\s*(dikha|open|khol|le\s*chal|scroll|par\s*ja|pe\s*ja|pe\s*chal)/, id: 'experience', label: 'Experience Timeline' },
    { re: /(services?\s*(section)?)\s*(dikha|open|khol|le\s*chal|scroll|par\s*ja|pe\s*ja|pe\s*chal)/, id: 'services', label: 'Services' },
    { re: /(playground|3d\s*sphere)\s*(dikha|open|khol|le\s*chal|scroll|par\s*ja|pe\s*ja|pe\s*chal)/, id: 'playground', label: 'Interactive Playground' },
    { re: /(resume\s*section)\s*(dikha|open|khol|le\s*chal|scroll|par\s*ja|pe\s*ja|pe\s*chal)/, id: 'resume', label: 'Resume Studio' },
    { re: /(contact|hire)\s*(section|form)?\s*(dikha|open|khol|le\s*chal|scroll|par\s*ja|pe\s*ja|pe\s*chal)/, id: 'contact', label: 'Contact & Hire Me' },
  ]
  for (const s of sectionMap) {
    if (s.re.test(q)) {
      dispatchPortfolioCommand({ type: 'scroll-to', sectionId: s.id })
      return { text: `जी पंवार जी! आपको सीधे ${s.label} सेक्शन पर ले चल रही हूँ!` }
    }
  }

  // 12. Owner-only Profile Availability / Quick Portfolio Text Updates via AI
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
