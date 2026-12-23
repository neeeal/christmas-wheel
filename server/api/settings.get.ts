export default defineEventHandler(async () => {
  const s = await read()
  return { title: s.title }
})
