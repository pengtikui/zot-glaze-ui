/**
 * Design System Tokens
 * 9 Pastel Hue Families × 6 Shades + Accent + 4 Dark Accent Tiles + 13 Neutrals + 5 Semantic + DataViz
 *
 * Theme-aware by construction: every color exported for component use is a CSS
 * `var(--glaze-*)` reference defined in `glaze.css`, so light / dark switching is a
 * pure CSS concern (toggle `.dark` on <html>) — no re-render, no flash, SSR-safe.
 * Need the literal hex (swatches, <canvas>, exports)? Use `HUE_HEX` / `NEUTRAL_HEX`.
 */

/** The nine pastel colour families. */
export type PastelHue =
  | 'sky'
  | 'mint'
  | 'peach'
  | 'lilac'
  | 'rose'
  | 'lemon'
  | 'aqua'
  | 'periwinkle'
  | 'coral'

/**
 * A pastel family, or `accent`: the app's one emphasis colour (`--glaze-accent-*`).
 * `accent` follows periwinkle until a `glaze-accent-<hue>` class or your own brand scale re-points it,
 * so components default to it instead of naming a hue.
 */
export type Hue = PastelHue | 'accent'

export type DarkTone = 'sky-dark' | 'lilac-dark' | 'aqua-dark' | 'ink'

export type TileTone = 'white' | Hue | DarkTone

export type Status = 'normal' | 'warning' | 'error' | 'info' | 'disabled'

export type TileSize = 's' | 'w' | 't' | 'l' | 'f'

export type HueStep = 50 | 100 | 300 | 500 | 700 | 900

export type ThemeMode = 'light' | 'dark'

export interface HuePalette<H extends Hue = Hue> {
  id: H
  cn: string
  en: string
  50: string
  100: string
  300: string
  500: string
  700: string
  900: string
}

export const HUE_STEPS: readonly HueStep[] = [50, 100, 300, 500, 700, 900]

type HueScale = Record<HueStep, string>

const scale = (
  s50: string,
  s100: string,
  s300: string,
  s500: string,
  s700: string,
  s900: string,
): HueScale => ({ 50: s50, 100: s100, 300: s300, 500: s500, 700: s700, 900: s900 })

/**
 * Literal hex values per theme (mirrors `glaze.css`).
 * Dark scales are mirrored: 50 / 100 / 300 are low-chroma deep tints for surfaces,
 * 500 keeps the brand accent, 700 / 900 are the pastel inks.
 */
export const HUE_HEX: Record<ThemeMode, Record<PastelHue, HueScale>> = {
  light: {
    sky: scale('#F0F8FF', '#DDF0FF', '#A8D8FD', '#3D99D7', '#185C87', '#07324D'),
    mint: scale('#F1F9F1', '#E0F4E0', '#B1E0B3', '#53A65C', '#2A6531', '#133817'),
    peach: scale('#FDF5ED', '#FDEAD6', '#F4C99B', '#DC9038', '#7B4A00', '#452700'),
    lilac: scale('#FBF4FD', '#F6E7FB', '#E6C3F1', '#B077C2', '#6D4479', '#3D2344'),
    rose: scale('#FFF3F5', '#FFE6EA', '#FCBFC9', '#D06D82', '#823D4C', '#4A1F29'),
    lemon: scale('#FCF9EB', '#F9F2D0', '#ECDA88', '#D2AB0E', '#665600', '#382F00'),
    aqua: scale('#EFF9F8', '#D9F4F0', '#A1E0D9', '#04A69D', '#01645F', '#013734'),
    periwinkle: scale('#F5F6FF', '#E9ECFF', '#C7CEFE', '#7E84EB', '#4949A1', '#272956'),
    coral: scale('#FFF4F1', '#FFE7E0', '#FEC1AE', '#D47152', '#85402A', '#4C2113'),
  },
  dark: {
    sky: scale('#14222D', '#1B3242', '#2B5A7B', '#3D99D7', '#9ED1FA', '#DAEEFF'),
    mint: scale('#182418', '#213522', '#38603B', '#53A65C', '#A7DAAA', '#DCF2DD'),
    peach: scale('#281E13', '#3C2B1A', '#6E4E2A', '#DC9038', '#F0C18F', '#FCE7D2'),
    lilac: scale('#261C29', '#38283D', '#674770', '#B077C2', '#E0BBEC', '#F5E5FA'),
    rose: scale('#2C1B1E', '#41262B', '#78434D', '#D06D82', '#F8B6C1', '#FFE3E7'),
    lemon: scale('#242113', '#342F1A', '#5F552A', '#D2AB0E', '#DFCB71', '#F4ECC7'),
    aqua: scale('#112423', '#163533', '#1C615C', '#04A69D', '#95DAD3', '#D5F2EF'),
    periwinkle: scale('#1D1F2E', '#2A2D45', '#4C5080', '#7E84EB', '#BFC6FF', '#E7EAFF'),
    coral: scale('#2C1C17', '#41271F', '#794636', '#D47152', '#FAB9A4', '#FFE5DD'),
  },
}

