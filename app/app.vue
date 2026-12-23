<script setup lang="ts">
const title = useState('wheel-title', () => 'Merry Christmas Spin the Wheel')
const { data } = await useFetch<{ title: string }>('/api/settings')
if (data.value?.title) title.value = data.value.title
useHead({ title: () => title.value })
</script>

<template>
  <div class="snow" aria-hidden="true">
    <i v-for="n in 40" :key="n" :style="{ left: (n * 37 % 100) + '%', width: (6 + (n % 5) * 3) + 'px', height: (6 + (n % 5) * 3) + 'px', animationDelay: -(n * 1.3 % 12) + 's', animationDuration: 8 + (n % 6) + 's', opacity: 0.5 + (n % 4) * 0.15 }" />
  </div>
  <div class="lights" aria-hidden="true"><b v-for="n in 16" :key="n" :style="{ animationDelay: (n % 4) * 0.3 + 's' }" /></div>
  <main>
    <h1>{{ title }}</h1>
    <br></br>
    <p class="host">🎀 Hosted by K&amp;N 🎀</p>
    <br> </br>
    <NuxtPage />
  </main>
</template>
