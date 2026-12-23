export type ThemePresetId = 'christmas' | 'valentines' | 'new-year' | 'teachers-day'

export type ThemeEmoji = { wheel: string; pointer: string; falling: string; prize: string }

export type Theme = {
  preset: ThemePresetId
  emoji: ThemeEmoji
  hostName: string
  claimTemplate: string
  signOff: string
  footer: string
}

export type ThemeColors = {
  brand: string
  brandStrong: string
  ink: string
  muted: string
  soft: string
  line: string
  bgA: string
  bgB: string
  bgC: string
  overlay: string
  wheel: [string, string, string, string]
  wheelText: [string, string]
  bulbA: string
  bulbB: string
}

export type ThemeFonts = { display: string; body: string }

export type ThemePreset = {
  id: ThemePresetId
  label: string
  colors: ThemeColors
  fonts: ThemeFonts
  lights: boolean
  emoji: ThemeEmoji
  hostName: string
  claimTemplate: string
  signOff: string
  footer: string
}

export type ResolvedTheme = Theme & {
  label: string
  colors: ThemeColors
  fonts: ThemeFonts
  lights: boolean
}

export type PaymentStatus = 'none' | 'unpaid' | 'partial' | 'paid'

export type PaymentSummary = { total: number; paid: number; remaining: number; status: PaymentStatus }

export type ClaimData = {
  host: string
  name: string
  amount: string | number
  title: string
  method: string
  methodLine: string
  emoji: string
}

export const THEME_LIMITS = {
  emoji: 16,
  hostName: 40,
  claimTemplate: 500,
  signOff: 80,
  footer: 80
} as const

export const THEME_PLACEHOLDERS = ['{host}', '{name}', '{amount}', '{title}', '{method}', '{methodLine}', '{emoji}'] as const

export const THEME_PRESETS: Record<ThemePresetId, ThemePreset> = {
  christmas: {
    id: 'christmas',
    label: 'Christmas (Pink)',
    colors: {
      brand: '#c92063',
      brandStrong: '#8a0f42',
      ink: '#6d0c35',
      muted: '#a34d70',
      soft: '#ffe4ee',
      line: '#ffd1e0',
      bgA: '#fff0f5',
      bgB: '#ffb6cf',
      bgC: '#f48fb1',
      overlay: '#5a0a2ccc',
      wheel: ['#e8467c', '#ffd1e0', '#b81e5b', '#fff5f8'],
      wheelText: ['#fff', '#8a0f42'],
      bulbA: '#ff4f8b',
      bulbB: '#fff3a8'
    },
    fonts: {
      display: "'Mountains of Christmas', cursive",
      body: 'Quicksand, sans-serif'
    },
    lights: true,
    emoji: { wheel: '🎄', pointer: '🔻', falling: '❄️', prize: '🎁' },
    hostName: 'Kim',
    claimTemplate: `Hi {host}! 🎄 I won ₱{amount} in the {title}!
Name: {name}
Receive via: {method}
{methodLine}
Thank you so much and warm regards! 💗`,
    signOff: 'Warm regards, K&N 💗',
    footer: '🎀 Hosted by K&N 🎀'
  },
  valentines: {
    id: 'valentines',
    label: "Valentine's",
    colors: {
      brand: '#d61f4c',
      brandStrong: '#8f0f33',
      ink: '#5a1024',
      muted: '#a3546c',
      soft: '#ffe4ea',
      line: '#ffc2d1',
      bgA: '#fff1f4',
      bgB: '#ffb3c6',
      bgC: '#f28ca8',
      overlay: '#4a0a1fd9',
      wheel: ['#e6395f', '#ffd6e0', '#b3123c', '#fff5f8'],
      wheelText: ['#fff', '#9e1238'],
      bulbA: '#ff6f91',
      bulbB: '#ffe3ea'
    },
    fonts: {
      display: "'Great Vibes', cursive",
      body: 'Quicksand, sans-serif'
    },
    lights: false,
    emoji: { wheel: '💝', pointer: '💘', falling: '💗', prize: '🎁' },
    hostName: 'Kim',
    claimTemplate: `Hi {host}! 💗 I won ₱{amount} in the {title}!
Name: {name}
Receive via: {method}
{methodLine}
Thank you so much and happy Valentine's Day! 💕`,
    signOff: 'With love, K&N 💗',
    footer: '💌 Hosted by K&N 💌'
  },
  'new-year': {
    id: 'new-year',
    label: 'New Year',
    colors: {
      brand: '#8a6a12',
      brandStrong: '#14224f',
      ink: '#1b2440',
      muted: '#5b6480',
      soft: '#fff4d6',
      line: '#f0d99a',
      bgA: '#fffaf0',
      bgB: '#ffd98a',
      bgC: '#e6b84d',
      overlay: '#0a1230d9',
      wheel: ['#8a6a12', '#ffe9a8', '#14224f', '#fff8e1'],
      wheelText: ['#fff', '#14224f'],
      bulbA: '#ffd166',
      bulbB: '#fff3c4'
    },
    fonts: {
      display: "'Playfair Display', serif",
      body: 'Quicksand, sans-serif'
    },
    lights: true,
    emoji: { wheel: '🎊', pointer: '🔻', falling: '🎉', prize: '🎁' },
    hostName: 'Kim',
    claimTemplate: `Hi {host}! 🎉 I won ₱{amount} in the {title}!
Name: {name}
Receive via: {method}
{methodLine}
Thank you so much and Happy New Year! 🥂`,
    signOff: 'Cheers, K&N 🥂',
    footer: '✨ Hosted by K&N ✨'
  },
  'teachers-day': {
    id: 'teachers-day',
    label: "Teachers' Day",
    colors: {
      brand: '#2f7d4f',
      brandStrong: '#1d4d32',
      ink: '#1f3a2b',
      muted: '#4f7561',
      soft: '#e8f6ec',
      line: '#bfe3c9',
      bgA: '#f4fbf5',
      bgB: '#bfe6c8',
      bgC: '#8fce9f',
      overlay: '#12301fd9',
      wheel: ['#3d8b5c', '#d9f2df', '#1f5c3a', '#f5fbf6'],
      wheelText: ['#fff', '#1d4d32'],
      bulbA: '#ffb703',
      bulbB: '#fff3c4'
    },
    fonts: {
      display: "'Merriweather', serif",
      body: 'Quicksand, sans-serif'
    },
    lights: false,
    emoji: { wheel: '📚', pointer: '🔻', falling: '🍎', prize: '🎓' },
    hostName: 'Kim',
    claimTemplate: `Hi {host}! 🍎 I won ₱{amount} in the {title}!
Name: {name}
Receive via: {method}
{methodLine}
Thank you so much and Happy Teachers' Day! 📚`,
    signOff: 'With gratitude, K&N 🍎',
    footer: '🍎 Hosted by K&N 🍎'
  }
}

