<script setup lang="ts">
const id = useRoute().params.id as string
const wheelTitle = useState('wheel-title', () => 'Merry Christmas Spin the Wheel')
const pool = ref<number[]>([]), player = ref<any>(null)
const angle = ref(0), busy = ref(false), prize = ref<number | null>(null)
const error = ref(''), method = ref('GCash'), copied = ref(false)
const colors = ['#e8467c', '#ffd1e0', '#b81e5b', '#fff5f8']
const methods = ['GCash', 'Maya', 'MariBank', 'QR Code']
const methodHint = computed(() => method.value === 'QR Code'
  ? 'After copying, send Kim your QR code directly in the chat.'
  : `After copying, send Kim your ${method.value} details directly in the chat.`)

async function load() {
  if (busy.value) return
  try {
    const d = await $fetch<any>('/api/game', { query: { id } })
    if (busy.value) return
    pool.value = d.pool; player.value = d.player
    if (d.title) wheelTitle.value = d.title
  } catch (e: any) { error.value = e.data?.statusMessage || 'Cannot connect' }
}
let timer: any
onMounted(() => { load(); timer = setInterval(load, 3000) }) // keeps everyone synced
onUnmounted(() => clearInterval(timer))

const point = (deg: number, r: number) => {
  const a = (deg - 90) * Math.PI / 180
  return `${r * Math.cos(a)} ${r * Math.sin(a)}`
}
const slices = computed(() => {
  const step = 360 / pool.value.length
  return pool.value.map((value, i) => ({
    value, mid: (i + 0.5) * step, fill: colors[i % 4],
    text: i % 2 ? '#8a0f42' : '#fff',
    d: pool.value.length === 1
      ? 'M 0 -100 A 100 100 0 1 1 -0.01 -100 Z'
      : `M 0 0 L ${point(i * step, 100)} A 100 100 0 0 1 ${point((i + 1) * step, 100)} Z`
  }))
})

async function spin() {
  busy.value = true; error.value = ''
  try {
    const d = await $fetch<any>('/api/spin', { method: 'POST', body: { id } })
    pool.value = d.poolBefore
    const mid = (d.index + 0.5) * 360 / d.poolBefore.length
    angle.value += 2160 + ((360 - mid - (angle.value % 360) + 720) % 360)
    setTimeout(() => {
      prize.value = d.prize; player.value = d.player; pool.value = d.pool
      busy.value = false; copied.value = false
    }, 5200)
  } catch (e: any) { error.value = e.data?.statusMessage || 'Try again'; busy.value = false; load() }
}

const total = computed(() => (player.value?.wins ?? []).reduce((a: number, b: number) => a + b, 0))
const message = computed(() => {
  const lines = [
    `Hi Kim! 🎄 I won ₱${total.value} in the ${wheelTitle.value}!`,
    `Name: ${player.value?.name}`,
    `Receive via: ${method.value}`,
  ]
  lines.push(method.value === 'QR Code'
    ? 'I will send my QR code to you directly.'
    : `I will send my ${method.value} details to you directly.`)
  lines.push('Thank you so much and warm regards! 💗')
  return lines.join('\n')
})
async function copy() { await navigator.clipboard.writeText(message.value); copied.value = true }

const show = ref(false)
watch(prize, v => { if (v) { show.value = true; copied.value = false } })
</script>

<template>
  <p v-if="error" class="error">{{ error }}</p>
  <template v-if="player">
    <h2>Hi {{ player.name }}! You have {{ player.spins }} spin{{ player.spins === 1 ? '' : 's' }}</h2>
    <div class="stage">
      <span class="pointer">🔻</span>
      <svg viewBox="-108 -108 216 216" role="img" aria-label="Prize wheel">
        <circle r="106" fill="#8a0f42" />
        <g class="wheel" :style="{ transform: `rotate(${angle}deg)` }">
          <g v-for="(s, i) in slices" :key="i">
            <path :d="s.d" :fill="s.fill" />
            <text :transform="`rotate(${s.mid}) translate(0 -74)`" :fill="s.text" text-anchor="middle">₱{{ s.value }}</text>
          </g>
        </g>
        <circle v-for="n in 16" :key="'l' + n" class="bulb" :cx="103 * Math.cos(n * Math.PI / 8)" :cy="103 * Math.sin(n * Math.PI / 8)" r="2.5" :style="{ animationDelay: (n % 2) * 0.5 + 's' }" />
        <circle r="18" fill="#fff" /><text y="8" font-size="22" text-anchor="middle">🎄</text>
      </svg>
    </div>
    <button class="big" :disabled="busy || player.spins < 1 || !pool.length" @click="spin">
      {{ busy ? 'Spinning…' : player.spins < 1 ? 'No spins left' : !pool.length ? 'All prizes are claimed' : 'Spin the wheel' }}
    </button>

    <section v-if="player.wins.length && !busy" class="card">
      <h2>Your prizes</h2>
      <p><span v-for="(w, i) in player.wins" :key="i" class="chip">🎁 ₱{{ w }}</span></p>
      <button class="ghost" @click="prize = player.wins.at(-1); show = true">Show claim details</button>
    </section>
  </template>

  <div v-if="show" class="overlay">
    <i v-for="n in 30" :key="n" class="confetti" :style="{ left: (n * 31 % 100) + '%', background: colors[n % 3], animationDelay: (n % 10) * 0.15 + 's' }" />
    <div class="card pop" role="dialog">
      <h2>Congratulations, {{ player.name }}!</h2>
      <p class="amount">₱{{ total }}</p>
      <p>Choose how you want to receive your prize, then copy and send this message to <b>Kim</b>.</p>
      <select v-model="method" aria-label="Receive your prize via">
        <option v-for="m in methods" :key="m" :value="m">{{ m }}</option>
      </select>
      <p class="claim-hint">{{ methodHint }}</p>
      <pre>{{ message }}</pre>
      <button @click="copy">{{ copied ? 'Copied!' : 'Copy message' }}</button>
      <button class="ghost" @click="show = false">Close</button>
      <p>Warm regards,<br>K&amp;N 💗</p>
    </div>
  </div>
</template>

<style scoped>
.claim-hint { margin: 8px 0 2px; font-size: .86rem; line-height: 1.4; color: #8a0f42; }
</style>
