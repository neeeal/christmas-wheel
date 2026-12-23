export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'no-store')
  const s = await read()
  return { title: s.title, theme: s.theme }
})
