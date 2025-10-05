<script setup lang="ts">
import { computed } from 'vue'
import ThumbImg from './ThumbImg.vue'
import type { MediaItem } from '@/capacitor/GalleryCleaner'

const props = defineProps<{
  uris: string[]
  itemByUri: Map<string, MediaItem>
  sharpByUri: Map<string, number>
}>()
const emit = defineEmits<{ (e: 'deleteRest', uris: string[]): void }>()

function score(uri: string) {
  const it = props.itemByUri.get(uri)
  const sharp = props.sharpByUri.get(uri) ?? 0
  if (!it) return 0
  // Чем выше резкость и размер, тем лучше
  return sharp * 1.0 + (it.width * it.height) / 1e6 + it.size / (1024 * 1024) * 0.1
}

const bestUri = computed(() => {
  let best = props.uris[0], bestScore = -Infinity
  for (const u of props.uris) {
    const s = score(u)
    if (s > bestScore) { best = u; bestScore = s }
  }
  return best
})
const others = computed(() => props.uris.filter(u => u !== bestUri.value))
</script>

<template>
  <div class="group">
    <div class="row">
      <ThumbImg v-for="u in uris" :key="u" :uri="u" />
    </div>
    <button class="danger small" @click="emit('deleteRest', others)">
      В корзину все, кроме лучшего
    </button>
  </div>
</template>

<style scoped>
.group { border: 1px dashed #ddd; padding: 8px; border-radius: 8px; }
.row { display: flex; flex-wrap: wrap; gap: 4px; margin-bottom: 8px; }
.danger { background: #e23d3d; color: #fff; border: 0; padding: 8px 12px; border-radius: 8px; }
.small { font-size: 12px; padding: 6px 8px; }
</style>