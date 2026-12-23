import { randomInt } from 'node:crypto'

export default defineEventHandler(async (event) => {
  const { id } = await readBody(event)
  return mutate((s) => {
    const player = s.players[String(id)]
    if (!player) throw createError({ statusCode: 404, statusMessage: 'Link not found' })
    if (player.spins < 1 || !s.pool.length) throw createError({ statusCode: 400, statusMessage: 'No spins left' })
    const pool = [...s.pool]
    const index = randomInt(s.pool.length) // picked on the server, so it can't be faked
    const prize = s.pool.splice(index, 1)[0]!
    player.wins.push(prize)
    player.spins = prize === 500 ? 0 : player.spins - 1
    return { index, prize, poolBefore: pool, pool: s.pool, player }
  })
})
