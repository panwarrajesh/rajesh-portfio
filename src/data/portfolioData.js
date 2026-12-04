/**
 * Central editable portfolio data store.
 * Persists user edits in localStorage so experience dates, company names,
 * skill proficiency levels, and project URLs/screenshots can be updated live.
 */

import { HIRE_CONFIG } from '../config/hireConfig.js'

export const PORTFOLIO_STORAGE_KEY = 'rajesh-portfolio-config-v1'

export const UI_CATEGORIES = ['All', 'Cyber', 'Luxury', 'Cosmic', 'Nature', 'Dark Pro', 'Light', 'Pastel']

const BASE_UI_PRESETS = [
  {
    name: 'Cobalt Aurora',
    tag: 'Signature Dark',
    cat: 'Dark Pro',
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
    cat: 'Cyber',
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
    cat: 'Luxury',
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
    cat: 'Cosmic',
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
    cat: 'Dark Pro',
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
    cat: 'Nature',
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
    cat: 'Light',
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
    cat: 'Light',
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
    cat: 'Light',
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
    cat: 'Light',
    mode: 'light',
    accentRgb: '14 165 233',
    accent2Rgb: '71 85 105',
    bgDark: '9 13 22',
    bgLight: '245 247 251',
    bgAnimation: 'particles',
    cardStyle: 'solid',
    swatch: 'from-sky-500 via-slate-500 to-slate-700',
  },
  {
    name: 'Cyberpunk 2077',
    tag: 'Neon Synthwave',
    cat: 'Cyber',
    mode: 'dark',
    accentRgb: '250 204 21',
    accent2Rgb: '236 72 153',
    bgDark: '13 6 20',
    bgLight: '254 249 235',
    bgAnimation: 'cybergrid',
    cardStyle: 'neon',
    swatch: 'from-yellow-400 via-pink-500 to-purple-600',
  },
  {
    name: 'Solar Flare',
    tag: 'Golden Fireflies',
    cat: 'Luxury',
    mode: 'dark',
    accentRgb: '249 115 22',
    accent2Rgb: '234 179 8',
    bgDark: '16 9 6',
    bgLight: '255 247 237',
    bgAnimation: 'fireflies',
    cardStyle: 'neon',
    swatch: 'from-orange-500 via-amber-400 to-yellow-300',
  },
  {
    name: 'Midnight Venom',
    tag: 'Cyber Lime',
    cat: 'Cyber',
    mode: 'dark',
    accentRgb: '132 204 22',
    accent2Rgb: '16 185 129',
    bgDark: '6 14 8',
    bgLight: '244 252 238',
    bgAnimation: 'rain',
    cardStyle: 'frosted',
    swatch: 'from-lime-400 via-emerald-500 to-teal-500',
  },
  {
    name: 'Hologram Prism',
    tag: '3D Helix Glow',
    cat: 'Cosmic',
    mode: 'dark',
    accentRgb: '167 139 250',
    accent2Rgb: '45 212 191',
    bgDark: '7 10 24',
    bgLight: '243 244 255',
    bgAnimation: 'dna',
    cardStyle: 'neon',
    swatch: 'from-violet-400 via-cyan-400 to-teal-300',
  },
  {
    name: 'Ice Diamond',
    tag: 'Frost Crystal',
    cat: 'Dark Pro',
    mode: 'dark',
    accentRgb: '34 211 238',
    accent2Rgb: '148 163 184',
    bgDark: '6 14 22',
    bgLight: '240 251 255',
    bgAnimation: 'snow',
    cardStyle: 'frosted',
    swatch: 'from-cyan-300 via-sky-400 to-slate-300',
  },
  {
    name: 'Sakura Blossom',
    tag: 'Rose Daylight',
    cat: 'Pastel',
    mode: 'light',
    accentRgb: '236 72 153',
    accent2Rgb: '168 85 247',
    bgDark: '22 10 18',
    bgLight: '255 243 249',
    bgAnimation: 'snow',
    cardStyle: 'glass',
    swatch: 'from-pink-400 via-rose-400 to-purple-500',
  },
]

