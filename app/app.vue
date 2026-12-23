<script setup lang="ts">
import { DEFAULT_THEME, normalizeTheme, resolveTheme, themeStyleString, type Theme } from '#shared/utils/theme'

const title = useState('wheel-title', () => 'Merry Christmas Spin the Wheel')
const theme = useState<Theme>('theme', () => normalizeTheme(DEFAULT_THEME))
const { data } = await useFetch<{ title: string; theme: Theme }>('/api/settings')
if (data.value?.title) title.value = data.value.title
if (data.value?.theme) theme.value = normalizeTheme(data.value.theme)
const resolved = computed(() => resolveTheme(theme.value))
const themeStyle = computed(() => themeStyleString(theme.value))
useHead({
  title: () => title.value,
  htmlAttrs: { style: themeStyle }
})
</script>

<template>
  <div class="falling" aria-hidden="true">
    <i v-for="n in 40" :key="n" :style="{ left: (n * 37 % 100) + '%', fontSize: (14 + (n % 5) * 4) + 'px', animationDelay: -(n * 1.3 % 12) + 's', animationDuration: 8 + (n % 6) + 's', opacity: 0.5 + (n % 4) * 0.15 }">{{ resolved.emoji.falling }}</i>
  </div>
  <div v-if="resolved.lights" class="lights" aria-hidden="true"><b v-for="n in 16" :key="n" :style="{ animationDelay: (n % 4) * 0.3 + 's' }" /></div>
  <main>
    <h1>{{ title }}</h1>
    <br></br>
    <p class="host">{{ resolved.footer }}</p>
    <br> </br>
    <NuxtPage />
  </main>
</template>
