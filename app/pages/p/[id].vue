<script setup lang="ts">
import { DEFAULT_THEME, normalizeTheme, paymentSummary, renderClaim, resolveTheme, type Theme } from '#shared/utils/theme'

const id = useRoute().params.id as string
const wheelTitle = useState('wheel-title', () => 'Merry Christmas Spin the Wheel')
const theme = useState<Theme>('theme', () => normalizeTheme(DEFAULT_THEME))
const resolved = computed(() => resolveTheme(theme.value))
const pool = ref<number[]>([]), player = ref<any>(null)
const angle = ref(0), busy = ref(false), prize = ref<number | null>(null)
const error = ref(''), method = ref('GCash')
const methods = ['GCash', 'Maya', 'MariBank', 'QR Code']
const methodHint = computed(() => method.value === 'QR Code'
  ? `After sending the screenshot, share your QR code with ${resolved.value.hostName} directly in the chat.`
  : `After sending the screenshot, share your ${method.value} details with ${resolved.value.hostName} directly in the chat.`)

async function load() {
  if (busy.value) return
  try {
    const d = await $fetch<any>('/api/game', { query: { id } })
    if (busy.value) return
    pool.value = d.pool; player.value = d.player
    if (d.title) wheelTitle.value = d.title
    if (d.theme) theme.value = normalizeTheme(d.theme)
  } catch (e: any) { error.value = e.data?.statusMessage || 'Cannot connect' }
}
let timer: any
onMounted(() => { load(); timer = setInterval(load, 3000) }) // keeps everyone synced
onUnmounted(() => clearInterval(timer))

const point = (deg: number, r: number) => {
  const a = (deg - 90) * Math.PI / 180
  return `${r * Math.cos(a)} ${r * Math.sin(a)}`
}
const labels = computed(() => pool.value.map(value => `₱${value}`))
const fontSize = computed(() => {
  const count = pool.value.length
  if (count < 2) return 11
  const arc = (2 * Math.PI * 76) / count
  const longest = Math.max(...labels.value.map(label => label.length))
  return Math.max(4, Math.min(11, (arc * 0.86) / (longest * 0.68)))
})
const slices = computed(() => {
  const count = pool.value.length
  const step = 360 / count
  const { wheel, wheelText } = resolved.value.colors
  return pool.value.map((value, i) => ({
    value, label: labels.value[i], mid: (i + 0.5) * step, fill: wheel[i % 4] ?? wheel[0],
    text: i % 2 ? wheelText[1] : wheelText[0],
    d: count === 1
      ? 'M 0 -100 A 100 100 0 1 1 -0.01 -100 Z'
      : `M 0 0 L ${point(i * step, 100)} A 100 100 0 0 1 ${point((i + 1) * step, 100)} Z`
  }))
})

async function spin() {
  if (busy.value) return
  busy.value = true; error.value = ''
  try {
    const d = await $fetch<any>('/api/spin', { method: 'POST', body: { id } })
    pool.value = d.poolBefore
    const mid = (d.index + 0.5) * 360 / d.poolBefore.length
    angle.value += 2160 + ((360 - mid - (angle.value % 360) + 720) % 360)
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    setTimeout(() => {
      prize.value = d.prize; player.value = d.player; pool.value = d.pool
      busy.value = false
    }, reduced ? 400 : 5200)
  } catch (e: any) { error.value = e.data?.statusMessage || 'Try again'; busy.value = false; load() }
}

const payment = computed(() => paymentSummary(player.value?.wins, player.value?.paidAmount))
const total = computed(() => payment.value.total)
const methodLine = computed(() => method.value === 'QR Code'
  ? 'I will send my QR code to you directly.'
  : `I will send my ${method.value} details to you directly.`)
const message = computed(() => renderClaim(resolved.value.claimTemplate, {
  host: resolved.value.hostName,
  name: player.value?.name ?? '',
  amount: total.value,
  title: wheelTitle.value,
  method: method.value,
  methodLine: methodLine.value,
  emoji: resolved.value.emoji.wheel
}))
const confettiColor = (n: number) => {
  const palette = resolved.value.colors.wheel
  return palette[n % palette.length] ?? palette[0]
}

const show = ref(false)
watch(prize, v => { if (v) show.value = true })
</script>