export const DEFAULT_THEME: Theme = {
  preset: 'christmas',
  emoji: { ...THEME_PRESETS.christmas.emoji },
  hostName: THEME_PRESETS.christmas.hostName,
  claimTemplate: THEME_PRESETS.christmas.claimTemplate,
  signOff: THEME_PRESETS.christmas.signOff,
  footer: THEME_PRESETS.christmas.footer
}

export const isThemePresetId = (value: unknown): value is ThemePresetId =>
  typeof value === 'string' && Object.prototype.hasOwnProperty.call(THEME_PRESETS, value)

export const normalizeTheme = (input: unknown): Theme => {
  const raw = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>
  const presetId: ThemePresetId = isThemePresetId(raw.preset) ? raw.preset : 'christmas'
  const preset = THEME_PRESETS[presetId]
  const rawEmoji = (raw.emoji && typeof raw.emoji === 'object' ? raw.emoji : {}) as Record<string, unknown>
  const emojiValue = (key: keyof ThemeEmoji) => {
    const value = rawEmoji[key]
    if (typeof value !== 'string') return preset.emoji[key]
    return value.trim() || preset.emoji[key]
  }
  const copyValue = (key: 'hostName' | 'claimTemplate' | 'signOff') => {
    const value = raw[key]
    if (typeof value !== 'string') return preset[key]
    return value.trim() || preset[key]
  }
  return {
    preset: presetId,
    emoji: {
      wheel: emojiValue('wheel'),
      pointer: emojiValue('pointer'),
      falling: emojiValue('falling'),
      prize: emojiValue('prize')
    },
    hostName: copyValue('hostName'),
    claimTemplate: copyValue('claimTemplate'),
    signOff: copyValue('signOff'),
    footer: typeof raw.footer === 'string' ? raw.footer.trim() : preset.footer
  }
}

export const resolveTheme = (theme: unknown): ResolvedTheme => {
  const normalized = normalizeTheme(theme)
  const preset = THEME_PRESETS[normalized.preset]
  return {
    ...normalized,
    label: preset.label,
    colors: preset.colors,
    fonts: preset.fonts,
    lights: preset.lights
  }
}

export const themeCssVars = (theme: unknown): Record<string, string> => {
  const { colors, fonts } = resolveTheme(theme)
  return {
    '--brand': colors.brand,
    '--brand-strong': colors.brandStrong,
    '--ink': colors.ink,
    '--muted': colors.muted,
    '--soft': colors.soft,
    '--line': colors.line,
    '--bg-a': colors.bgA,
    '--bg-b': colors.bgB,
    '--bg-c': colors.bgC,
    '--overlay': colors.overlay,
    '--bulb-a': colors.bulbA,
    '--bulb-b': colors.bulbB,
    '--display-font': fonts.display,
    '--body-font': fonts.body
  }
}

export const themeStyleString = (theme: unknown): string =>
  Object.entries(themeCssVars(theme)).map(([key, value]) => `${key}:${value}`).join(';')

export const renderClaim = (template: string, data: Partial<ClaimData>): string => {
  const values: Record<string, string> = {
    host: String(data.host ?? ''),
    name: String(data.name ?? ''),
    amount: String(data.amount ?? ''),
    title: String(data.title ?? ''),
    method: String(data.method ?? ''),
    methodLine: String(data.methodLine ?? ''),
    emoji: String(data.emoji ?? '')
  }
  return String(template ?? '').replace(/\{(\w+)\}/g, (match, key: string) =>
    Object.prototype.hasOwnProperty.call(values, key) ? values[key]! : match
  )
}

export const paymentSummary = (wins: unknown, paidAmount: unknown): PaymentSummary => {
  const list = Array.isArray(wins) ? wins : []
  const total = list.reduce((sum: number, value) => sum + (Number(value) || 0), 0)
  const rawPaid = Number(paidAmount)
  const paid = Math.max(0, Number.isFinite(rawPaid) ? rawPaid : 0)
  if (!total) return { total, paid, remaining: 0, status: 'none' }
  if (paid >= total) return { total, paid, remaining: 0, status: 'paid' }
  if (paid > 0) return { total, paid, remaining: total - paid, status: 'partial' }
  return { total, paid, remaining: total, status: 'unpaid' }
}
