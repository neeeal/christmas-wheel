import { randomUUID } from 'node:crypto'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const secret = process.env.ADMIN_PASSWORD
  if (!secret || body.password !== secret) throw createError({ statusCode: 401, statusMessage: 'Wrong password' })

  if (body.action === 'list') return read()
  return mutate((s) => {
    if (body.action === 'add') {
      const name = String(body.name || '').trim()
      const spins = Math.floor(Number(body.spins))
      if (!name || !(spins > 0)) throw createError({ statusCode: 400, statusMessage: 'Enter a name and spins' })
      s.players[randomUUID().slice(0, 13)] = { name, spins, wins: [] }
    }
    if (body.action === 'remove') delete s.players[body.id]
    if (body.action === 'prizes') {
      const prizes = Array.isArray(body.prizes) ? body.prizes.map(Number).filter((n: number) => Number.isFinite(n) && n > 0) : []
      if (!prizes.length) throw createError({ statusCode: 400, statusMessage: 'Enter at least one prize' })
      s.pool = prizes
    }
    if (body.action === 'reset') Object.assign(s, fresh())
    return s
  })
})