<template>
  <p v-if="error" class="error" role="alert">{{ error }}</p>
  <template v-if="player">
    <h2>Hi {{ player.name }}! You have {{ player.spins }} spin{{ player.spins === 1 ? '' : 's' }}</h2>
    <div class="stage">
      <span class="pointer">{{ resolved.emoji.pointer }}</span>
      <svg viewBox="-108 -108 216 216" role="img" aria-label="Prize wheel">
        <circle r="106" :fill="resolved.colors.brandStrong" />
        <g class="wheel" :style="{ transform: `rotate(${angle}deg)` }">
          <g v-for="(s, i) in slices" :key="i">
            <path :d="s.d" :fill="s.fill" />
            <text :transform="`rotate(${s.mid}) translate(0 -76)`" :fill="s.text" text-anchor="middle" dominant-baseline="central" :style="{ fontSize: fontSize + 'px' }">{{ s.label }}</text>
          </g>
        </g>
        <circle v-for="n in 16" :key="'l' + n" class="bulb" :cx="103 * Math.cos(n * Math.PI / 8)" :cy="103 * Math.sin(n * Math.PI / 8)" r="2.5" :style="{ animationDelay: (n % 2) * 0.5 + 's' }" />
        <circle r="18" fill="#fff" /><text y="0" font-size="22" text-anchor="middle" dominant-baseline="central" alignment-baseline="central">{{ resolved.emoji.wheel }}</text>
      </svg>
    </div>
    <button class="big" :disabled="busy || player.spins < 1 || !pool.length" @click="spin">
      {{ busy ? 'Spinning…' : player.spins < 1 ? 'No spins left' : !pool.length ? 'All prizes are claimed' : 'Spin the wheel' }}
    </button>

    <section v-if="player.wins.length && !busy" class="card">
      <h2>Your prizes</h2>
      <p><span v-for="(w, i) in player.wins" :key="i" class="chip">{{ resolved.emoji.prize }} ₱{{ w }}</span></p>
      <p v-if="payment.status !== 'none'" class="pay-status" :class="payment.status">
        <template v-if="payment.status === 'paid'">✓ Prize sent</template>
        <template v-else-if="payment.status === 'partial'">Partial · ₱{{ payment.paid }} of ₱{{ payment.total }} sent · ₱{{ payment.remaining }} remaining</template>
        <template v-else>Payment not sent yet</template>
      </p>
      <button class="ghost" @click="prize = player.wins.at(-1); show = true">Show claim details</button>
    </section>
  </template>

  <div v-if="show" class="overlay" @click.self="show = false">
    <i v-for="n in 30" :key="n" class="confetti" :style="{ left: (n * 31 % 100) + '%', background: confettiColor(n), animationDelay: (n % 10) * 0.15 + 's' }" />
    <div class="card pop" role="dialog" aria-modal="true">
      <h2>Congratulations, {{ player.name }}!</h2>
      <p class="amount">₱{{ total }}</p>
      <p>Choose how you want to receive your prize, then <b>take a screenshot of this and send it directly to {{ resolved.hostName }}</b>.</p>
      <select v-model="method" aria-label="Receive your prize via">
        <option v-for="m in methods" :key="m" :value="m">{{ m }}</option>
      </select>
      <p class="claim-hint">{{ methodHint }}</p>
      <pre>{{ message }}</pre>
      <p class="tap-hint">Tap anywhere outside this card to close</p>
      <p class="signoff">{{ resolved.signOff }}</p>
    </div>
  </div>
</template>

<style scoped>
.claim-hint { margin: 8px 0 2px; font-size: .86rem; line-height: 1.4; color: var(--brand-strong); }
.tap-hint { margin: 12px 0 0; font-size: .8rem; color: var(--muted); }
.signoff { white-space: pre-line; }
.pay-status {
  display: inline-flex;
  align-items: center;
  margin: 8px 0 10px;
  padding: 5px 12px;
  border: 1.5px solid var(--unpaid-line);
  border-radius: 99px;
  background: var(--unpaid-soft);
  color: var(--unpaid);
  font-size: .82rem;
  font-weight: 700;
  line-height: 1.3;
}
.pay-status.partial { border-color: var(--partial-line); background: var(--partial-soft); color: var(--partial); }
.pay-status.paid { border-color: var(--paid); background: var(--paid); color: #fff; }
</style>
