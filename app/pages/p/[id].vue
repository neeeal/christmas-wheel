<script setup lang="ts">
const id = useRoute().params.id as string
const wheelTitle = useState('wheel-title', () => 'Merry Christmas Spin the Wheel')
const pool = ref<number[]>([]), player = ref<any>(null)
const angle = ref(0), busy = ref(false), prize = ref<number | null>(null)
const error = ref(''), method = ref('GCash'), number = ref(''), copied = ref(false)
const colors = ['#e8467c', '#ffd1e0', '#b81e5b', '#fff5f8']
const methods = [
  { value: 'GCash', label: 'GCash mobile number', placeholder: '09XX XXX XXXX' },
  { value: 'Maya', label: 'Maya mobile number', placeholder: '09XX XXX XXXX' },
  { value: 'MariBank', label: 'MariBank account number', placeholder: 'Your MariBank account number' },
]
const currentMethod = computed(() => methods.find(m => m.value === method.value) ?? methods[0]!)
const qrFile = ref<File | null>(null), qrUrl = ref(''), sharing = ref(false), shareNote = ref('')
const fileInput = ref<HTMLInputElement | null>(null)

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
onUnmounted(() => { clearInterval(timer); if (qrUrl.value) URL.revokeObjectURL(qrUrl.value) })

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
    `Send my prize via: ${method.value}`,
  ]
  if (number.value.trim()) lines.push(`${currentMethod.value.label}: ${number.value.trim()}`)
  if (qrFile.value) lines.push(`I've attached my ${method.value} QR code.`)
  lines.push('Thank you so much and warm regards! 💗')
  return lines.join('\n')
})
async function copy() { await navigator.clipboard.writeText(message.value); copied.value = true }

function pickQr(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (qrUrl.value) URL.revokeObjectURL(qrUrl.value)
  if (!file || !file.type.startsWith('image/')) {
    qrFile.value = null; qrUrl.value = ''
    shareNote.value = file ? 'Please choose an image file for your QR code.' : ''
    return
  }
  qrFile.value = file
  qrUrl.value = URL.createObjectURL(file)
  shareNote.value = ''
}

function removeQr() {
  if (qrUrl.value) URL.revokeObjectURL(qrUrl.value)
  qrFile.value = null; qrUrl.value = ''; shareNote.value = ''
  if (fileInput.value) fileInput.value.value = ''
}

async function shareQr() {
  const file = qrFile.value
  if (!file || sharing.value) return
  sharing.value = true; shareNote.value = ''
  const title = `Prize claim for Kim — ${player.value?.name ?? ''}`.trim()
  try {
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ title, text: message.value, files: [file] })
      shareNote.value = 'QR shared with Kim!'
    } else if (navigator.share) {
      await navigator.share({ title, text: message.value })
      shareNote.value = 'Message shared — attach your QR image in the chat with Kim.'
    } else {
      shareNote.value = 'Your browser cannot share files directly. Save the QR image and send it to Kim with the copied message.'
    }
  } catch (e: any) {
    if (e?.name !== 'AbortError') shareNote.value = 'Sharing did not finish. Please try again or send the QR image manually.'
  } finally { sharing.value = false }
}

const show = ref(false)
watch(prize, v => { if (v) { show.value = true; copied.value = false } })
watch(show, v => { if (v) shareNote.value = '' })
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
      <p>Choose how you want to receive your prize, then send this message to <b>Kim</b> so she can send it over.</p>
      <select v-model="method" aria-label="Receive your prize via">
        <option v-for="m in methods" :key="m.value" :value="m.value">{{ m.value }}</option>
      </select>
      <input v-model="number" inputmode="numeric" :placeholder="currentMethod.placeholder" :aria-label="currentMethod.label">
      <p class="qr-hint">No account number handy? Attach your {{ method }} QR code and share it directly with Kim.</p>
      <label class="qr-upload">
        <input ref="fileInput" type="file" accept="image/*" aria-label="Attach your payment QR code" @change="pickQr">
        <span>{{ qrFile ? 'Change QR image' : `Attach ${method} QR` }}</span>
      </label>
      <div v-if="qrFile" class="qr-preview">
        <img :src="qrUrl" :alt="`${method} QR code preview`">
        <div class="qr-actions">
          <a class="btn ghost" :href="qrUrl" :download="qrFile.name || 'qr-code.png'">Save QR</a>
          <button type="button" class="ghost" @click="removeQr">Remove</button>
        </div>
      </div>
      <button v-if="qrFile" type="button" :disabled="sharing" @click="shareQr">
        {{ sharing ? 'Opening share…' : 'Share QR to Kim' }}
      </button>
      <p v-if="shareNote" class="share-note" role="status">{{ shareNote }}</p>
      <pre>{{ message }}</pre>
      <button @click="copy">{{ copied ? 'Copied!' : 'Copy message' }}</button>
      <button class="ghost" @click="show = false">Close</button>
      <p>Warm regards,<br>K&amp;N 💗</p>
    </div>
  </div>
</template>

<style scoped>
.qr-hint { margin: 8px 0 2px; font-size: .86rem; line-height: 1.4; color: #8a0f42; }
.qr-upload { position: relative; display: inline-block; }
.qr-upload input {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  margin: 0;
  padding: 0;
  border: 0;
  opacity: 0;
  cursor: pointer;
}
.qr-upload span {
  display: inline-block;
  padding: 10px 14px;
  border: 2px solid #f48fb1;
  border-radius: 99px;
  background: #fff;
  color: #b81e5b;
  font-weight: 700;
}
.qr-upload input:focus-visible + span { outline: 3px solid #f48fb1; outline-offset: 2px; }
.qr-preview { display: flex; flex-direction: column; align-items: center; gap: 6px; margin: 8px 0; }
.qr-preview img { width: 180px; max-width: 100%; border: 2px solid #ffd1e0; border-radius: 14px; background: #fff; }
.qr-actions { display: flex; flex-wrap: wrap; justify-content: center; gap: 4px; }
.share-note { margin: 4px 0; font-size: .86rem; font-weight: 600; color: #b81e5b; }
</style>
