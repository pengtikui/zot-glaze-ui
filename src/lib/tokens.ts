/**
 * Design System Tokens
 * 9 Pastel Hue Families × 6 Shades + 4 Dark Accent Tiles + 11 Neutrals + 5 Semantic + DataViz
 *
 * Theme-aware by construction: every color exported for component use is a CSS
 * `var(--glaze-*)` reference defined in `glaze.css`, so light / dark switching is a
 * pure CSS concern (toggle `.dark` on <html>) — no re-render, no flash, SSR-safe.
 * Need the literal hex (swatches, <canvas>, exports)? Use `HUE_HEX` / `NEUTRAL_HEX`.
 */

export type Hue =
  | 'sky'
  | 'mint'
  | 'peach'
  | 'lilac'
  | 'rose'
  | 'lemon'
  | 'aqua'
  | 'periwinkle'
  | 'coral'

export type DarkTone = 'sky-dark' | 'lilac-dark' | 'aqua-dark' | 'ink'

export type TileTone = 'white' | Hue | DarkTone

export type Status = 'normal' | 'warning' | 'error' | 'info' | 'disabled'

export type TileSize = 's' | 'w' | 't' | 'l' | 'f'

export type HueStep = 50 | 100 | 300 | 500 | 700 | 900

export type ThemeMode = 'light' | 'dark'