/** `var(--glaze-<name>)` reference to a theme-aware color defined in `glaze.css`. */
export function glazeVar(name: string): string {
  return `var(--glaze-${name})`
}

/** Theme-aware translucency: `alpha(theme.accent, 25)` → 25% of the resolved color. */
export function alpha(color: string, percent: number): string {
  return `color-mix(in srgb, ${color} ${percent}%, transparent)`
}

/**
 * Translucent white "glass" fill for inner blocks on pastel tiles.
 * `glass(0.68)` is 68% white in light mode and thins automatically to a faint
 * highlight on the deep tinted tiles of dark mode (`--glaze-glass-k`).
 */
export function glass(opacity: number): string {
  return `rgb(255 255 255 / calc(${opacity} * var(--glaze-glass-k, 1)))`
}

const palette = <H extends Hue>(id: H, cn: string, en: string): HuePalette<H> => ({
  id,
  cn,
  en,
  50: glazeVar(`${id}-50`),
  100: glazeVar(`${id}-100`),
  300: glazeVar(`${id}-300`),
  500: glazeVar(`${id}-500`),
  700: glazeVar(`${id}-700`),
  900: glazeVar(`${id}-900`),
})

export const HUE_PALETTES: { [H in Hue]: HuePalette<H> } = {
  sky: palette('sky', 'Sky', 'Sky'),
  mint: palette('mint', 'Mint', 'Mint'),
  peach: palette('peach', 'Peach', 'Peach'),
  lilac: palette('lilac', 'Lilac', 'Lilac'),
  rose: palette('rose', 'Rose', 'Rose'),
  lemon: palette('lemon', 'Lemon', 'Lemon'),
  aqua: palette('aqua', 'Aqua', 'Aqua'),
  periwinkle: palette('periwinkle', 'Periwinkle', 'Periwinkle'),
  coral: palette('coral', 'Coral', 'Coral'),
  accent: palette('accent', 'Accent', 'Accent'),
}

/** The nine pastel families, in display order (`accent` is not a family of its own). */
export const HUE_LIST: HuePalette<PastelHue>[] = [
  HUE_PALETTES.sky,
  HUE_PALETTES.mint,
  HUE_PALETTES.peach,
  HUE_PALETTES.lilac,
  HUE_PALETTES.rose,
  HUE_PALETTES.lemon,
  HUE_PALETTES.aqua,
  HUE_PALETTES.periwinkle,
  HUE_PALETTES.coral,
]

export interface TileTheme {
  id: TileTone
  cn: string
  code: string
  bg: string
  ink: string
  /** Foreground for fills painted with `ink` (inverse buttons, active chips). */
  onInk: string
  soft: string
  accent: string
  mutedBar: string
  track: string
  divider: string
  dark?: boolean
}

const pastelTile = (id: Hue, cn: string, code: string): TileTheme => ({
  id,
  cn,
  code,
  bg: glazeVar(`${id}-100`),
  ink: glazeVar(`${id}-900`),
  onInk: glazeVar('on-inverse'),
  soft: glazeVar(`${id}-700`),
  accent: glazeVar(`${id}-500`),
  mutedBar: glazeVar(`${id}-300`),
  track: alpha(glazeVar(`${id}-900`), 12),
  divider: alpha(glazeVar(`${id}-900`), 15),
})

