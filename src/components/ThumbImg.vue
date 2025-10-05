<script setup lang="ts">
import { ref, onMounted, watch, onBeforeUnmount } from 'vue'
import { mediaService } from '@/features/cleaner/services/mediaService'

const props = defineProps<{ uri: string; size?: number }>()
const src = ref<string | null>(null)
let aborted = false

async function load() {
  if (!props.uri) return
  const s = props.size ?? 200
  try {
    const dataUrl = await mediaService.getThumb(props.uri, s, s)
    if (!aborted) src.value = dataUrl
  } catch {}
}

onMounted(load)
watch(() => props.uri, load)
onBeforeUnmount(() => { aborted = true })
</script>

<template>
  <div class="thumb">
    <img v-if="src" :src="src" alt="" />
    <div v-else class="ph">...</div>
  </div>
</template>

<style scoped>
.thumb { width: 64px; height: 64px; overflow: hidden; border-radius: 6px; background: #f2f2f2; }
img { width: 100%; height: 100%; object-fit: cover; display: block; }
.ph { font-size: 12px; color: #888; display: grid; place-items: center; width: 100%; height: 100%; }
</style>