// 92 additional handcrafted palettes -> 108 total curated Pro UI themes!
const CURATED_EXTRA_SPECS = [
  // Cyber (15)
  ['Neon Tokyo', 'Arcade Rush', 'Cyber', 'dark', '0 245 212', '241 91 181', '7 8 22', 'cybergrid', 'neon', 'from-teal-300 to-pink-500'],
  ['Tron Legacy', 'Grid Pulse', 'Cyber', 'dark', '0 212 255', '255 123 0', '4 10 20', 'cybergrid', 'neon', 'from-cyan-400 to-orange-500'],
  ['Laser Magenta', 'Synth Pulse', 'Cyber', 'dark', '232 121 249', '56 189 248', '16 6 26', 'rain', 'neon', 'from-fuchsia-400 to-sky-400'],
  ['Acid Hacker', 'Terminal Pro', 'Cyber', 'dark', '74 222 128', '34 211 238', '3 14 9', 'matrix', 'glass', 'from-green-400 to-cyan-400'],
  ['Hyper Violet', 'Electric Core', 'Cyber', 'dark', '192 132 252', '244 63 94', '12 5 22', 'dna', 'neon', 'from-purple-400 to-rose-500'],
  ['Plasma Volt', 'High Voltage', 'Cyber', 'dark', '250 204 21', '56 189 248', '9 10 22', 'particles', 'neon', 'from-yellow-400 to-sky-400'],
  ['Chrome Cyber', 'Steel Matrix', 'Cyber', 'dark', '148 163 184', '6 182 212', '8 12 18', 'cybergrid', 'frosted', 'from-slate-300 to-cyan-400'],
  ['Cobalt Hacker', 'Blue Code', 'Cyber', 'dark', '59 130 246', '16 185 129', '5 10 24', 'matrix', 'neon', 'from-blue-500 to-emerald-400'],
  ['Crimson Glitch', 'Red Protocol', 'Cyber', 'dark', '239 68 68', '236 72 153', '16 5 10', 'rain', 'neon', 'from-red-500 to-pink-500'],
  ['Quantum Cyan', 'Zero Latency', 'Cyber', 'dark', '6 182 212', '139 92 246', '4 12 24', 'dna', 'frosted', 'from-cyan-500 to-violet-500'],
  ['Arcade Orange', 'Retro Wave', 'Cyber', 'dark', '251 146 60', '217 70 239', '16 8 18', 'cybergrid', 'neon', 'from-orange-400 to-fuchsia-500'],
  ['Biohazard Green', 'Neon Lab', 'Cyber', 'dark', '163 230 53', '20 184 166', '6 16 10', 'matrix', 'neon', 'from-lime-400 to-teal-400'],
  ['Midnight Glitch', 'Dark Signal', 'Cyber', 'dark', '99 102 241', '244 114 182', '7 8 20', 'rain', 'glass', 'from-indigo-500 to-pink-400'],
  ['Photon Beam', 'Speed Line', 'Cyber', 'dark', '56 189 248', '251 191 36', '6 10 22', 'starfield', 'neon', 'from-sky-400 to-amber-400'],
  ['Shadow Circuit', 'Stealth Grid', 'Cyber', 'dark', '45 212 191', '129 140 248', '6 9 16', 'cybergrid', 'frosted', 'from-teal-400 to-indigo-400'],

  // Luxury (14)
  ['Dubai Gold', '24K Velvet', 'Luxury', 'dark', '234 179 8', '251 146 60', '14 10 6', 'fireflies', 'neon', 'from-yellow-500 to-orange-400'],
  ['Rose Gold Noir', 'Couture Pro', 'Luxury', 'dark', '244 114 182', '245 158 11', '16 9 12', 'orbs', 'glass', 'from-pink-400 to-amber-400'],
  ['Platinum Onyx', 'Black Diamond', 'Luxury', 'dark', '226 232 240', '56 189 248', '8 9 14', 'snow', 'frosted', 'from-slate-200 to-sky-400'],
  ['Imperial Ruby', 'Crown Jewel', 'Luxury', 'dark', '225 29 72', '245 158 11', '18 6 10', 'fireflies', 'neon', 'from-rose-600 to-amber-400'],
  ['Emerald Palace', 'Royal Jade', 'Luxury', 'dark', '16 185 129', '234 179 8', '5 16 12', 'orbs', 'glass', 'from-emerald-500 to-yellow-500'],
  ['Sapphire Crown', 'Blue Velvet', 'Luxury', 'dark', '37 99 235', '251 191 36', '6 10 24', 'constellation', 'glass', 'from-blue-600 to-amber-400'],
  ['Bronze Obsidian', 'Copper Sheen', 'Luxury', 'dark', '217 119 6', '180 83 9', '14 9 7', 'orbs', 'solid', 'from-amber-500 to-amber-700'],
  ['Amethyst Silk', 'Royal Purple', 'Luxury', 'dark', '168 85 247', '251 191 36', '13 7 22', 'fireflies', 'neon', 'from-purple-500 to-amber-300'],
  ['Champagne Noir', 'Gala Night', 'Luxury', 'dark', '253 224 71', '244 114 182', '12 10 14', 'aurora', 'glass', 'from-yellow-300 to-pink-400'],
  ['Monaco Yacht', 'Azure Gold', 'Luxury', 'dark', '14 165 233', '245 158 11', '6 12 22', 'orbs', 'frosted', 'from-sky-500 to-amber-500'],
  ['Marble Ivory', 'Swiss Gold', 'Luxury', 'light', '180 83 9', '225 29 72', '252 249 244', 'mesh', 'solid', 'from-amber-600 to-rose-600'],
  ['Silver Pearl', 'Luxe Light', 'Luxury', 'light', '71 85 105', '14 165 233', '248 250 252', 'snow', 'frosted', 'from-slate-600 to-sky-500'],
  ['Velvet Garnet', 'Deep Burgundy', 'Luxury', 'dark', '244 63 94', '192 132 252', '18 6 14', 'aurora', 'glass', 'from-rose-500 to-purple-400'],
  ['Imperial Pearl', 'Silk Amber', 'Luxury', 'light', '217 119 6', '124 58 237', '254 249 242', 'orbs', 'glass', 'from-amber-600 to-violet-600'],

  // Cosmic (14)
  ['Andromeda Drift', 'Deep Galaxy', 'Cosmic', 'dark', '139 92 246', '56 189 248', '5 6 20', 'constellation', 'glass', 'from-violet-500 to-sky-400'],
  ['Orion Meteor', 'Star Shower', 'Cosmic', 'dark', '56 189 248', '244 114 182', '4 8 22', 'constellation', 'neon', 'from-sky-400 to-pink-400'],
  ['Black Hole', 'Event Horizon', 'Cosmic', 'dark', '249 115 22', '168 85 247', '4 4 10', 'starfield', 'neon', 'from-orange-500 to-purple-500'],
  ['Supernova Burst', 'Star Core', 'Cosmic', 'dark', '251 191 36', '239 68 68', '14 6 12', 'starfield', 'neon', 'from-amber-400 to-red-500'],
  ['Nebula Mist', 'Cloud Nine', 'Cosmic', 'dark', '192 132 252', '45 212 191', '9 7 24', 'aurora', 'frosted', 'from-purple-400 to-teal-400'],
  ['Lunar Eclipse', 'Moonlight', 'Cosmic', 'dark', '148 163 184', '99 102 241', '7 9 18', 'constellation', 'glass', 'from-slate-400 to-indigo-500'],
  ['Mars Horizon', 'Red Planet', 'Cosmic', 'dark', '239 68 68', '245 158 11', '18 8 6', 'starfield', 'glass', 'from-red-500 to-amber-500'],
  ['Saturn Rings', 'Orbital Gold', 'Cosmic', 'dark', '250 204 21', '96 165 250', '8 10 20', 'dna', 'frosted', 'from-yellow-400 to-blue-400'],
  ['Pulsar Wave', 'Radio Pulse', 'Cosmic', 'dark', '34 211 238', '217 70 239', '6 7 22', 'dna', 'neon', 'from-cyan-400 to-fuchsia-500'],
  ['Quasar Blue', 'Hyper Star', 'Cosmic', 'dark', '59 130 246', '34 211 238', '4 9 26', 'starfield', 'glass', 'from-blue-500 to-cyan-400'],
  ['Comet Trail', 'Ice Comet', 'Cosmic', 'dark', '103 232 249', '129 140 248', '5 10 24', 'constellation', 'frosted', 'from-cyan-300 to-indigo-400'],
  ['Void Singularity', 'Dark Matter', 'Cosmic', 'dark', '167 139 250', '236 72 153', '3 4 12', 'particles', 'neon', 'from-violet-400 to-pink-500'],
  ['Cosmic Dawn', 'Astro Glow', 'Cosmic', 'dark', '244 114 182', '56 189 248', '12 8 24', 'aurora', 'glass', 'from-pink-400 to-sky-400'],
  ['Stardust Silver', 'Galactic Mist', 'Cosmic', 'dark', '203 213 225', '167 139 250', '9 10 22', 'snow', 'glass', 'from-slate-300 to-violet-400'],

  // Nature (14)
  ['Forest Fireflies', 'Jungle Night', 'Nature', 'dark', '74 222 128', '250 204 21', '5 14 9', 'fireflies', 'glass', 'from-green-400 to-yellow-400'],
  ['Northern Lights', 'Iceland Sky', 'Nature', 'dark', '45 212 191', '168 85 247', '4 12 18', 'aurora', 'frosted', 'from-teal-400 to-purple-500'],
  ['Coral Reef', 'Aqua Bloom', 'Nature', 'dark', '251 113 133', '45 212 191', '6 16 20', 'orbs', 'glass', 'from-rose-400 to-teal-400'],
  ['Mountain Snow', 'Alpine Night', 'Nature', 'dark', '125 211 252', '226 232 240', '8 14 24', 'snow', 'frosted', 'from-sky-300 to-slate-200'],
  ['Monsoon Rain', 'Fresh Earth', 'Nature', 'dark', '56 189 248', '52 211 153', '5 14 20', 'rain', 'glass', 'from-sky-400 to-emerald-400'],
  ['Golden Sunset', 'Dusk Horizon', 'Nature', 'dark', '249 115 22', '236 72 153', '16 8 14', 'aurora', 'glass', 'from-orange-500 to-pink-500'],
  ['Deep Ocean', 'Mariana Blue', 'Nature', 'dark', '14 165 233', '29 78 216', '3 10 22', 'dna', 'frosted', 'from-sky-500 to-blue-700'],
  ['Bamboo Mist', 'Zen Garden', 'Nature', 'light', '22 163 74', '20 184 166', '242 251 245', 'aurora', 'glass', 'from-green-600 to-teal-500'],
  ['Desert Mirage', 'Sahara Sun', 'Nature', 'light', '234 88 12', '217 119 6', '254 247 237', 'orbs', 'solid', 'from-orange-600 to-amber-500'],
  ['glacier Lagoon', 'Ice Blue', 'Nature', 'light', '2 132 199', '45 212 191', '240 250 255', 'snow', 'frosted', 'from-sky-600 to-teal-400'],
  ['Lotus Pond', 'Morning Dew', 'Nature', 'light', '219 39 119', '16 185 129', '252 244 249', 'fireflies', 'glass', 'from-pink-600 to-emerald-500'],
  ['Tropical Lagoon', 'Island Vibes', 'Nature', 'dark', '6 182 212', '132 204 22', '4 16 18', 'orbs', 'glass', 'from-cyan-500 to-lime-400'],
  ['Autumn Maple', 'Amber Leaf', 'Nature', 'dark', '239 68 68', '245 158 11', '16 8 6', 'snow', 'glass', 'from-red-500 to-amber-400'],
  ['Boreal Pine', 'Evergreen', 'Nature', 'dark', '16 185 129', '101 163 13', '4 15 11', 'fireflies', 'frosted', 'from-emerald-500 to-lime-600'],

  // Dark Pro (13)
  ['Graphite Dev', 'VS Code Vibe', 'Dark Pro', 'dark', '96 165 250', '167 139 250', '10 12 18', 'mesh', 'solid', 'from-blue-400 to-violet-400'],
  ['Obsidian Pro', 'Ultra Clean', 'Dark Pro', 'dark', '56 189 248', '148 163 184', '7 8 12', 'particles', 'glass', 'from-sky-400 to-slate-400'],
  ['Carbon Fiber', 'Sleek Matte', 'Dark Pro', 'dark', '244 63 94', '148 163 184', '11 11 15', 'mesh', 'solid', 'from-rose-500 to-slate-400'],
  ['Indigo Studio', 'Engineer Pro', 'Dark Pro', 'dark', '99 102 241', '56 189 248', '8 9 22', 'particles', 'glass', 'from-indigo-500 to-sky-400'],
  ['Slate Minimal', 'Focus Mode', 'Dark Pro', 'dark', '45 212 191', '100 116 139', '9 12 18', 'mesh', 'frosted', 'from-teal-400 to-slate-500'],
  ['Dark Emerald', 'Fintech Pro', 'Dark Pro', 'dark', '52 211 153', '59 130 246', '5 14 14', 'aurora', 'glass', 'from-emerald-400 to-blue-500'],
  ['Titanium Night', 'Hardware Pro', 'Dark Pro', 'dark', '245 158 11', '148 163 184', '11 12 16', 'constellation', 'solid', 'from-amber-400 to-slate-400'],
  ['Midnight Blue', 'SaaS Core', 'Dark Pro', 'dark', '37 99 235', '6 182 212', '5 10 24', 'particles', 'glass', 'from-blue-600 to-cyan-400'],
  ['Deep Magenta', 'Creative Pro', 'Dark Pro', 'dark', '217 70 239', '249 115 22', '15 7 18', 'orbs', 'frosted', 'from-fuchsia-500 to-orange-500'],
  ['Charcoal Amber', 'Warm Code', 'Dark Pro', 'dark', '251 191 36', '249 115 22', '13 11 10', 'fireflies', 'glass', 'from-amber-400 to-orange-500'],
  ['Steel Cyan', 'Clean API', 'Dark Pro', 'dark', '34 211 238', '71 85 105', '7 11 18', 'rain', 'frosted', 'from-cyan-400 to-slate-600'],
  ['Monochrome Pro', 'Ink & Frost', 'Dark Pro', 'dark', '226 232 240', '100 116 139', '9 9 11', 'snow', 'frosted', 'from-slate-200 to-slate-500'],
  ['Night Owl', 'Coder Fav', 'Dark Pro', 'dark', '130 170 255', '199 146 234', '1 22 39', 'aurora', 'glass', 'from-blue-300 to-purple-300'],

  // Light (11)
  ['Clean Paper', 'Minimal Crisp', 'Light', 'light', '15 23 42', '59 130 246', '248 250 252', 'mesh', 'solid', 'from-slate-800 to-blue-500'],
  ['Sky Cloud', 'Airy Studio', 'Light', 'light', '14 165 233', '99 102 241', '240 248 255', 'orbs', 'glass', 'from-sky-500 to-indigo-500'],
  ['Swiss Red', 'Editorial Grid', 'Light', 'light', '220 38 38', '15 23 42', '250 250 250', 'mesh', 'solid', 'from-red-600 to-slate-900'],
  ['Lime Fresh', 'Startup Energy', 'Light', 'light', '101 163 13', '16 185 129', '246 253 242', 'particles', 'glass', 'from-lime-600 to-emerald-500'],
  ['Royal Indigo Light', 'Enterprise UI', 'Light', 'light', '79 70 229', '14 165 233', '244 245 255', 'aurora', 'frosted', 'from-indigo-600 to-sky-500'],
  ['Amber Latte', 'Warm Coffee', 'Light', 'light', '180 83 9', '217 119 6', '253 246 238', 'fireflies', 'solid', 'from-amber-700 to-amber-500'],
  ['Emerald White', 'Modern SaaS', 'Light', 'light', '5 150 105', '14 165 233', '242 252 248', 'mesh', 'glass', 'from-emerald-600 to-sky-500'],
  ['Violet Cream', 'Soft Modern', 'Light', 'light', '124 58 237', '236 72 153', '249 245 255', 'orbs', 'frosted', 'from-violet-600 to-pink-500'],
  ['Cobalt Ice', 'Nordic Light', 'Light', 'light', '29 78 216', '6 182 212', '242 247 254', 'snow', 'glass', 'from-blue-700 to-cyan-500'],
  ['Coral Daylight', 'Creative Sun', 'Light', 'light', '234 88 12', '225 29 72', '255 247 244', 'orbs', 'glass', 'from-orange-600 to-rose-600'],
  ['Slate White', 'Architect UI', 'Light', 'light', '51 65 85', '14 165 233', '244 246 249', 'particles', 'solid', 'from-slate-700 to-sky-500'],

  // Pastel (11)
  ['Lavender Dream', 'Soft Pastel', 'Pastel', 'light', '168 85 247', '244 114 182', '250 245 255', 'orbs', 'frosted', 'from-purple-400 to-pink-400'],
  ['Peach Sorbet', 'Warm Sweet', 'Pastel', 'light', '251 146 60', '244 114 182', '255 246 241', 'fireflies', 'glass', 'from-orange-400 to-pink-400'],
  ['Cotton Candy', 'Dreamy Sky', 'Pastel', 'light', '96 165 250', '244 114 182', '245 248 255', 'snow', 'frosted', 'from-blue-400 to-pink-400'],
  ['Mint Macaron', 'Soft Green', 'Pastel', 'light', '52 211 153', '103 232 249', '242 253 249', 'orbs', 'glass', 'from-emerald-400 to-cyan-300'],
  ['Lilac Dusk', 'Evening Soft', 'Pastel', 'dark', '192 132 252', '125 211 252', '15 12 28', 'aurora', 'frosted', 'from-purple-400 to-sky-300'],
  ['Bubblegum Neon', 'Pop Glow', 'Pastel', 'dark', '244 114 182', '103 232 249', '18 10 24', 'orbs', 'neon', 'from-pink-400 to-cyan-300'],
  ['Rose Milk', 'Gentle Pink', 'Pastel', 'light', '244 63 94', '251 146 60', '255 243 246', 'snow', 'glass', 'from-rose-500 to-orange-400'],
  ['Periwinkle Mist', 'Calm Blue', 'Pastel', 'light', '129 140 248', '56 189 248', '244 246 255', 'aurora', 'frosted', 'from-indigo-400 to-sky-400'],
  ['Matcha Cream', 'Zen Tea', 'Pastel', 'light', '132 204 22', '52 211 153', '246 252 242', 'fireflies', 'glass', 'from-lime-500 to-emerald-400'],
  ['Strawberry Frost', 'Berry Glow', 'Pastel', 'dark', '251 113 133', '192 132 252', '20 10 20', 'snow', 'frosted', 'from-rose-400 to-purple-400'],
  ['Sky Pastel', 'Cloud Light', 'Pastel', 'light', '56 189 248', '167 139 250', '243 249 255', 'particles', 'glass', 'from-sky-400 to-violet-400'],
]

