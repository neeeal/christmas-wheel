import { randomUUID } from 'node:crypto'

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
      Object.assign(s, fresh())
      s.title = title
    }
    return s
  }, { backup: body.action === 'reset' })
  return { ...state, storage: storageInfo() }
})
