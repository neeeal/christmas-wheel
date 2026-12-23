<script setup lang="ts">
const password = ref(''), name = ref(''), spins = ref<number | string>(1)
const state = ref<any>(null), error = ref(''), copied = ref('')
const rows = ref<{ price: number | string; pcs: number | string }[]>([])
const rowsDirty = ref(false)
const loading = ref('')
const showPassword = ref(false)
const toast = ref('')
const wheelTitle = useState('wheel-title', () => 'Merry Christmas Spin the Wheel')
const titleInput = ref('')
let toastTimer: ReturnType<typeof setTimeout> | undefined

function notify(msg: string) {
  toast.value = msg
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => (toast.value = ''), 2200)
}
onUnmounted(() => clearTimeout(toastTimer))

function syncRows(force = false) {
  if (!force && rowsDirty.value) return
  const counts = new Map<number, number>()
  for (const p of state.value?.pool ?? []) counts.set(p, (counts.get(p) ?? 0) + 1)
  rows.value = [...counts].map(([price, pcs]) => ({ price, pcs }))
  rowsDirty.value = false
}

async function call(action: string, extra = {}) {
  loading.value = action
  try {
    const data = await $fetch<any>('/api/admin', { method: 'POST', body: { password: password.value, action, ...extra } })
    state.value = data
    error.value = ''
    if (data?.title) wheelTitle.value = data.title
    if (action === 'list' || action === 'title') titleInput.value = data?.title ?? ''
    if (action === 'prizes' || action === 'reset') syncRows(true)
    else syncRows(false)
    return true
  } catch (e: any) {
    error.value = e.data?.statusMessage || 'Something went wrong'
    return false
  } finally {
    loading.value = ''
  }
}

async function login() {
  if (!password.value) { error.value = 'Enter the host password'; return }
  await call('list')
}

async function refresh() {
  if (await call('list')) notify('Dashboard refreshed')
}

async function saveTitle() {
  const trimmed = titleInput.value.trim()
  if (!trimmed) { error.value = 'Enter a wheel title'; return }
  if (trimmed.length > 60) { error.value = 'Title must be 60 characters or fewer'; return }
  if (await call('title', { title: trimmed })) notify('Wheel title saved')
}

function logout() {
  state.value = null
  password.value = ''
  rows.value = []
  rowsDirty.value = false
  titleInput.value = ''
  error.value = ''
}

function changeSpins(delta: number) {
  const current = Math.floor(Number(spins.value) || 1)
  spins.value = Math.max(1, current + delta)
}

async function add() {
  const trimmed = name.value.trim()
  const spinCount = Math.floor(Number(spins.value) || 0)
  if (!trimmed) { error.value = 'Enter a player name'; return }
  if (!(spinCount >= 1)) { error.value = 'Spins must be at least 1'; return }
  if (await call('add', { name: trimmed, spins: spinCount })) {
    name.value = ''
    spins.value = 1
    notify(`${trimmed} added`)
  }
}

function addRow() {
  rows.value.push({ price: 50, pcs: 1 })
  rowsDirty.value = true
}

function removeRow(index: number) {
  rows.value.splice(index, 1)
  rowsDirty.value = true
}

async function savePrizes() {
  if (!rows.value.length) { error.value = 'Add at least one prize first'; return }
  const clean = rows.value.map(r => ({ price: Math.floor(Number(r.price) || 0), pcs: Math.floor(Number(r.pcs) || 0) }))
  if (clean.some(r => r.price < 1 || r.pcs < 1)) {
    error.value = 'Each prize needs a price and quantity of 1 or more'
    return
  }
  const prizes = clean.flatMap(r => Array(r.pcs).fill(r.price))
  if (await call('prizes', { prizes })) notify('Prizes saved')
}

async function copy(id: string) {
  try {
    await navigator.clipboard.writeText(`${location.origin}/p/${id}`)
    copied.value = id
    notify('Link copied!')
    setTimeout(() => { if (copied.value === id) copied.value = '' }, 2000)
  } catch {
    error.value = 'Could not copy the link — open the player page and copy the URL instead'
  }
}

async function changePlayerSpins(id: string, delta: number, playerName: string) {
  if (await call('spins', { id, delta })) notify(`${playerName}: ${delta > 0 ? '+' : ''}${delta} spin${Math.abs(delta) === 1 ? '' : 's'}`)
}

async function removePlayer(id: string, playerName: string) {
  if (!confirm(`Remove ${playerName}? Their link and prizes won will be deleted.`)) return
  if (await call('remove', { id })) notify(`${playerName} removed`)
}

async function markPaid(id: string, playerName: string, paid: boolean) {
  if (await call('paid', { id, paid })) notify(paid ? `${playerName} marked as paid` : `${playerName} marked as unpaid`)
}

async function reset() {
  if (!confirm('Delete all players and refill the prizes?')) return
  if (await call('reset')) notify('Game reset')
}

function initials(n: string) {
  return (n || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0]?.toUpperCase() ?? '').join('') || '?'
}