export const UI_PRESETS = [
  ...BASE_UI_PRESETS,
  ...CURATED_EXTRA_SPECS.map(([name, tag, cat, mode, accentRgb, accent2Rgb, baseRgb, bgAnimation, cardStyle, swatch]) => ({
    name,
    tag,
    cat,
    mode,
    accentRgb,
    accent2Rgb,
    bgDark: mode === 'dark' ? baseRgb : '8 12 24',
    bgLight: mode === 'light' ? baseRgb : '244 248 255',
    bgAnimation,
    cardStyle,
    swatch,
  })),
]

export const BG_ANIMATIONS = [
  { id: 'aurora', label: 'Aurora Nebula', hint: 'Flowing northern lights + stars' },
  { id: 'particles', label: 'Neural Network', hint: 'Interactive glowing web nodes' },
  { id: 'starfield', label: 'Cosmic Warp', hint: '3D space star trails' },
  { id: 'matrix', label: 'Code Rain', hint: 'Developer cyber rain' },
  { id: 'orbs', label: 'Hologram Orbs', hint: 'Soft glowing bokeh spheres' },
  { id: 'mesh', label: 'Clean Pro Mesh', hint: 'Minimal studio lighting' },
  { id: 'cybergrid', label: '3D Synthwave Grid', hint: 'Neon laser perspective floor' },
  { id: 'fireflies', label: 'Golden Fireflies', hint: 'Glowing floating firefly halos' },
  { id: 'rain', label: 'Neon Cyber Rain', hint: 'Fast glowing rain + ripples' },
  { id: 'dna', label: '3D Helix Waves', hint: 'Interactive flowing sine waves' },
  { id: 'snow', label: 'Crystal Snow', hint: 'Depth-sorted shimmering flakes' },
  { id: 'constellation', label: 'Meteor Galaxy', hint: 'Shooting stars & star clusters' },
]