/**
 * Deep tiles keep white ink in both themes: `<Tile>` scopes them with `.glaze-on-dark`,
 * which re-applies the light scales, so `n0` is white and `n900` is near-black inside.
 */
const deepTile = (id: DarkTone, cn: string, code: string, accent: string): TileTheme => ({
  id,
  cn,
  code,
  bg: glazeVar(id),
  ink: glazeVar('n0'),
  onInk: glazeVar('n900'),
  soft: glazeVar(`${id}-soft`),
  accent: glazeVar(accent),
  mutedBar: alpha(glazeVar('n0'), 24),
  track: alpha(glazeVar('n0'), 16),
  divider: alpha(glazeVar('n0'), 16),
  dark: true,
})

export const TILE_THEMES: Record<TileTone, TileTheme> = {
  white: {
    id: 'white',
    cn: 'White',
    code: 'N0',
    bg: glazeVar('n0'),
    ink: glazeVar('n900'),
    onInk: glazeVar('on-inverse'),
    soft: glazeVar('n700'),
    accent: glazeVar('accent-500'),
    mutedBar: glazeVar('track'),
    track: glazeVar('track'),
    divider: glazeVar('n50'),
  },
  sky: pastelTile('sky', 'Sky', 'Sky'),
  mint: pastelTile('mint', 'Mint', 'Mint'),
  peach: pastelTile('peach', 'Peach', 'Peach'),
  lilac: pastelTile('lilac', 'Lilac', 'Lilac'),
  rose: pastelTile('rose', 'Rose', 'Rose'),
  lemon: pastelTile('lemon', 'Lemon', 'Lemon'),
  aqua: pastelTile('aqua', 'Aqua', 'Aqua'),
  periwinkle: pastelTile('periwinkle', 'Periwinkle', 'Periwinkle'),
  coral: pastelTile('coral', 'Coral', 'Coral'),
  accent: pastelTile('accent', 'Accent', 'Accent'),
  'sky-dark': deepTile('sky-dark', 'Sky · Dark', 'Sky 900', 'sky-500'),
  'lilac-dark': deepTile('lilac-dark', 'Lilac · Dark', 'Lilac 900', 'lilac-300'),
  'aqua-dark': deepTile('aqua-dark', 'Aqua · Dark', 'Aqua 900', 'aqua-300'),
  ink: deepTile('ink', 'Ink', 'Ink', 'accent-300'),
}

/** Literal backgrounds of the 4 deep tiles per theme (mirrors `glaze.css`). */
export const DEEP_TILE_HEX: Record<ThemeMode, Record<DarkTone, string>> = {
  light: { 'sky-dark': '#033353', 'lilac-dark': '#44184B', 'aqua-dark': '#003934', ink: '#1B1F27' },
  dark: { 'sky-dark': '#084066', 'lilac-dark': '#53245A', 'aqua-dark': '#024742', ink: '#2A2F38' },
}

/** Page-level color restraint tiers for Bento grids. */
export type ColorMode = 'restrained' | 'harmonious' | 'expressive'

/** Curated multi-tone and monochrome Bento palette identifiers. */
export type BentoPaletteId =
  | 'monochrome-pro'
  | 'mineral-cool'
  | 'glaze-studio'
  | 'botanical'
  | 'warm-editorial'
  | 'pastel-bento'

/** Semantic role of a card inside a Bento grid when assigning a tile tone. */
export type BentoCardRole = 'hero' | 'dense' | 'highlight' | 'feature'

export interface BentoPalette {
  id: BentoPaletteId
  /** English display name */
  en: string
  /** Chinese display name */
  cn: string
  /** Color restraint tier: restrained (1 hue), harmonious (2–3 hues), or expressive (3–5 hues) */
  mode: ColorMode
  /** Recommended root accent hue */
  accent: PastelHue
  /** CSS class to apply on the page container or `<html>` */
  accentClass: `glaze-accent-${PastelHue}`
  /** Deep anchor tone for 1–2 hero cards */
  hero: DarkTone
  /** Coordinated pastel tile tones ordered from primary to secondary accent */
  tones: readonly TileTone[]
  /** Target percentage of `white` tiles across the page (0–100) */
  whiteShare: number
  /** Recommended product and page domains */
  useCase: string
}

