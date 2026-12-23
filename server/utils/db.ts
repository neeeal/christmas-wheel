import { Redis } from '@upstash/redis'
import { createHash } from 'node:crypto'
import { DEFAULT_THEME, normalizeTheme, type Theme } from '#shared/utils/theme'

export type Player = { name: string; spins: number; wins: number[]; paidAmount: number }
export type State = {
  title: string
  theme: Theme
  pool: number[]
  players: Record<string, Player>
  revision: number
  updatedAt: string
}

export const DEFAULT_TITLE = 'Merry Christmas Spin the Wheel'

// 5x20 + 4x50 + 2x100 + 1x500 = 1000. Edit here, then press "Reset game".
export const PRIZES = [20, 50, 100, 20, 50, 500, 20, 50, 20, 100, 50, 20]
export const fresh = (): State => ({
  title: DEFAULT_TITLE,
  theme: structuredClone(DEFAULT_THEME),
  pool: [...PRIZES],
  players: {},
  revision: 0,
  updatedAt: ''
})

const KEY = 'xmas:state'
const BACKUP_KEY = 'xmas:state:backup'
const MAX_ATTEMPTS = 5

const CAS_SCRIPT = `
local raw = redis.call('GET', KEYS[1])
local current = 0
if raw then
  local ok, decoded = pcall(cjson.decode, raw)
  if ok and type(decoded) == 'table' then
    current = tonumber(decoded['revision']) or 0
  else
    return -1
  end
end
if current == tonumber(ARGV[1]) then
  redis.call('SET', KEYS[1], ARGV[2])
  return 1
end
return 0
`

const redisUrl = () => (process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL)!
const redis = () => new Redis({
  url: redisUrl(),
  token: (process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN)!
})

const normalize = (stored: State): State => {
  const players: Record<string, Player> = {}
  for (const [id, p] of Object.entries(stored.players ?? {})) {
    players[id] = { ...p, paidAmount: Math.max(0, Number(p.paidAmount) || 0) }
  }
  return {
    ...stored,
    title: stored.title?.trim() || DEFAULT_TITLE,
    theme: normalizeTheme(stored.theme),
    players,
    revision: Math.max(0, Math.floor(Number(stored.revision) || 0)),
    updatedAt: typeof stored.updatedAt === 'string' ? stored.updatedAt : ''
  }
}

const readStored = async (r = redis()): Promise<State | null> => {
  const stored = await r.get<State>(KEY)
  return stored ? normalize(stored) : null
}

export const read = async () => (await readStored()) ?? fresh()

export const storageInfo = () => ({
  key: KEY,
  dbFingerprint: createHash('sha256').update(redisUrl() || '').digest('hex').slice(0, 8)
})

// Revision CAS so concurrent spins/edits never overwrite each other.
export async function mutate<T>(fn: (s: State) => T, options: { backup?: boolean } = {}): Promise<T> {
  const r = redis()
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    let current = await readStored(r)
    if (!current) {
      await r.set(KEY, fresh(), { nx: true })
      current = await readStored(r)
      if (!current) throw createError({ statusCode: 503, statusMessage: 'Storage unavailable, please try again' })
    }

    const next = structuredClone(current)
    const result = fn(next)
    next.revision = current.revision + 1
    next.updatedAt = new Date().toISOString()

    if (options.backup) {
      await r.set(BACKUP_KEY, { savedAt: next.updatedAt, state: current })
    }

    const applied = Number(await r.eval<[string, string], number>(
      CAS_SCRIPT,
      [KEY],
      [String(current.revision), JSON.stringify(next)]
    )) === 1

    if (applied) return result
    if (attempt < MAX_ATTEMPTS - 1) {
      await new Promise(done => setTimeout(done, 15 + attempt * 10 + Math.floor(Math.random() * 25)))
    }
  }
  throw createError({ statusCode: 503, statusMessage: 'Busy, please try again' })
}
