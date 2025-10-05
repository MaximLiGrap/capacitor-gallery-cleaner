<script setup lang="ts">
import { computed } from 'vue'
import ThumbImg from './ThumbImg.vue'
import type { MediaItem } from '@/capacitor/GalleryCleaner'

const props = defineProps<{
  uris: string[]
  itemByUri: Map<string, MediaItem>
  sharpByUri: Map<string, number>
  isSelected: (u: string) => boolean
  toggleSelect: (u: string) => void
  selectUris: (uris: string[]) => void
  deselectUris: (uris: string[]) => void
}>()

const emit = defineEmits<{ (e: 'open', index: number): void }>()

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

function selectOthers() {
  props.selectUris(others.value)
}
function clearSelectionInGroup() {
  props.deselectUris(props.uris)
}
</script>

<template>
  <div class="group">
    <div class="row">
      <div class="tile" v-for="(u, idx) in uris" :key="u">
        <ThumbImg :uri="u" class="clickable" @click="emit('open', idx)" />
        <label class="chk">
          <input type="checkbox" :checked="isSelected(u)" @change="toggleSelect(u)" />
          <span v-if="u === bestUri" class="best">Лучшее</span>
        </label>
      </div>
    </div>
    <div class="actions">
      <button class="ghost small" @click="selectOthers()">Выбрать все, кроме лучшего</button>
      <button class="ghost small" @click="clearSelectionInGroup()">Снять выделение в группе</button>
    </div>
  </div>
</template>

<style scoped>
.group { border: 1px dashed #ddd; padding: 8px; border-radius: 8px; }
.row { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 8px; }
.tile { position: relative; width: 64px; height: 64px; }
.clickable { cursor: zoom-in; }
.chk {
  position: absolute; left: 4px; top: 4px;
  display: flex; gap: 4px; align-items: center;
  background: rgba(255,255,255,.9); border-radius: 6px; padding: 2px 6px;
  font-size: 11px;
}
.chk input { width: 14px; height: 14px; }
.best {
  background: #2d6cdf; color: #fff; border-radius: 4px; padding: 1px 4px;
}
.actions { display: flex; gap: 6px; flex-wrap: wrap; }
.ghost { padding: 6px 10px; border: 1px solid #ddd; background: #fff; border-radius: 8px; }
.small { font-size: 12px; padding: 6px 8px; }
</style>