/**
 * Curated Bento tile palettes combining Glaze's pastel and deep tones.
 * Pick one palette per page based on product tone instead of combining arbitrary hues:
 * - `restrained`: ~70% white, `accent` + deep anchor (finance, enterprise admin, ops)
 * - `harmonious`: ~55% white, 2–3 analogous hues + matching deep anchor (workspace, AI, analytics)
 * - `expressive`: ~35–40% white, 4–5 balanced pastel hues + deep anchor (personal OS, smart home, creator)
 */
export const BENTO_PALETTES: Record<BentoPaletteId, BentoPalette> = {
  'monochrome-pro': {
    id: 'monochrome-pro',
    en: 'Monochrome Pro',
    cn: 'Monochrome Pro',
    mode: 'restrained',
    accent: 'periwinkle',
    accentClass: 'glaze-accent-periwinkle',
    hero: 'ink',
    tones: ['accent'],
    whiteShare: 70,
    useCase: 'Finance terminals, enterprise admin consoles, cloud observability, audit and settings',
  },
  'mineral-cool': {
    id: 'mineral-cool',
    en: 'Mineral Cool',
    cn: 'Mineral Cool',
    mode: 'harmonious',
    accent: 'sky',
    accentClass: 'glaze-accent-sky',
    hero: 'sky-dark',
    tones: ['sky', 'aqua', 'periwinkle'],
    whiteShare: 55,
    useCase: 'DevOps consoles, homelab dashboards, analytics, technical productivity tools',
  },
  'glaze-studio': {
    id: 'glaze-studio',
    en: 'Glaze Studio',
    cn: 'Glaze Studio',
    mode: 'harmonious',
    accent: 'lilac',
    accentClass: 'glaze-accent-lilac',
    hero: 'lilac-dark',
    tones: ['lilac', 'periwinkle', 'sky', 'peach'],
    whiteShare: 55,
    useCase: 'AI studios, engineering workspaces, creative SaaS, product showcases',
  },
  botanical: {
    id: 'botanical',
    en: 'Botanical Living',
    cn: 'Botanical Living',
    mode: 'expressive',
    accent: 'aqua',
    accentClass: 'glaze-accent-aqua',
    hero: 'aqua-dark',
    tones: ['mint', 'aqua', 'lemon', 'peach'],
    whiteShare: 40,
    useCase: 'Smart home consoles, solar and energy monitoring, health and wellness dashboards',
  },
  'warm-editorial': {
    id: 'warm-editorial',
    en: 'Warm Editorial',
    cn: 'Warm Editorial',
    mode: 'expressive',
    accent: 'coral',
    accentClass: 'glaze-accent-coral',
    hero: 'ink',
    tones: ['peach', 'lemon', 'rose', 'coral'],
    whiteShare: 40,
    useCase: 'Creator hubs, social profiles, lifestyle apps, editorial landing pages',
  },
  'pastel-bento': {
    id: 'pastel-bento',
    en: 'Pastel Bento',
    cn: 'Pastel Bento',
    mode: 'expressive',
    accent: 'periwinkle',
    accentClass: 'glaze-accent-periwinkle',
    hero: 'ink',
    tones: ['sky', 'peach', 'mint', 'lilac', 'lemon'],
    whiteShare: 35,
    useCase: 'Personal life OS, multi-topic daily dashboards, expressive Bento portfolios',
  },
}

/** Curated Bento palettes in display order. */
export const BENTO_PALETTE_LIST: readonly BentoPalette[] = Object.values(BENTO_PALETTES)

/**
 * Picks a tile tone from a curated Bento palette by card role:
 * - `hero`: deep anchor tone (`ink` / `*-dark`)
 * - `dense`: `'white'` for tables, forms, long lists, and complex charts
 * - `highlight` / `feature`: cycles through the palette's coordinated pastel tones
 */
