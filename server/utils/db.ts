import { Redis } from '@upstash/redis'

export type Player = { name: string; spins: number; wins: number[]; paidAmount: number }
export type State = { title: string; pool: number[]; players: Record<string, Player> }

export const DEFAULT_TITLE = 'Merry Christmas Spin the Wheel'

// 5x20 + 4x50 + 2x100 + 1x500 = 1000. Edit here, then press "Reset game".
export const PRIZES = [20, 50, 100, 20, 50, 500, 20, 50, 20, 100, 50, 20]
export const fresh = (): State => ({ title: DEFAULT_TITLE, pool: [...PRIZES], players: {} })

const KEY = 'xmas:state'
const redis = () => new Redis({
  url: (process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL)!,
  token: (process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN)!
})

export const read = async () => {
  const stored = await redis().get<State>(KEY)
  if (!stored) return fresh()
  const players: Record<string, Player> = {}
  for (const [id, p] of Object.entries(stored.players ?? {})) {
    players[id] = { ...p, paidAmount: Math.max(0, Number(p.paidAmount) || 0) }
  }
  return { ...stored, title: stored.title?.trim() || DEFAULT_TITLE, players }
}

// A lock so two people spinning at once can never win the same prize.
export async function mutate<T>(fn: (s: State) => T): Promise<T> {
  const r = redis()
  const token = crypto.randomUUID()
  for (let i = 0; i < 40; i++) {
    if (await r.set('xmas:lock', token, { nx: true, px: 8000 })) {
      try {
        const state = await read()
        const result = fn(state)
        await r.set(KEY, state)
        return result
      } finally {
        if (await r.get('xmas:lock') === token) await r.del('xmas:lock')
      }
    }
    await new Promise(done => setTimeout(done, 150))
  }
  throw createError({ statusCode: 503, statusMessage: 'Busy, please try again' })
}
