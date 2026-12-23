import { randomUUID } from 'node:crypto'
import { isThemePresetId, normalizeTheme, THEME_LIMITS, type ThemeEmoji } from '#shared/utils/theme'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'no-store')
  const body = await readBody(event)
  const secret = process.env.ADMIN_PASSWORD
  if (!secret || body.password !== secret) throw createError({ statusCode: 401, statusMessage: 'Wrong password' })

  if (body.action === 'list') return { ...(await read()), storage: storageInfo() }
  const state = await mutate((s) => {
    if (body.action === 'add') {
      const name = String(body.name || '').trim()
      const spins = Math.floor(Number(body.spins))
      if (!name || !(spins > 0)) throw createError({ statusCode: 400, statusMessage: 'Enter a name and spins' })
      s.players[randomUUID().slice(0, 13)] = { name, spins, wins: [], paidAmount: 0 }
    }
    if (body.action === 'remove') delete s.players[body.id]
    if (body.action === 'spins') {
      const player = s.players[String(body.id)]
      if (!player) throw createError({ statusCode: 404, statusMessage: 'Player not found' })
      const delta = Math.floor(Number(body.delta))
      if (!Number.isFinite(delta) || !delta) throw createError({ statusCode: 400, statusMessage: 'Enter a spin amount' })
      player.spins = Math.max(0, (Number(player.spins) || 0) + delta)
    }
    if (body.action === 'paid') {
      const player = s.players[String(body.id)]
      if (!player) throw createError({ statusCode: 404, statusMessage: 'Player not found' })
      if (typeof body.paid !== 'boolean') throw createError({ statusCode: 400, statusMessage: 'Invalid paid value' })
      if (body.paid) {
        const total = (player.wins ?? []).reduce((a, b) => a + (Number(b) || 0), 0)
        if (!total) throw createError({ statusCode: 400, statusMessage: 'No prizes to pay yet' })
        player.paidAmount = total
      } else {
        player.paidAmount = 0
      }
    }
    if (body.action === 'paidAmount') {
      const player = s.players[String(body.id)]
      if (!player) throw createError({ statusCode: 404, statusMessage: 'Player not found' })
      const total = (player.wins ?? []).reduce((a, b) => a + (Number(b) || 0), 0)
      if (!total) throw createError({ statusCode: 400, statusMessage: 'No prizes to pay yet' })
      const rawAmount = body.amount
      const amount = typeof rawAmount === 'number'
        ? rawAmount
        : typeof rawAmount === 'string' && rawAmount.trim() !== '' ? Number(rawAmount.trim()) : NaN
      if (!Number.isFinite(amount) || amount < 0) throw createError({ statusCode: 400, statusMessage: 'Enter a valid amount paid' })
      if (amount > total) throw createError({ statusCode: 400, statusMessage: `Amount cannot exceed ₱${total}` })
      player.paidAmount = amount
    }
    if (body.action === 'theme') {
      const input = body.theme
      if (!input || typeof input !== 'object' || Array.isArray(input)) throw createError({ statusCode: 400, statusMessage: 'Invalid theme' })
      if (!isThemePresetId(input.preset)) throw createError({ statusCode: 400, statusMessage: 'Choose a valid theme preset' })
      const rawEmoji = input.emoji
      if (!rawEmoji || typeof rawEmoji !== 'object' || Array.isArray(rawEmoji)) throw createError({ statusCode: 400, statusMessage: 'Enter all four theme emoji' })
      const emoji = {} as ThemeEmoji
      for (const key of ['wheel', 'pointer', 'falling', 'prize'] as const) {
        const value = typeof rawEmoji[key] === 'string' ? rawEmoji[key].trim() : ''
        if (!value) throw createError({ statusCode: 400, statusMessage: 'Enter all four theme emoji' })
        if (value.length > THEME_LIMITS.emoji) throw createError({ statusCode: 400, statusMessage: `Each emoji must be ${THEME_LIMITS.emoji} characters or fewer` })
        emoji[key] = value
      }
      const hostName = typeof input.hostName === 'string' ? input.hostName.trim() : ''
      if (!hostName) throw createError({ statusCode: 400, statusMessage: 'Enter a host name' })
      if (hostName.length > THEME_LIMITS.hostName) throw createError({ statusCode: 400, statusMessage: `Host name must be ${THEME_LIMITS.hostName} characters or fewer` })
      const claimTemplate = typeof input.claimTemplate === 'string' ? input.claimTemplate.trim() : ''
      if (!claimTemplate) throw createError({ statusCode: 400, statusMessage: 'Enter a claim message' })
      if (claimTemplate.length > THEME_LIMITS.claimTemplate) throw createError({ statusCode: 400, statusMessage: `Claim message must be ${THEME_LIMITS.claimTemplate} characters or fewer` })
      const signOff = typeof input.signOff === 'string' ? input.signOff.trim() : ''
      if (!signOff) throw createError({ statusCode: 400, statusMessage: 'Enter a sign-off' })
      if (signOff.length > THEME_LIMITS.signOff) throw createError({ statusCode: 400, statusMessage: `Sign-off must be ${THEME_LIMITS.signOff} characters or fewer` })
      const footer = typeof input.footer === 'string' ? input.footer.trim() : ''
      if (footer.length > THEME_LIMITS.footer) throw createError({ statusCode: 400, statusMessage: `Footer must be ${THEME_LIMITS.footer} characters or fewer` })
      s.theme = normalizeTheme({
        preset: input.preset,
        emoji,
        hostName,
        claimTemplate,
        signOff,
        footer
      })
    }
    if (body.action === 'title') {
      const title = String(body.title ?? '').replace(/\s+/g, ' ').trim()
      if (!title) throw createError({ statusCode: 400, statusMessage: 'Enter a wheel title' })
      if (title.length > 60) throw createError({ statusCode: 400, statusMessage: 'Title must be 60 characters or fewer' })
      s.title = title
    }
    if (body.action === 'prizes') {
      const prizes = Array.isArray(body.prizes) ? body.prizes.map(Number).filter((n: number) => Number.isFinite(n) && n > 0) : []
      if (!prizes.length) throw createError({ statusCode: 400, statusMessage: 'Enter at least one prize' })
      s.pool = prizes
    }
    if (body.action === 'reset') {
      const title = s.title
      const theme = structuredClone(s.theme)
      Object.assign(s, fresh())
      s.title = title
      s.theme = theme
    }
    return s
  }, { backup: body.action === 'reset' })
  return { ...state, storage: storageInfo() }
})