export function pickBentoTone(
  paletteId: BentoPaletteId,
  role: BentoCardRole,
  slotIndex = 0,
): TileTone {
  const p = BENTO_PALETTES[paletteId]
  if (role === 'dense') return 'white'
  if (role === 'hero') return p.hero
  return p.tones[Math.abs(slotIndex) % p.tones.length] ?? 'accent'
}

export type NeutralKey =
  | 'n0'
  | 'canvas'
  | 'n25'
  | 'n50'
  | 'n100'
  | 'n150'
  | 'n300'
  | 'n400'
  | 'n500'
  | 'n600'
  | 'n700'
  | 'n800'
  | 'n900'

/** `hex` / `darkHex` are the literal values per theme; `color` is the theme-aware reference. */
export const NEUTRALS = [
  { key: 'n0', name: 'N0', hex: '#FFFFFF', darkHex: '#171A20', color: 'var(--glaze-n0)', use: 'Cards, overlays' },
  { key: 'canvas', name: 'Canvas', hex: '#F7F8FB', darkHex: '#0D0F13', color: 'var(--glaze-canvas)', use: 'Page background' },
  { key: 'n25', name: 'N25', hex: '#F6F7F9', darkHex: '#1F2229', color: 'var(--glaze-n25)', use: 'Inner sections, form controls' },
  { key: 'n50', name: 'N50', hex: '#F1F2F5', darkHex: '#242830', color: 'var(--glaze-n50)', use: 'Pill tracks, secondary buttons' },
  { key: 'n100', name: 'N100', hex: '#E9EBEF', darkHex: '#2B3039', color: 'var(--glaze-n100)', use: 'Dividers, overlay borders' },
  { key: 'n150', name: 'N150', hex: '#E1E4E9', darkHex: '#323842', color: 'var(--glaze-n150)', use: 'List dividers' },
  { key: 'n300', name: 'N300', hex: '#CDD2DA', darkHex: '#464C58', color: 'var(--glaze-n300)', use: 'Connectors, disabled state' },
  { key: 'n400', name: 'N400', hex: '#A9B0BB', darkHex: '#5E6573', color: 'var(--glaze-n400)', use: 'Control borders, decorative icons' },
  { key: 'n500', name: 'N500', hex: '#7F8794', darkHex: '#7A8291', color: 'var(--glaze-n500)', use: 'Placeholders' },
  { key: 'n600', name: 'N600', hex: '#656C79', darkHex: '#969DAB', color: 'var(--glaze-n600)', use: 'Captions' },
  { key: 'n700', name: 'N700', hex: '#4D5460', darkHex: '#ACB3C0', color: 'var(--glaze-n700)', use: 'Labels' },
  { key: 'n800', name: 'N800', hex: '#323843', darkHex: '#CED3DC', color: 'var(--glaze-n800)', use: 'Secondary body text' },
  { key: 'n900', name: 'N900', hex: '#1B1F27', darkHex: '#EDEFF3', color: 'var(--glaze-n900)', use: 'Body text, numbers, primary buttons' },
] as const satisfies readonly {
  key: NeutralKey
  name: string
  hex: string
  darkHex: string
  color: string
  use: string
}[]

export const NEUTRAL_HEX: Record<ThemeMode, Record<NeutralKey, string>> = {
  light: Object.fromEntries(NEUTRALS.map((n) => [n.key, n.hex])) as Record<NeutralKey, string>,
  dark: Object.fromEntries(NEUTRALS.map((n) => [n.key, n.darkHex])) as Record<NeutralKey, string>,
}

const status = (name: string, label: string, base: string, hue: Hue) => ({
  name,
  label,
  dot: glazeVar(`${hue}-500`),
  base,
  bg50: glazeVar(`${hue}-50`),
  pillBg: glazeVar(`${hue}-100`),
  ink: glazeVar(`${hue}-700`),
})

export const SEMANTIC_TOKENS: Record<
  Status,
  {
    name: string
    label: string
    dot: string
    base: string
    bg50: string
    pillBg: string
    ink: string
  }
