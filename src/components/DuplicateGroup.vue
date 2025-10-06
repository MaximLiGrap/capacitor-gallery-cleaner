<script setup lang="ts">
import { computed } from 'vue'
import ThumbImg from './ThumbImg.vue'
import type { MediaItem } from '@/capacitor/GalleryCleaner'

const props = defineProps<{
  uris: string[]
  itemByUri: Map<string, MediaItem>
  sharpByUri: Map<string, number>
  faceByUri?: Map<string, { faces: number; faceScore: number }>
  isSelected: (u: string) => boolean
  toggleSelect: (u: string) => void
  selectUris: (uris: string[]) => void
  deselectUris: (uris: string[]) => void
  thumbSize?: number
}>()
const emit = defineEmits<{ (e: 'open', index: number): void }>()

const size = computed(() => props.thumbSize ?? 112) // 112–120px удобно

function score(uri: string) {
  const it = props.itemByUri.get(uri)
  const sharp = props.sharpByUri.get(uri) ?? 0
  if (!it) return 0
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
function selectOthers() { props.selectUris(others.value) }
function clearSelectionInGroup() { props.deselectUris(props.uris) }
</script>

<template>
  <div class="group">
    <div class="row">
      <div
          class="tile"
          v-for="(u, idx) in uris"
          :key="u"
          :style="{ width: size + 'px', height: size + 'px' }"
      >
        <ThumbImg :uri="u" :size="size" class="clickable" @click="emit('open', idx)" />
        <!-- маленький чекбокс в правом нижнем углу -->
        <label class="chk" :title="isSelected(u) ? 'Снять выделение' : 'Выбрать'">
          <input type="checkbox" :checked="isSelected(u)" @change="toggleSelect(u)" />
        </label>
        <!-- бейдж "Лучшее" поменьше в левом верхнем углу -->
        <span v-if="u === bestUri" class="best">Лучшее</span>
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
.row { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 8px; }
.tile { position: relative; overflow: hidden; border-radius: 8px; }

.clickable { cursor: zoom-in; }

/* Компактный чекбокс в углу */
.chk {
  position: absolute; right: 6px; bottom: 6px;
  background: rgba(0,0,0,.45);
  border-radius: 8px;
  padding: 4px;
  line-height: 0;
}
.chk input {
  width: 18px; height: 18px;
  accent-color: #2d6cdf; /* поддерживается на новых WebView */
}

/* Бейдж "Лучшее" поменьше */
.best {
  position: absolute; left: 6px; top: 6px;
  background: rgba(45,108,223,.9);
  color: #fff; font-size: 11px; font-weight: 600;
  border-radius: 6px; padding: 2px 6px;
}

.actions { display: flex; gap: 6px; flex-wrap: wrap; }
.ghost { padding: 6px 10px; border: 1px solid #ddd; background: #fff; border-radius: 8px; }
.small { font-size: 12px; padding: 6px 8px; }
</style>