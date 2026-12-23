<script setup lang="ts">
const password = ref(''), name = ref(''), spins = ref(1)
const state = ref<any>(null), error = ref(''), copied = ref('')
const rows = ref<{ price: number; pcs: number }[]>([])

function syncRows() {
  const counts = new Map<number, number>()
  for (const p of state.value?.pool ?? []) counts.set(p, (counts.get(p) ?? 0) + 1)
  rows.value = [...counts].map(([price, pcs]) => ({ price, pcs }))
}
async function call(action: string, extra = {}) {
  try {
    state.value = await $fetch('/api/admin', { method: 'POST', body: { password: password.value, action, ...extra } })
    error.value = ''
    syncRows()
    return true
  } catch (e: any) { error.value = e.data?.statusMessage || 'Something went wrong' }
}
async function add() { if (await call('add', { name: name.value, spins: spins.value })) name.value = '' }
const savePrizes = () => call('prizes', {
  prizes: rows.value.flatMap(r => Array(Math.max(0, Math.floor(Number(r.pcs) || 0))).fill(Number(r.price) || 0))
})
async function copy(id: string) {
  await navigator.clipboard.writeText(`${location.origin}/p/${id}`)
  copied.value = id
}
const reset = () => confirm('Delete all players and refill the prizes?') && call('reset')
</script>

<template>
  <section class="card">
    <template v-if="!state">
      <h2>Host login</h2>
      <input v-model="password" type="password" placeholder="Password" @keyup.enter="call('list')">
      <button @click="call('list')">Open host panel</button>
    </template>
    <template v-else>
      <h2>Add a player</h2>
      <input v-model="name" placeholder="Player name">
      <div class="add-player">
        <label class="spins">Spins <input v-model.number="spins" type="number" min="1"></label>
        <button @click="add">Create link</button>
      </div>
      <h2>Prizes on the wheel</h2>
      <p>Prizes left: {{ state.pool.length }} (₱{{ state.pool.reduce((a: number, b: number) => a + b, 0) }})</p>
      <table class="prizes">
        <thead><tr><th>Price</th><th>Pcs</th><th>Total</th><th></th></tr></thead>
        <tbody>
          <tr v-for="(r, i) in rows" :key="i">
            <td>₱ <input v-model.number="r.price" type="number" min="1"></td>
            <td><input v-model.number="r.pcs" type="number" min="1"></td>
            <td>₱{{ (Number(r.price) || 0) * (Number(r.pcs) || 0) }}</td>
            <td><button class="ghost" @click="rows.splice(i, 1)">Remove</button></td>
          </tr>
        </tbody>
      </table>
      <button class="ghost" @click="rows.push({ price: 50, pcs: 1 })">Add prize</button>
      <button @click="savePrizes">Save prizes</button>
      <div v-for="(p, id) in state.players" :key="id" class="row">
        <span><b>{{ p.name }}</b><br>{{ p.spins }} spins left. Won: {{ p.wins.join(', ') || 'nothing yet' }}</span>
        <span class="actions">
          <button @click="copy(String(id))">{{ copied === id ? 'Copied!' : 'Copy link' }}</button>
          <a class="btn ghost" :href="`/p/${id}`" target="_blank">Open</a>
          <button class="ghost" @click="call('remove', { id })">Remove</button>
        </span>
      </div>
      <button class="ghost" @click="call('list')">Refresh</button>
      <button class="ghost" @click="reset">Reset game</button>
    </template>
    <p v-if="error" class="error">{{ error }}</p>
  </section>
</template>