export interface HuePalette {
  id: Hue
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
export const HUE_HEX: Record<ThemeMode, Record<Hue, HueScale>> = {
  light: {
    sky: scale('#EEF7FD', '#DDF0FB', '#A9D6F3', '#4A9BD8', '#24557F', '#123A5C'),
    mint: scale('#F1FAEC', '#E2F5DA', '#B2DE9F', '#49A851', '#2F6B28', '#173F12'),
    peach: scale('#FEF6EA', '#FBEBD4', '#F5C995', '#E3A33B', '#8A4B12', '#4D2306'),
    lilac: scale('#FAF1FB', '#F4E3F6', '#DDB4E2', '#A970D6', '#6A2D70', '#42104A'),
    rose: scale('#FDF1F4', '#FBE3E8', '#F2AEBE', '#E0607E', '#8C2440', '#561228'),
    lemon: scale('#FEFBEA', '#FBF3C9', '#F2DE7C', '#D4B21E', '#6E5A06', '#3E3200'),
    aqua: scale('#EDF9F8', '#D5F2EF', '#93DAD3', '#2FA79B', '#17625B', '#0B3D38'),
    periwinkle: scale('#F3F4FE', '#E4E6FD', '#B5BAF6', '#7B80EA', '#4A4FB8', '#262B7A'),
    coral: scale('#FEF2EE', '#FDE5DC', '#F7B39C', '#E5603B', '#A6360F', '#5E1E0A'),
  },
  dark: {
    sky: scale('#162431', '#1D3246', '#365E82', '#4A9BD8', '#A9D6F3', '#DDF0FB'),
    mint: scale('#192717', '#21371E', '#3A6834', '#49A851', '#B2DE9F', '#E2F5DA'),
    peach: scale('#2F1E15', '#42291B', '#814C21', '#E3A33B', '#F5C995', '#FBEBD4'),
    lilac: scale('#2B1D2D', '#3D2740', '#754779', '#A970D6', '#DDB4E2', '#F4E3F6'),
    rose: scale('#321B20', '#46252C', '#87424F', '#E0607E', '#F2AEBE', '#FBE3E8'),
    lemon: scale('#272313', '#373018', '#6A5A1E', '#D4B21E', '#F2DE7C', '#FBF3C9'),
    aqua: scale('#172624', '#1D3632', '#2D6660', '#2FA79B', '#93DAD3', '#D5F2EF'),
    periwinkle: scale('#1D2134', '#282E4B', '#4D558F', '#7B80EA', '#B5BAF6', '#E4E6FD'),
    coral: scale('#321C16', '#47261D', '#874632', '#E5603B', '#F7B39C', '#FDE5DC'),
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

const palette = (id: Hue, cn: string, en: string): HuePalette => ({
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

export const HUE_PALETTES: Record<Hue, HuePalette> = {
  sky: palette('sky', '天蓝', 'Sky'),
  mint: palette('mint', '薄荷', 'Mint'),
  peach: palette('peach', '杏桃', 'Peach'),
  lilac: palette('lilac', '丁香', 'Lilac'),
  rose: palette('rose', '玫瑰', 'Rose'),
  lemon: palette('lemon', '柠檬', 'Lemon'),
  aqua: palette('aqua', '湖水', 'Aqua'),
  periwinkle: palette('periwinkle', '长春花', 'Periwinkle'),
  coral: palette('coral', '珊瑚', 'Coral'),
}

export const HUE_LIST: HuePalette[] = [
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
    cn: '纯白',
    code: 'N0',
    bg: glazeVar('n0'),
    ink: glazeVar('n900'),
    onInk: glazeVar('on-inverse'),
    soft: glazeVar('n700'),
    accent: glazeVar('periwinkle-500'),
    mutedBar: glazeVar('track'),
    track: glazeVar('track'),
    divider: glazeVar('n50'),
  },
  sky: pastelTile('sky', '天蓝', 'Sky'),
  mint: pastelTile('mint', '薄荷', 'Mint'),
  peach: pastelTile('peach', '杏桃', 'Peach'),
  lilac: pastelTile('lilac', '丁香', 'Lilac'),
  rose: pastelTile('rose', '玫瑰', 'Rose'),
  lemon: pastelTile('lemon', '柠檬', 'Lemon'),
  aqua: pastelTile('aqua', '湖水', 'Aqua'),
  periwinkle: pastelTile('periwinkle', '长春花', 'Periwinkle'),
  coral: pastelTile('coral', '珊瑚', 'Coral'),
  'sky-dark': deepTile('sky-dark', '天蓝 · 深', 'Sky 900', 'sky-500'),
  'lilac-dark': deepTile('lilac-dark', '丁香 · 深', 'Lilac 900', 'lilac-300'),
  'aqua-dark': deepTile('aqua-dark', '湖水 · 深', 'Aqua 900', 'aqua-300'),
  ink: deepTile('ink', '墨色', 'Ink', 'periwinkle-300'),
}

/** Literal backgrounds of the 4 deep tiles per theme (mirrors `glaze.css`). */
export const DEEP_TILE_HEX: Record<ThemeMode, Record<DarkTone, string>> = {
  light: { 'sky-dark': '#123A5C', 'lilac-dark': '#42104A', 'aqua-dark': '#0B3D38', ink: '#1B1F27' },
  dark: { 'sky-dark': '#15446B', 'lilac-dark': '#4E1757', 'aqua-dark': '#0E4943', ink: '#2B303B' },
}

export type NeutralKey =
  | 'n0'
  | 'canvas'
  | 'n25'
  | 'n50'
  | 'n100'
  | 'n150'
  | 'n300'
  | 'n500'
  | 'n600'
  | 'n700'
  | 'n900'

/** `hex` / `darkHex` are the literal values per theme; `color` is the theme-aware reference. */
export const NEUTRALS = [
  { key: 'n0', name: 'N0', hex: '#FFFFFF', darkHex: '#181B21', color: 'var(--glaze-n0)', use: '卡片、浮层' },
  { key: 'canvas', name: 'Canvas', hex: '#F2F4F8', darkHex: '#0D0F13', color: 'var(--glaze-canvas)', use: '页面背景' },
  { key: 'n25', name: 'N25', hex: '#F6F7F9', darkHex: '#20242C', color: 'var(--glaze-n25)', use: '内嵌区块、表单控件' },
  { key: 'n50', name: 'N50', hex: '#F2F3F5', darkHex: '#262A33', color: 'var(--glaze-n50)', use: '胶囊轨道、次级按钮' },
  { key: 'n100', name: 'N100', hex: '#E8EBF0', darkHex: '#2F3540', color: 'var(--glaze-n100)', use: '分隔线、浮层描边' },
  { key: 'n150', name: 'N150', hex: '#EEF0F3', darkHex: '#292E37', color: 'var(--glaze-n150)', use: '列表分隔线' },
  { key: 'n300', name: 'N300', hex: '#CDD3DD', darkHex: '#444B58', color: 'var(--glaze-n300)', use: '连接线、禁用态' },
  { key: 'n500', name: 'N500', hex: '#8A90A0', darkHex: '#7A8292', color: 'var(--glaze-n500)', use: '占位符、装饰图标' },
  { key: 'n600', name: 'N600', hex: '#6B7280', darkHex: '#959CAB', color: 'var(--glaze-n600)', use: '说明文字' },
  { key: 'n700', name: 'N700', hex: '#5B6170', darkHex: '#A9B0BD', color: 'var(--glaze-n700)', use: '标签文字' },
  { key: 'n900', name: 'N900', hex: '#1B1F27', darkHex: '#EDEFF3', color: 'var(--glaze-n900)', use: '正文、数字、主按钮' },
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
  normal: status('正常', '正常', '薄荷 500', 'mint'),
  warning: status('注意', '注意', '杏桃 500', 'peach'),
  error: status('异常', '异常', '珊瑚 500', 'coral'),
  info: status('信息', '进行中', '天蓝 500', 'sky'),
  disabled: {
    name: '停用',
    label: '已停用',
    dot: glazeVar('n300'),
    base: '中性 300',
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
    glazeVar('periwinkle-100'),
    glazeVar('periwinkle-300'),
    glazeVar('periwinkle-500'),
    glazeVar('periwinkle-700'),
    glazeVar('periwinkle-900'),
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
    glazeVar('periwinkle-100'),
    glazeVar('periwinkle-300'),
    glazeVar('periwinkle-500'),
    glazeVar('periwinkle-700'),
  ],
} as const

export const RADII_TOKENS = [
  { px: 28, label: '卡片 / Dialog / Drawer', bg: 'var(--glaze-sky-100)', size: 96 },
  { px: 20, label: '浮层（Menu / Select / Popover）', bg: 'var(--glaze-periwinkle-100)', size: 84 },
  { px: 18, label: '内嵌块（Textarea / Fieldset / Accordion）', bg: 'var(--glaze-lilac-100)', size: 74 },
  { px: 14, label: '应用图标、菜单项', bg: 'var(--glaze-aqua-100)', size: 56 },
  { px: 10, label: '图标底色', bg: 'var(--glaze-lemon-100)', size: 40 },
  { px: 999, label: '单行控件（Button / Input / Select / Tabs）', bg: 'var(--glaze-n100)', size: 72, height: 26, displayLabel: '胶囊' },
] as const

export const SPACING_TOKENS = [
  { v: 4, use: '图标与文字' },
  { v: 8, use: '标签之间' },
  { v: 12, use: '列表行距' },
  { v: 16, use: '网格间隙' },
  { v: 20, use: '内嵌区块内边距' },
  { v: 24, use: '卡片内边距' },
  { v: 32, use: '区块之间' },
  { v: 48, use: '页面分区' },
] as const

export const TYPOGRAPHY_SCALE = [
  {
    name: '数字 XL',
    sample: '1,284',
    family: "'Plus Jakarta Sans', 'Noto Sans SC', sans-serif",
    size: '68px',
    lh: '68px',
    weight: 800,
    ls: '-0.03em',
    color: 'var(--glaze-n900)',
    spec: 'Jakarta 800 · 68 / 68 · 字距 -3%',
  },
  {
    name: '数字 L',
    sample: '72%',
    family: "'Plus Jakarta Sans', 'Noto Sans SC', sans-serif",
    size: '48px',
    lh: '50px',
    weight: 800,
    ls: '-0.03em',
    color: 'var(--glaze-n900)',
    spec: 'Jakarta 800 · 48 / 50',
  },
  {
    name: '数字 M',
    sample: '36.5',
    family: "'Plus Jakarta Sans', 'Noto Sans SC', sans-serif",
    size: '32px',
    lh: '36px',
    weight: 800,
    ls: '-0.02em',
    color: 'var(--glaze-n900)',
    spec: 'Jakarta 800 · 32 / 36',
  },
  {
    name: '页面标题',
    sample: '页面标题',
    family: "'Plus Jakarta Sans', 'Noto Sans SC', sans-serif",
    size: '38px',
    lh: '46px',
    weight: 800,
    ls: '-0.02em',
    color: 'var(--glaze-sky-900)',
    spec: 'Jakarta / 思源黑体 800 · 38 / 46',
  },
  {
    name: '卡片标题',
    sample: '卡片标题',
    family: "'Plus Jakarta Sans', 'Noto Sans SC', sans-serif",
    size: '22px',
    lh: '28px',
    weight: 800,
    ls: '0',
    color: 'var(--glaze-n900)',
    spec: 'Jakarta / 思源黑体 800 · 22 / 28',
  },
  {
    name: '小标题',
    sample: '小标题',
    family: "'Inter', 'Noto Sans SC', sans-serif",
    size: '17px',
    lh: '24px',
    weight: 700,
    ls: '0',
    color: 'var(--glaze-n900)',
    spec: 'Inter / 思源黑体 700 · 17 / 24',
  },
  {
    name: '正文',
    sample: '本周共处理 128 个请求，平均响应 42 毫秒。',
    family: "'Inter', 'Noto Sans SC', sans-serif",
    size: '15px',
    lh: '24px',
    weight: 400,
    ls: '0',
    color: 'var(--glaze-n900)',
    spec: '400 · 15 / 24',
  },
  {
    name: '标签',
    sample: '今日请求',
    family: "'Inter', 'Noto Sans SC', sans-serif",
    size: '14px',
    lh: '20px',
    weight: 500,
    ls: '0',
    color: 'var(--glaze-n700)',
    spec: '500 · 14 / 20',
  },
  {
    name: '说明',
    sample: '12:30 更新',
    family: "'Inter', 'Noto Sans SC', sans-serif",
    size: '12px',
    lh: '16px',
    weight: 400,
    ls: '0',
    color: 'var(--glaze-n600)',
    spec: '400 · 12 / 16 · 最小字号',
  },
] as const