const svgDataUrl = (svg) => `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`

export const WALLPAPER_LIBRARY = [
  { id: 'none', name: 'None (Pure 60FPS FX)', url: '', thumb: 'from-slate-800 to-slate-950' },
  {
    id: 'circuit',
    name: 'Cyber Circuit PCB',
    thumb: 'from-cyan-500/40 via-slate-900 to-blue-900',
    url: svgDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500" viewBox="0 0 800 500"><rect width="800" height="500" fill="#050814"/><g stroke="#38bdf8" stroke-opacity="0.32" stroke-width="2" fill="none"><path d="M0 90h180l40 40h150l50-50h380"/><path d="M0 240h130l60-60h210l40 40h360"/><path d="M0 390h250l50 50h190l60-60h250"/><path d="M180 0v90M420 0v180M610 130v240M290 240v260"/></g><g fill="#8b5cf6" fill-opacity="0.65"><circle cx="220" cy="130" r="6"/><circle cx="420" cy="80" r="6"/><circle cx="190" cy="180" r="5"/><circle cx="400" cy="220" r="6"/><circle cx="550" cy="380" r="7"/></g></svg>`),
  },
  {
    id: 'synthwave',
    name: 'Synthwave Horizon',
    thumb: 'from-fuchsia-600/60 via-purple-900 to-amber-500/50',
    url: svgDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500" viewBox="0 0 800 500"><defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#0d061c"/><stop offset="65%" stop-color="#2e1065"/><stop offset="100%" stop-color="#be185d"/></linearGradient><linearGradient id="sun" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#fde047"/><stop offset="100%" stop-color="#ec4899"/></linearGradient></defs><rect width="800" height="500" fill="url(#sky)"/><circle cx="400" cy="270" r="115" fill="url(#sun)" opacity="0.85"/><path d="M0 320L130 240l120 55 150-85 160 90 120-55 120 75v180H0z" fill="#090514" opacity="0.92"/></svg>`),
  },
  {
    id: 'hex',
    name: 'Hexagon Honeycomb',
    thumb: 'from-emerald-500/40 via-teal-900 to-slate-950',
    url: svgDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="120" height="104" viewBox="0 0 120 104"><rect width="120" height="104" fill="#04100e"/><polygon points="30,2 60,18 60,52 30,68 0,52 0,18" fill="none" stroke="#10b981" stroke-opacity="0.3" stroke-width="1.5"/><polygon points="90,2 120,18 120,52 90,68 60,52 60,18" fill="none" stroke="#06b6d4" stroke-opacity="0.3" stroke-width="1.5"/><polygon points="60,52 90,68 90,102 60,118 30,102 30,68" fill="none" stroke="#10b981" stroke-opacity="0.3" stroke-width="1.5"/></svg>`),
  },
  {
    id: 'topo',
    name: 'Topographic Contour',
    thumb: 'from-sky-500/40 via-indigo-900 to-slate-950',
    url: svgDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500" viewBox="0 0 800 500"><rect width="800" height="500" fill="#060b19"/><g fill="none" stroke="#38bdf8" stroke-opacity="0.22" stroke-width="1.6"><ellipse cx="400" cy="250" rx="340" ry="180"/><ellipse cx="410" cy="255" rx="280" ry="145"/><ellipse cx="420" cy="260" rx="220" ry="110"/><ellipse cx="430" cy="265" rx="160" ry="78"/><ellipse cx="440" cy="270" rx="95" ry="45"/><ellipse cx="160" cy="110" rx="140" ry="70"/><ellipse cx="155" cy="115" rx="90" ry="44"/></g></svg>`),
  },
  {
    id: 'prism',
    name: 'Neon Prism Shards',
    thumb: 'from-violet-500/50 via-fuchsia-800 to-cyan-500/40',
    url: svgDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500" viewBox="0 0 800 500"><defs><linearGradient id="g1" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#38bdf8" stop-opacity="0.35"/><stop offset="100%" stop-color="#a855f7" stop-opacity="0.1"/></linearGradient></defs><rect width="800" height="500" fill="#080b1c"/><polygon points="0,0 420,0 180,500 0,500" fill="url(#g1)"/><polygon points="480,0 800,0 800,320 340,210" fill="url(#g1)"/><polygon points="240,500 800,260 800,500" fill="#ec4899" fill-opacity="0.14"/></svg>`),
  },
  {
    id: 'nebula',
    name: 'Deep Space Nebula',
    thumb: 'from-indigo-600/60 via-purple-950 to-rose-500/40',
    url: svgDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500" viewBox="0 0 800 500"><defs><radialGradient id="n1" cx="30%" cy="35%" r="55%"><stop offset="0%" stop-color="#a855f7" stop-opacity="0.55"/><stop offset="100%" stop-color="#050814" stop-opacity="0"/></radialGradient><radialGradient id="n2" cx="72%" cy="68%" r="55%"><stop offset="0%" stop-color="#06b6d4" stop-opacity="0.48"/><stop offset="100%" stop-color="#050814" stop-opacity="0"/></radialGradient></defs><rect width="800" height="500" fill="#040612"/><rect width="800" height="500" fill="url(#n1)"/><rect width="800" height="500" fill="url(#n2)"/></svg>`),
  },
  {
    id: 'royal',
    name: 'Royal Gold Velvet',
    thumb: 'from-amber-500/50 via-stone-900 to-rose-700/40',
    url: svgDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500" viewBox="0 0 800 500"><defs><radialGradient id="rg" cx="50%" cy="40%" r="65%"><stop offset="0%" stop-color="#f59e0b" stop-opacity="0.38"/><stop offset="100%" stop-color="#0e0a09" stop-opacity="1"/></radialGradient></defs><rect width="800" height="500" fill="url(#rg)"/><g stroke="#fbbf24" stroke-opacity="0.16" stroke-width="1" fill="none"><path d="M0 100L800 400M0 400L800 100M400 0v500M0 250h800"/></g></svg>`),
  },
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
