<script setup lang="ts">
import { ref, onMounted, watch, onBeforeUnmount, computed } from 'vue'
import { mediaService } from '@/features/cleaner/services/mediaService'

const props = defineProps<{ uri: string; size?: number; rounded?: boolean }>()
const boxStyle = computed(() => {
  const s = props.size ?? 96
  return { width: `${s}px`, height: `${s}px` }
})

const src = ref<string | null>(null)
let aborted = false

async function load() {
  if (!props.uri) return
  try {
    const s = props.size ?? 96
    // берём миниатюру больше реального бокса, чтобы выглядело чётко
    const req = Math.min(2048, s * 2)
    const dataUrl = await mediaService.getThumb(props.uri, req, req)
    if (!aborted) src.value = dataUrl
  } catch {}
}

onMounted(load)
watch(() => props.uri, load)
watch(() => props.size, load)
onBeforeUnmount(() => { aborted = true })
</script>

<template>
  <div class="thumb" :style="boxStyle" :class="{ rounded: !!rounded }">
    <img v-if="src" :src="src" alt="" />
    <div v-else class="ph">...</div>
  </div>
</template>

<style scoped>
.thumb {
  overflow: hidden;
  border-radius: 8px;
  background: #f2f2f2;
}
.thumb.rounded { border-radius: 12px; }
img {
  width: 100%;
  height: 100%;
  object-fit: cover; /* заполняем без искажений */
  display: block;
}
.ph {
  font-size: 12px; color: #888;
  display: grid; place-items: center; width: 100%; height: 100%;
}
</style>