> = {
  normal: status('Normal', 'Normal', 'Mint 500', 'mint'),
  warning: status('Warning', 'Warning', 'Peach 500', 'peach'),
  error: status('Error', 'Error', 'Coral 500', 'coral'),
  info: status('Info', 'In progress', 'Sky 500', 'sky'),
  disabled: {
    name: 'Disabled',
    label: 'Disabled',
    dot: glazeVar('n300'),
    base: 'Neutral 300',
    bg50: glazeVar('n25'),
    pillBg: glazeVar('n50'),
    ink: glazeVar('n700'),
  },
}

export type MarketTrend = 'up' | 'down' | 'flat'

/**
 * Rise / fall colours for market data. Glaze follows the mainland-China convention:
 * red (coral) for rising, green (mint) for falling. Every finance card, block and page
 * reads these two maps, so swap `up` and `down` in both to get green-up / red-down.
 */
export const TREND_HUES: Record<Exclude<MarketTrend, 'flat'>, HuePalette> = {
  up: HUE_PALETTES.coral,
  down: HUE_PALETTES.mint,
}

/** Status token matching each trend, for `<StatusPill>` and `SEMANTIC_TOKENS` lookups. */
export const TREND_STATUS: Record<MarketTrend, Status> = {
  up: 'error',
  down: 'normal',
  flat: 'disabled',
}

/**
 * Theme-aware DataViz ramps. Because hue scales mirror in dark mode, sequential /
 * heatmap ramps always run from "close to the surface" to "most prominent".
 */
export const DATAVIZ_PALETTES = {
  /**
   * Default series order for every chart: the accent first, then its deep shade, a neutral,
   * its light shade. Other families only start at the fifth series, so one or two series
   * never turn a card into a rainbow.
   */
  series: [
    glazeVar('accent-500'),
    glazeVar('accent-700'),
    glazeVar('n400'),
    glazeVar('accent-300'),
    glazeVar('aqua-500'),
    glazeVar('peach-500'),
    glazeVar('rose-500'),
    glazeVar('sky-500'),
    glazeVar('mint-500'),
    glazeVar('lilac-500'),
    glazeVar('lemon-500'),
  ],
  /** Unrelated categories that need a colour each (pass as explicit series colours). */
  categorical: [
    glazeVar('periwinkle-500'),
    glazeVar('aqua-500'),
    glazeVar('peach-500'),
    glazeVar('rose-500'),
    glazeVar('sky-500'),
    glazeVar('mint-500'),
    glazeVar('lilac-500'),
    glazeVar('lemon-500'),
  ],
  sequential: [
    glazeVar('accent-100'),
    glazeVar('accent-300'),
    glazeVar('accent-500'),
    glazeVar('accent-700'),
    glazeVar('accent-900'),
  ],
  diverging: [
    glazeVar('coral-700'),
    glazeVar('coral-500'),
    glazeVar('coral-300'),
    glazeVar('n50'),
    glazeVar('aqua-300'),
    glazeVar('aqua-500'),
    glazeVar('aqua-700'),
  ],
  heatmapLevels: [
    glazeVar('n50'),
    glazeVar('accent-100'),
    glazeVar('accent-300'),
    glazeVar('accent-500'),
    glazeVar('accent-700'),
  ],
} as const

export const RADII_TOKENS = [
  { px: 24, label: 'Cards / Dialog / Drawer', bg: 'var(--glaze-accent-100)', size: 96 },
  { px: 16, label: 'Overlays (Menu / Select / Popover)', bg: 'var(--glaze-n100)', size: 84 },
  { px: 14, label: 'Inner blocks (Textarea / Fieldset / Accordion)', bg: 'var(--glaze-n100)', size: 74 },
  { px: 10, label: 'List rows, slider tracks', bg: 'var(--glaze-n100)', size: 56 },
  { px: 8, label: 'Menu items, icon backgrounds', bg: 'var(--glaze-n100)', size: 40 },
  { px: 999, label: 'Single-line controls (Button / Input / Select / Tabs)', bg: 'var(--glaze-n100)', size: 72, height: 26, displayLabel: 'Pill' },
] as const

