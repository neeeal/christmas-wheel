export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'no-store')
  const { id } = getQuery(event)
  const s = await read()
  const player = s.players[String(id)]
  if (!player) throw createError({ statusCode: 404, statusMessage: 'Link not found' })
  return { pool: s.pool, player, title: s.title, theme: s.theme }
})