function dateStamp() {
  const d = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

function exportCsv() {
  if (!players.value.length) { error.value = 'No players to export yet'; return }
  const escape = (v: string | number) => {
    const s = String(v)
    return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  const rows: (string | number)[][] = [
    ['Player', 'Spins left', 'Prizes won', 'Prizes', 'Total won (PHP)', 'Paid (PHP)', 'Balance (PHP)', 'Status'],
    ...players.value.map(p => {
      const wins: number[] = p.wins ?? []
      return [p.name, Number(p.spins) || 0, wins.length, wins.join('; '), playerTotalWon(p), playerPaid(p), playerBalance(p), payStatusLabel(p)]
    }),
    ['TOTAL', spinsLeft.value, totalWonCount.value, '', totalWonValue.value, totalPaid.value, unpaidTotal.value, ''],
  ]
  const csv = `\uFEFF${rows.map(r => r.map(escape).join(',')).join('\r\n')}\r\n`
  downloadBlob(new Blob([csv], { type: 'text/csv;charset=utf-8;' }), `results-${dateStamp()}.csv`)
  notify('CSV exported')
}

async function exportPdf() {
  if (!players.value.length) { error.value = 'No players to export yet'; return }
  exporting.value = true
  try {
    const { jsPDF } = await import('jspdf')
    const doc = new jsPDF({ unit: 'pt', format: 'a4' })
    const pageW = doc.internal.pageSize.getWidth()
    const pageH = doc.internal.pageSize.getHeight()
    const margin = 40
    const contentW = pageW - margin * 2
    const bottom = pageH - 48
    const peso = (n: number) => `PHP ${Number(n || 0).toLocaleString('en-PH')}`
    let y = margin

    const addPage = () => {
      doc.addPage()
      y = margin
    }

    doc.setFont('helvetica', 'bold')
    doc.setFontSize(16)
    doc.setTextColor(138, 15, 66)
    doc.text(wheelTitle.value || 'Spin the Wheel', margin, y)
    y += 16
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(9)
    doc.setTextColor(163, 77, 112)
    doc.text(`Results exported ${new Date().toLocaleString()}`, margin, y)
    y += 20

    doc.setFillColor(255, 240, 245)
    doc.setDrawColor(255, 209, 224)
    doc.roundedRect(margin, y, contentW, 52, 8, 8, 'FD')
    const summary: [string, string][] = [
      ['Players', String(players.value.length)],
      ['Spins left', String(spinsLeft.value)],
      ['Prizes won', String(totalWonCount.value)],
      ['TOTAL WON', peso(totalWonValue.value)],
      ['UNPAID', peso(unpaidTotal.value)],
    ]
    const colW = contentW / summary.length
    summary.forEach(([label, value], i) => {
      const cx = margin + colW * i + colW / 2
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(i === 3 ? 12 : 11)
      doc.setTextColor(201, 32, 99)
      doc.text(value, cx, y + 23, { align: 'center' })
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(7)
      doc.setTextColor(163, 77, 112)
      doc.text(label.toUpperCase(), cx, y + 38, { align: 'center' })
    })
    y += 74

    const drawHead = () => {
      doc.setFillColor(201, 32, 99)
      doc.rect(margin, y, contentW, 22, 'F')
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(8.5)
      doc.setTextColor(255, 255, 255)
      const ty = y + 14.5
      doc.text('PLAYER', margin + 8, ty)
      doc.text('SPINS', margin + 280, ty, { align: 'right' })
      doc.text('PRIZES', margin + 350, ty, { align: 'right' })
      doc.text('TOTAL WON', margin + contentW - 8, ty, { align: 'right' })
      y += 22
    }
    drawHead()

    doc.setFont('helvetica', 'normal')
    doc.setFontSize(9.5)
    for (const p of players.value) {
      const wins: number[] = p.wins ?? []
      const nameLines: string[] = doc.splitTextToSize(p.name || '(unnamed)', 210)
      const prizeText = wins.length ? `Prizes: ${wins.map(w => peso(w)).join(', ')}` : 'No prizes won'
      const prizeLines: string[] = doc.splitTextToSize(prizeText, contentW - 16)
      const statusText = `Paid: ${peso(playerPaid(p))} · Balance: ${peso(playerBalance(p))} · ${payStatusLabel(p)}`
      const statusLines: string[] = doc.splitTextToSize(statusText, contentW - 16)
      const rowH = 15 + nameLines.length * 11 + prizeLines.length * 10 + statusLines.length * 10 + 6
      if (y + rowH > bottom) { addPage(); drawHead() }

      doc.setFont('helvetica', 'bold')
      doc.setFontSize(9.5)
      doc.setTextColor(109, 12, 53)
      doc.text(nameLines, margin + 8, y + 14)
      doc.text(String(Number(p.spins) || 0), margin + 280, y + 14, { align: 'right' })
      doc.text(String(wins.length), margin + 350, y + 14, { align: 'right' })
      doc.setTextColor(201, 32, 99)
      doc.text(peso(playerTotalWon(p)), margin + contentW - 8, y + 14, { align: 'right' })

      doc.setFont('helvetica', 'normal')
      doc.setFontSize(8)
      doc.setTextColor(163, 77, 112)
      doc.text(prizeLines, margin + 8, y + 14 + nameLines.length * 11 + 2)
      doc.text(statusLines, margin + 8, y + 14 + nameLines.length * 11 + 2 + prizeLines.length * 10)

      y += rowH
      doc.setDrawColor(255, 209, 224)
      doc.setLineWidth(0.6)
      doc.line(margin, y, margin + contentW, y)
    }

    if (y + 24 > bottom) { addPage() }
    doc.setFillColor(255, 240, 245)
    doc.setDrawColor(255, 209, 224)
    doc.roundedRect(margin, y + 8, contentW, 26, 6, 6, 'FD')
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(10)
    doc.setTextColor(138, 15, 66)
    doc.text('TOTAL WON ACROSS ALL PLAYERS', margin + 10, y + 25)
    doc.setTextColor(201, 32, 99)
    doc.text(peso(totalWonValue.value), margin + contentW - 10, y + 25, { align: 'right' })

    doc.save(`results-${dateStamp()}.pdf`)
    notify('PDF exported')
  } catch {
    error.value = 'Could not export PDF'
  } finally {
    exporting.value = false
  }
}

const playerTotalWon = (p: any) => (p.wins ?? []).reduce((a: number, b: number) => a + b, 0)
const playerPaid = (p: any) => Math.max(0, Number(p.paidAmount) || 0)
const playerBalance = (p: any) => Math.max(0, playerTotalWon(p) - playerPaid(p))
const payStatus = (p: any): 'none' | 'unpaid' | 'partial' | 'paid' => {
  const total = playerTotalWon(p)
  if (!total) return 'none'
  const paid = playerPaid(p)
  if (paid >= total) return 'paid'
  if (paid > 0) return 'partial'
  return 'unpaid'
}
const payStatusLabel = (p: any) => ({ none: 'No prize', unpaid: 'Unpaid', partial: 'Partial', paid: 'Paid' }[payStatus(p)])
const players = computed(() => Object.entries<any>(state.value?.players ?? {}).map(([id, p]) => ({ id, ...p })))
const poolCount = computed(() => state.value?.pool?.length ?? 0)
const poolTotal = computed(() => (state.value?.pool ?? []).reduce((a: number, b: number) => a + b, 0))
const spinsLeft = computed(() => players.value.reduce((a, p) => a + (Number(p.spins) || 0), 0))
const totalWonCount = computed(() => players.value.reduce((a, p) => a + (p.wins?.length ?? 0), 0))
const totalWonValue = computed(() => players.value.reduce((a, p) => a + playerTotalWon(p), 0))
const totalPaid = computed(() => players.value.reduce((a, p) => a + playerPaid(p), 0))
const unpaidTotal = computed(() => players.value.reduce((a, p) => a + playerBalance(p), 0))
const unpaidCount = computed(() => players.value.filter(p => playerBalance(p) > 0).length)
const exporting = ref(false)
const rowsCount = computed(() => rows.value.reduce((a, r) => a + Math.max(0, Math.floor(Number(r.pcs) || 0)), 0))
const rowsTotal = computed(() => rows.value.reduce((a, r) => a + (Number(r.price) || 0) * (Number(r.pcs) || 0), 0))
const storageLine = computed(() => {
  const info = state.value?.storage
  if (!info?.dbFingerprint) return ''
  const revision = Math.max(0, Math.floor(Number(state.value?.revision) || 0))
  const raw = state.value?.updatedAt
  let updated = 'never'
  if (raw) {
    const d = new Date(raw)
    updated = Number.isNaN(d.getTime()) ? 'unknown' : d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  }
  return `DB ${info.dbFingerprint} · rev ${revision} · updated ${updated}`
})
</script>

<template>
  <section class="admin">
    <div v-if="error" class="alert" role="alert">
      <span>⚠️ {{ error }}</span>
      <button type="button" class="alert-close" aria-label="Dismiss error" @click="error = ''">✕</button>
    </div>

    <form v-if="!state" class="panel login-panel" @submit.prevent="login">
      <div class="login-icon" aria-hidden="true">🎁</div>
      <h2>Host login</h2>
      <p class="hint">Enter the host password to manage players and prizes.</p>
      <div class="login-form">
        <div class="pw-wrap">
          <input
            v-model="password"
            :type="showPassword ? 'text' : 'password'"
            placeholder="Host password"
            autocomplete="current-password"
            aria-label="Host password"
            :disabled="loading === 'list'"
          >
          <button type="button" class="pw-toggle" :aria-pressed="showPassword" @click="showPassword = !showPassword">
            {{ showPassword ? 'Hide' : 'Show' }}
          </button>
        </div>
        <button type="submit" class="primary block" :disabled="loading === 'list' || !password">
          {{ loading === 'list' ? 'Checking…' : 'Open host panel' }}
        </button>
      </div>
    </form>

    <template v-else>
      <header class="admin-head">
        <div>
          <h2>Host panel</h2>
          <p class="sub">Manage players &amp; prizes</p>
        </div>
        <button
          type="button"
          class="ghost icon-btn"
          :class="{ spinning: loading === 'list' }"
          :disabled="!!loading"
          aria-label="Refresh dashboard"
          title="Refresh"
          @click="refresh"
        >↻</button>
      </header>

      <div class="stats">
        <div class="stat">
          <b>{{ poolCount }}</b>
          <span>Prizes left</span>
          <small>₱{{ poolTotal }}</small>
        </div>
        <div class="stat">
          <b>{{ players.length }}</b>
          <span>Players</span>
          <small>{{ spinsLeft }} spins left</small>
        </div>
        <div class="stat">
          <b>₱{{ totalWonValue }}</b>
          <span>Total won</span>
          <small>{{ totalWonCount }} prize{{ totalWonCount === 1 ? '' : 's' }} overall</small>
        </div>
        <div class="stat">
          <b>₱{{ unpaidTotal }}</b>
          <span>Unpaid</span>
          <small>{{ unpaidCount ? `${unpaidCount} player${unpaidCount === 1 ? '' : 's'} pending` : 'All paid' }}</small>
        </div>
      </div>

      <section class="panel">
        <div class="panel-head">
          <span class="step" aria-hidden="true">✨</span>
          <h3>Wheel title</h3>
        </div>
        <p class="hint">Use any holiday or occasion. Players will see this at the top of the wheel page.</p>
        <form class="title-form" @submit.prevent="saveTitle">
          <input v-model="titleInput" placeholder="Merry Christmas Spin the Wheel" maxlength="60" autocomplete="off" aria-label="Wheel title">
          <button type="submit" class="primary" :disabled="loading === 'title' || !titleInput.trim()">
            {{ loading === 'title' ? 'Saving…' : 'Save title' }}
          </button>
        </form>
      </section>

      <section class="panel">
        <div class="panel-head">
          <span class="step" aria-hidden="true">1</span>
          <h3>Add a player</h3>
        </div>
        <form class="player-form" @submit.prevent="add">
          <input v-model="name" placeholder="Player name" maxlength="40" autocomplete="off" aria-label="Player name">
          <div class="spins-row">
            <div class="spin-field">
              <span class="field-label">Spins</span>
              <div class="stepper">
                <button type="button" aria-label="Decrease spins" @click="changeSpins(-1)">−</button>
                <input v-model.number="spins" type="number" min="1" inputmode="numeric" aria-label="Number of spins">
                <button type="button" aria-label="Increase spins" @click="changeSpins(1)">+</button>
              </div>
            </div>
            <button type="submit" class="primary create-btn" :disabled="loading === 'add' || !name.trim()">
              {{ loading === 'add' ? 'Creating…' : 'Create link' }}
            </button>
          </div>
        </form>
      </section>

      <section class="panel">
        <div class="panel-head">
          <span class="step" aria-hidden="true">2</span>
          <h3>Prizes on the wheel</h3>
        </div>
        <div class="prize-summary">
          <span>{{ rowsCount }} prize{{ rowsCount === 1 ? '' : 's' }} · <b>₱{{ rowsTotal }}</b></span>
          <span v-if="rowsDirty" class="unsaved">● Unsaved</span>
        </div>
        <p v-if="!rows.length" class="empty">No prizes yet. Add a prize below to refill the wheel.</p>
        <div v-else class="prize-list">
          <div v-for="(r, i) in rows" :key="i" class="prize-row">
            <div class="prize-fields">
              <label class="mini-field">
                <span>Price (₱)</span>
                <input v-model.number="r.price" type="number" min="1" inputmode="numeric" @input="rowsDirty = true">
              </label>
              <label class="mini-field">
                <span>Pcs</span>
                <input v-model.number="r.pcs" type="number" min="1" inputmode="numeric" @input="rowsDirty = true">
              </label>
            </div>
            <div class="prize-foot">
              <span class="line-total">Total <b>₱{{ (Number(r.price) || 0) * (Number(r.pcs) || 0) }}</b></span>
              <button type="button" class="remove-btn" :aria-label="`Remove ₱${r.price} prize`" @click="removeRow(i)">Remove</button>
            </div>
          </div>
        </div>
        <div class="prize-actions">
          <button type="button" class="ghost" @click="addRow">+ Add prize</button>
          <button type="button" class="primary" :disabled="loading === 'prizes' || !rows.length" @click="savePrizes">
            {{ loading === 'prizes' ? 'Saving…' : 'Save prizes' }}
          </button>
        </div>
      </section>

      <section class="panel">
        <div class="panel-head">
          <span class="step" aria-hidden="true">3</span>
          <h3>Players</h3>
          <span class="count-pill">{{ players.length }}</span>
        </div>
        <p v-if="!players.length" class="empty">No players yet. Add a player above to create their spin link.</p>
        <div v-else class="player-list">
          <article v-for="p in players" :key="p.id" class="player-card">
            <div class="player-top">
              <div class="avatar" aria-hidden="true">{{ initials(p.name) }}</div>
              <h4 class="player-name">{{ p.name }}</h4>
              <div class="spin-control">
                <span class="field-label">Spins left</span>
                <div class="stepper" role="group" :aria-label="`Adjust spins for ${p.name}`">
                  <button type="button" :disabled="loading === 'spins' || p.spins < 1" :aria-label="`Remove one spin from ${p.name}`" @click="changePlayerSpins(p.id, -1, p.name)">−</button>
                  <span class="spin-count" :class="{ none: p.spins < 1 }">{{ p.spins }}</span>
                  <button type="button" :disabled="loading === 'spins'" :aria-label="`Add one spin to ${p.name}`" @click="changePlayerSpins(p.id, 1, p.name)">+</button>
                </div>
              </div>
            </div>
            <div class="wins">
              <template v-if="p.wins?.length">
                <div class="wins-head">
                  <span class="wins-label">🎁 Won</span>
                  <span class="wins-total">Total <b>₱{{ playerTotalWon(p) }}</b></span>
                </div>
                <div class="win-chips">
                  <span v-for="(w, i) in p.wins" :key="i" class="win-chip">₱{{ w }}</span>
                </div>
              </template>
              <span v-else class="wins-none">No prizes won yet</span>
            </div>
            <div v-if="payStatus(p) !== 'none'" class="pay-row">
              <span
                class="pay-pill"
                :class="payStatus(p)"
                :title="payStatus(p) === 'partial' ? `₱${playerPaid(p)} paid of ₱${playerTotalWon(p)}` : undefined"
              >
                <template v-if="payStatus(p) === 'paid'">✓ Paid</template>
                <template v-else-if="payStatus(p) === 'partial'">Partial · ₱{{ playerBalance(p) }} left</template>
                <template v-else>Unpaid</template>
              </span>
              <button
                type="button"
                class="ghost pay-btn"
                :disabled="loading === 'paid'"
                :aria-label="`${payStatus(p) === 'paid' ? 'Undo paid' : 'Mark as paid'} for ${p.name}`"
                @click="markPaid(p.id, p.name, payStatus(p) !== 'paid')"
              >
                {{ payStatus(p) === 'paid' ? 'Undo paid' : 'Mark as paid' }}
              </button>
            </div>
            <div class="player-actions">
              <button type="button" class="primary copy-btn" :class="{ done: copied === p.id }" :aria-label="`Copy link for ${p.name}`" @click="copy(p.id)">
                {{ copied === p.id ? '✓ Copied' : 'Copy link' }}
              </button>
              <a class="btn ghost" :href="`/p/${p.id}`" target="_blank" rel="noopener" :aria-label="`Open player page for ${p.name}`">Open ↗</a>
              <button type="button" class="ghost remove-player" :disabled="loading === 'remove'" :aria-label="`Remove ${p.name}`" @click="removePlayer(p.id, p.name)">Remove</button>
            </div>
          </article>
        </div>
      </section>

      <section class="panel">
        <div class="panel-head">
          <span class="step" aria-hidden="true">📄</span>
          <h3>Export results</h3>
        </div>
        <p class="hint">Download all player results, prizes, and totals.</p>
        <div class="export-actions">
          <button type="button" class="primary" :disabled="!players.length" @click="exportCsv">Export CSV</button>
          <button type="button" class="primary" :disabled="!players.length || exporting" @click="exportPdf">
            {{ exporting ? 'Preparing…' : 'Export PDF' }}
          </button>
        </div>
      </section>

      <section class="panel controls">
        <h3>Game controls</h3>
        <p class="hint">Refresh syncs the latest spins. Reset deletes all players and refills the prizes.</p>
        <p v-if="storageLine" class="storage-line" :title="`Redis key: ${state.storage?.key ?? 'xmas:state'}`">{{ storageLine }}</p>
        <div class="controls-actions">
          <button type="button" class="ghost" :disabled="!!loading" @click="refresh">↻ Refresh</button>
          <button type="button" class="ghost danger-btn" :disabled="!!loading" @click="reset">Reset game</button>
        </div>
        <button type="button" class="logout-link" @click="logout">Log out of host panel</button>
      </section>
    </template>

    <Transition name="toast">
      <div v-if="toast" class="toast" role="status" aria-live="polite">{{ toast }}</div>
    </Transition>
  </section>
</template>

<style scoped>
:global(main:has(.admin)) { max-width: 540px; }

.admin {
  --pink: #c92063;
  --deep: #8a0f42;
  --ink: #6d0c35;
  --muted: #a34d70;
  --soft: #ffe4ee;
  --line: #ffd1e0;
  display: flex;
  flex-direction: column;
  gap: 14px;
  text-align: left;
}
.admin input,
.admin button,
.admin a.btn { margin: 0; font-family: inherit; }

/* Inputs */
.admin input[type="text"],
.admin input[type="password"],
.admin input[type="number"],
.admin input:not([type]) {
  width: 100%;
  height: 46px;
  padding: 0 14px;
  border: 2px solid #f8bcd1;
  border-radius: 14px;
  background: #fff;
  color: var(--ink);
  font-size: 16px;
  font-weight: 600;
  outline: none;
  appearance: none;
  -webkit-appearance: none;
  transition: border-color .15s, box-shadow .15s;
}
.admin input[type="number"]::-webkit-outer-spin-button,
.admin input[type="number"]::-webkit-inner-spin-button { -webkit-appearance: none; margin: 0; }
.admin input[type="number"] { -moz-appearance: textfield; appearance: textfield; }
.admin input:focus {
  border-color: var(--pink);
  box-shadow: 0 0 0 4px rgba(201, 32, 99, .14);
}
.admin input::placeholder { color: #c98ba1; font-weight: 500; }
.admin input:disabled { background: #fff5f8; opacity: .7; }

/* Buttons */
.admin button,
.admin a.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: 44px;
  padding: 0 14px;
  border: 2px solid var(--pink);
  border-radius: 14px;
  background: var(--pink);
  color: #fff;
  font-size: .92rem;
  font-weight: 700;
  line-height: 1.2;
  text-decoration: none;
  white-space: nowrap;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  transition: transform .12s ease, box-shadow .15s ease, background .15s ease, border-color .15s ease, color .15s ease;
}
.admin button:active:not(:disabled),
.admin a.btn:active { transform: translateY(1px) scale(.99); }
.admin button:disabled { opacity: .5; cursor: not-allowed; transform: none; }
.admin button:focus-visible,
.admin a.btn:focus-visible { outline: 3px solid #ff8fb8; outline-offset: 2px; }
.admin button.primary {
  border-color: var(--pink);
  background: linear-gradient(135deg, #d92b70, #b81e5b);
  color: #fff;
  box-shadow: 0 4px 12px rgba(201, 32, 99, .25);
}
.admin button.primary:hover:not(:disabled) { filter: brightness(1.06); }
.admin button.ghost,
.admin a.btn.ghost {
  background: #fff;
  border-color: #f4a9c4;
  color: #b81e5b;
  box-shadow: none;
}
.admin button.ghost:hover:not(:disabled),
.admin a.btn.ghost:hover { background: #fff0f5; border-color: #f48fb1; }
.admin button.block { width: 100%; }

/* Login */
.login-panel { text-align: center; padding: 28px 20px; }
.login-icon { font-size: 2.4rem; line-height: 1; }
.login-panel h2 {
  margin: 6px 0 6px;
  font-family: 'Mountains of Christmas', cursive;
  font-size: 2.2rem;
  line-height: 1.05;
  color: #b81e5b;
}
.hint { margin: 0; font-size: .86rem; line-height: 1.5; color: var(--muted); }
.login-form { display: flex; flex-direction: column; gap: 10px; margin-top: 18px; text-align: left; }
.pw-wrap { position: relative; }
.pw-wrap input { padding-right: 70px; }
.admin .pw-toggle {
  position: absolute;
  top: 50%;
  right: 6px;
  transform: translateY(-50%);
  min-height: 34px;
  height: 34px;
  padding: 0 10px;
  border: none;
  border-radius: 10px;
  background: var(--soft);
  color: #b81e5b;
  font-size: .78rem;
}
.admin .pw-toggle:hover { background: var(--line); }
.admin .pw-toggle:active:not(:disabled) { transform: translateY(-50%); }

/* Header */
.admin-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 0 2px; }
.admin-head h2 {
  margin: 0;
  font-family: 'Mountains of Christmas', cursive;
  font-size: 1.9rem;
  line-height: 1;
  color: #b81e5b;
}
.admin-head .sub { margin: 3px 0 0; font-size: .8rem; font-weight: 600; color: #b0517a; }
.admin .icon-btn {
  width: 42px;
  height: 42px;
  min-height: 42px;
  padding: 0;
  border-radius: 14px;
  font-size: 1.3rem;
  flex: none;
}
.icon-btn.spinning { animation: spin .8s linear infinite; }

/* Stats */
.stats { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
.stat {
  padding: 10px 6px;
  text-align: center;
  background: #fff;
  border: 1.5px solid var(--line);
  border-radius: 16px;
  box-shadow: 0 4px 12px rgba(184, 30, 91, .05);
}
.stat b { display: block; font-size: 1.3rem; line-height: 1.1; color: var(--pink); }
.stat span {
  display: block;
  margin-top: 3px;
  font-size: .64rem;
  font-weight: 700;
  line-height: 1.2;
  letter-spacing: .04em;
  text-transform: uppercase;
  color: var(--muted);
}
.stat small { display: block; margin-top: 3px; font-size: .68rem; font-weight: 600; color: #b87890; }

/* Panels */
.panel {
  background: #fffafc;
  border: 1.5px solid var(--line);
  border-radius: 22px;
  padding: 16px;
  box-shadow: 0 8px 24px rgba(184, 30, 91, .08);
}
.panel-head { display: flex; align-items: center; gap: 10px; margin-bottom: 12px; }
.step {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  flex: none;
  border-radius: 10px;
  background: var(--soft);
  color: var(--pink);
  font-size: .82rem;
  font-weight: 700;
}
.panel-head h3 { margin: 0; font-size: 1.02rem; font-weight: 700; letter-spacing: -.01em; color: var(--deep); }
.count-pill {
  margin-left: auto;
  padding: 2px 10px;
  border-radius: 99px;
  background: var(--soft);
  color: #b81e5b;
  font-size: .78rem;
  font-weight: 700;
}
.empty {
  margin: 0;
  padding: 18px 12px;
  text-align: center;
  background: #fff0f5;
  border: 1.5px dashed #f8bcd1;
  border-radius: 14px;
  color: var(--muted);
  font-size: .85rem;
  line-height: 1.5;
}

/* Wheel title */
.title-form { display: flex; align-items: center; gap: 8px; margin-top: 10px; }
.title-form input { flex: 1; min-width: 0; }
.title-form button { flex: none; padding: 0 14px; }

/* Add player */
.player-form { display: flex; flex-direction: column; gap: 10px; }
.spins-row { display: flex; align-items: flex-end; gap: 8px; }
.spin-field { flex: 0 0 132px; min-width: 0; }
.field-label {
  display: block;
  margin-bottom: 4px;
  font-size: .68rem;
  font-weight: 700;
  letter-spacing: .05em;
  text-transform: uppercase;
  color: var(--muted);
}
.stepper {
  display: flex;
  align-items: center;
  gap: 4px;
  height: 46px;
  padding: 2px;
  background: #fff;
  border: 2px solid #f8bcd1;
  border-radius: 14px;
  transition: border-color .15s, box-shadow .15s;
}
.stepper:focus-within { border-color: var(--pink); box-shadow: 0 0 0 4px rgba(201, 32, 99, .14); }
.admin .stepper input {
  flex: 1;
  width: 100%;
  min-width: 0;
  height: 38px;
  padding: 0;
  border: none;
  border-radius: 8px;
  background: transparent;
  box-shadow: none !important;
  text-align: center;
  font-weight: 700;
}
.admin .stepper button {
  width: 34px;
  height: 34px;
  min-height: 34px;
  padding: 0;
  flex: none;
  border: none;
  border-radius: 10px;
  background: var(--soft);
  color: #b81e5b;
  font-size: 1.15rem;
  line-height: 1;
}
.admin .stepper button:hover { background: var(--line); }
.create-btn { flex: 1; min-width: 0; padding: 0 12px; }

/* Prizes */
.prize-summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 10px;
  padding: 8px 12px;
  border-radius: 12px;
  background: #fff0f5;
  font-size: .83rem;
  font-weight: 600;
  color: var(--muted);
}
.prize-summary b { color: var(--pink); font-weight: 700; }
.unsaved { font-size: .72rem; font-weight: 700; color: #c92063; white-space: nowrap; }
.prize-list { display: flex; flex-direction: column; gap: 8px; margin-bottom: 12px; }
.prize-row {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 10px;
  background: #fff;
  border: 1.5px solid var(--line);
  border-radius: 16px;
}
.prize-fields { display: flex; gap: 8px; }
.mini-field { display: flex; flex-direction: column; gap: 3px; min-width: 0; flex: 1; }
.mini-field:first-child { flex: 1.15; }
.mini-field > span {
  font-size: .65rem;
  font-weight: 700;
  letter-spacing: .05em;
  text-transform: uppercase;
  color: var(--muted);
}
.admin .mini-field input { height: 42px; padding: 0 10px; border-radius: 12px; }
.prize-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.line-total { font-size: .8rem; font-weight: 600; color: var(--muted); }
.line-total b { margin-left: 2px; font-size: .95rem; font-weight: 700; color: #b81e5b; }
.admin .remove-btn {
  min-height: 34px;
  height: 34px;
  padding: 0 12px;
  border: 1.5px solid var(--line);
  border-radius: 10px;
  background: #fff0f5;
  color: #b81e5b;
  font-size: .76rem;
  box-shadow: none;
}
.admin .remove-btn:hover:not(:disabled) { background: #ffe0ea; border-color: #f4a9c4; }
.prize-actions { display: flex; gap: 8px; }
.prize-actions button { flex: 1; min-width: 0; padding: 0 10px; }

/* Players */
.player-list { display: flex; flex-direction: column; gap: 10px; }
.player-card {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 12px;
  background: #fff;
  border: 1.5px solid var(--line);
  border-radius: 16px;
  box-shadow: 0 4px 12px rgba(184, 30, 91, .05);
}
.player-top { display: flex; align-items: center; gap: 9px; }
.avatar {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 38px;
  flex: none;
  border: 1.5px solid #f8bcd1;
  border-radius: 50%;
  background: linear-gradient(135deg, var(--line), var(--soft));
  color: #b81e5b;
  font-size: .9rem;
  font-weight: 700;
}
.player-name {
  flex: 1;
  min-width: 0;
  margin: 0;
  font-size: 1rem;
  font-weight: 700;
  line-height: 1.25;
  color: var(--ink);
  overflow-wrap: anywhere;
}
.spin-control { display: flex; flex-direction: column; align-items: center; flex: none; }
.spin-control .field-label { margin-bottom: 3px; font-size: .58rem; letter-spacing: .04em; }
.spin-control .stepper {
  width: 108px;
  height: 41px;
  gap: 2px;
  padding: 2px;
  border-width: 1.5px;
  border-radius: 12px;
}
.admin .spin-control .stepper button {
  width: 32px;
  height: 32px;
  min-height: 32px;
  border-radius: 8px;
  font-size: 1rem;
}
.spin-count {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 0;
  font-size: .92rem;
  font-weight: 700;
  color: var(--ink);
  font-variant-numeric: tabular-nums;
}
.spin-count.none { color: #a0808c; }
.wins { display: flex; flex-direction: column; gap: 6px; }
.wins-head { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; }
.wins-label {
  font-size: .64rem;
  font-weight: 700;
  letter-spacing: .05em;
  text-transform: uppercase;
  color: var(--muted);
}
.wins-total { font-size: .72rem; font-weight: 700; color: #b87890; white-space: nowrap; }
.wins-total b {
  margin-left: 3px;
  font-size: .95rem;
  font-weight: 700;
  color: var(--pink);
  font-variant-numeric: tabular-nums;
}
.win-chips { display: flex; flex-wrap: wrap; gap: 5px; }
.win-chip {
  padding: 2px 8px;
  border: 1px solid var(--line);
  border-radius: 99px;
  background: #fff0f5;
  color: #b81e5b;
  font-size: .75rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}
.wins-none { font-size: .79rem; font-style: italic; color: #b87890; }
.pay-row { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; }
.pay-pill {
  display: inline-flex;
  align-items: center;
  padding: 3px 9px;
  border: 1.5px solid var(--pink);
  border-radius: 99px;
  background: #fff;
  color: var(--pink);
  font-size: .72rem;
  font-weight: 700;
  line-height: 1.3;
}
.pay-pill.partial { border-color: #d98a12; background: #fff8e6; color: #9a6400; }
.pay-pill.paid { border-color: #1e7a45; background: #1e7a45; color: #fff; }
.admin .pay-btn { min-height: 34px; height: 34px; margin-left: auto; padding: 0 11px; border-radius: 10px; font-size: .76rem; }
.player-actions { display: grid; grid-template-columns: 1.35fr 1fr 1fr; gap: 6px; }
.player-actions button,
.player-actions a.btn { min-height: 40px; padding: 0 6px; border-radius: 12px; font-size: .82rem; }
.admin .player-actions .remove-player {
  border-color: transparent;
  background: transparent;
  color: #a34d70;
  box-shadow: none;
}
.admin .player-actions .remove-player:hover:not(:disabled) {
  background: #fff0f3;
  border-color: #f4c9d6;
  color: #9c0f33;
}
.admin .copy-btn.done {
  border-color: #1e7a45;
  background: #1e7a45;
  box-shadow: 0 4px 12px rgba(30, 122, 69, .25);
}

/* Export */
.export-actions { display: flex; gap: 8px; margin-top: 10px; }
.export-actions button { flex: 1; min-width: 0; padding: 0 10px; }

/* Controls */
.controls { display: flex; flex-direction: column; gap: 10px; }
.controls h3 { margin: 0; font-size: .95rem; color: var(--deep); }
.storage-line {
  margin: 0;
  font-size: .74rem;
  font-weight: 600;
  line-height: 1.4;
  color: #b87890;
  font-variant-numeric: tabular-nums;
  overflow-wrap: anywhere;
}
.controls-actions { display: flex; gap: 8px; }
.controls-actions button { flex: 1; min-width: 0; padding: 0 10px; }
.admin .danger-btn { color: #a8103c; border-color: #f4b6c8; }
.admin .danger-btn:hover:not(:disabled) { background: #fff0f3; border-color: #e98aa6; }
.admin .logout-link {
  min-height: 36px;
  padding: 0;
  border: none;
  background: transparent;
  color: #b87890;
  font-size: .8rem;
  font-weight: 600;
  text-decoration: underline;
  box-shadow: none;
}
.admin .logout-link:hover { color: #b81e5b; background: transparent; }

/* Alert + toast */
.alert {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 10px 12px;
  border: 1.5px solid #ff9ab8;
  border-radius: 14px;
  background: #ffe8ee;
  color: #9c0f33;
  font-size: .85rem;
  font-weight: 700;
  line-height: 1.35;
}
.admin .alert-close {
  width: 30px;
  height: 30px;
  min-height: 30px;
  padding: 0;
  flex: none;
  border: none;
  border-radius: 9px;
  background: #ffffffaa;
  color: #9c0f33;
  font-size: .8rem;
  box-shadow: none;
}
.admin .alert-close:hover { background: #fff; }
.toast {
  position: fixed;
  left: 50%;
  bottom: 22px;
  z-index: 20;
  max-width: calc(100vw - 32px);
  padding: 10px 18px;
  border-radius: 99px;
  background: var(--deep);
  color: #fff;
  font-size: .85rem;
  font-weight: 700;
  text-align: center;
  box-shadow: 0 8px 24px rgba(138, 15, 66, .35);
  transform: translateX(-50%);
}
.toast-enter-active,
.toast-leave-active { transition: opacity .2s ease, transform .2s ease; }
.toast-enter-from,
.toast-leave-to { opacity: 0; transform: translate(-50%, 10px); }

@keyframes spin { to { transform: rotate(360deg); } }

@media (min-width: 440px) {
  .player-actions { gap: 7px; }
  .player-actions button,
  .player-actions a.btn { min-height: 42px; font-size: .85rem; }
}

@media (prefers-reduced-motion: reduce) {
  .icon-btn.spinning { animation: none; }
  .admin button,
  .admin a.btn { transition: none; }
}
</style>