export const SPACING_TOKENS = [
  { v: 4, use: 'Icon to text' },
  { v: 8, use: 'Between tags' },
  { v: 12, use: 'List rows' },
  { v: 16, use: 'Grid gap' },
  { v: 20, use: 'Inner section padding' },
  { v: 24, use: 'Card padding' },
  { v: 32, use: 'Between sections' },
  { v: 48, use: 'Page regions' },
] as const

export const FONT_STACK_ROLES = [
  {
    role: 'Headings & numbers',
    token: '--font-display',
    family: 'IBM Plex Sans + Noto Sans SC',
    weights: '600 (headings) · 700 (large numbers)',
  },
  {
    role: 'Body & controls',
    token: '--font-sans',
    family: 'IBM Plex Sans + Noto Sans SC',
    weights: '400 (body) · 500 (labels and controls) · 600 (titles)',
  },
  {
    role: 'Code & monospace',
    token: '--font-mono',
    family: 'IBM Plex Mono + Noto Sans SC',
    weights: '400 / 500 / 600 · italic comments',
  },
] as const

export const TYPOGRAPHY_SCALE = [
  {
    name: 'Number XL',
    sample: '1,284',
    family: 'var(--font-display)',
    size: '60px',
    lh: '60px',
    weight: 700,
    ls: '-0.025em',
    color: 'var(--glaze-n900)',
    spec: 'text-6xl · 700 · 60 / 60',
  },
  {
    name: 'Number L',
    sample: '72%',
    family: 'var(--font-display)',
    size: '48px',
    lh: '48px',
    weight: 700,
    ls: '-0.025em',
    color: 'var(--glaze-n900)',
    spec: 'text-5xl · 700 · 48 / 48',
  },
  {
    name: 'Number M',
    sample: '36.5',
    family: 'var(--font-display)',
    size: '30px',
    lh: '36px',
    weight: 700,
    ls: '-0.025em',
    color: 'var(--glaze-n900)',
    spec: 'text-3xl · 700 · 30 / 36',
  },
  {
    name: 'Page title',
    sample: 'Page title Overview',
    family: 'var(--font-display)',
    size: '36px',
    lh: '40px',
    weight: 600,
    ls: '-0.025em',
    color: 'var(--glaze-n900)',
    spec: 'text-4xl · 600 · 36 / 40',
  },
  {
    name: 'Card title',
    sample: 'Card title API status',
    family: 'var(--font-display)',
    size: '20px',
    lh: '28px',
    weight: 600,
    ls: '0',
    color: 'var(--glaze-n900)',
    spec: 'text-xl · 600 · 20 / 28',
  },
  {
    name: 'Subtitle',
    sample: 'Subtitle SLA overview',
    family: 'var(--font-sans)',
    size: '16px',
    lh: '24px',
    weight: 600,
    ls: '0',
    color: 'var(--glaze-n900)',
    spec: 'text-base · 600 · 16 / 24',
  },
  {
    name: 'Body & controls',
    sample: 'Handled 128 requests this week, 42 ms average response.',
    family: 'var(--font-sans)',
    size: '14px',
    lh: '20px',
    weight: 400,
    ls: '0',
    color: 'var(--glaze-n900)',
    spec: 'text-sm · 400 · 14 / 20',
  },
  {
    name: 'Label',
    sample: 'Requests today · P95',
    family: 'var(--font-sans)',
    size: '14px',
    lh: '20px',
    weight: 500,
    ls: '0',
    color: 'var(--glaze-n700)',
    spec: 'text-sm · 500 · 14 / 20',
  },
  {
    name: 'Caption',
    sample: 'Updated 12:30 · 3 nodes online',
    family: 'var(--font-sans)',
    size: '12px',
    lh: '16px',
    weight: 400,
    ls: '0',
    color: 'var(--glaze-n600)',
    spec: 'text-xs · 400 · 12 / 16',
  },
  {
    name: 'Badge',
    sample: 'NEW · ⌘K · 99+',
    family: 'var(--font-sans)',
    size: '11px',
    lh: '14px',
    weight: 500,
    ls: '0',
    color: 'var(--glaze-n700)',
    spec: 'text-2xs · 500 · 11 / 14',
  },
] as const
