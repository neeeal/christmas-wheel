<script setup lang="ts">
const password = ref(''), name = ref(''), spins = ref(1)
const state = ref<any>(null), error = ref(''), copied = ref('')

async function call(action: string, extra = {}) {
  try {
    state.value = await $fetch('/api/admin', { method: 'POST', body: { password: password.value, action, ...extra } })
    error.value = ''
    return true
  } catch (e: any) { error.value = e.data?.statusMessage || 'Something went wrong' }
}
async function add() { if (await call('add', { name: name.value, spins: spins.value })) name.value = '' }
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
      <label>Spins <input v-model.number="spins" type="number" min="1"></label>
      <button @click="add">Create link</button>
      <p>Prizes left: {{ state.pool.length }} (₱{{ state.pool.reduce((a: number, b: number) => a + b, 0) }})</p>
      <div v-for="(p, id) in state.players" :key="id" class="row">
        <span><b>{{ p.name }}</b><br>{{ p.spins }} spins left. Won: {{ p.wins.join(', ') || 'nothing yet' }}</span>
        <span>
          <button @click="copy(String(id))">{{ copied === id ? 'Copied!' : 'Copy link' }}</button>
          <a :href="`/p/${id}`" target="_blank">Open</a>
          <button class="ghost" @click="call('remove', { id })">Remove</button>
        </span>
      </div>
      <button class="ghost" @click="call('list')">Refresh</button>
      <button class="ghost" @click="reset">Reset game</button>
    </template>
    <p v-if="error" class="error">{{ error }}</p>
  </section>
</template>
