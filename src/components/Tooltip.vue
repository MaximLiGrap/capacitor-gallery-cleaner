<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from 'vue'

const props = withDefaults(defineProps<{
  text: string
  placement?: 'top' | 'bottom' | 'left' | 'right'
  maxWidth?: string
}>(), {
  placement: 'top',
  maxWidth: '280px'
})

const open = ref(false)
let rootEl: HTMLElement | null = null
function onDocClick(e: MouseEvent) {
  if (!rootEl) return
  if (!rootEl.contains(e.target as Node)) open.value = false
}
function toggle() { open.value = !open.value }

onMounted(() => {
  rootEl = (document.currentScript as any)?.parentElement ?? null
  document.addEventListener('click', onDocClick, true)
})
onBeforeUnmount(() => {
  document.removeEventListener('click', onDocClick, true)
})
</script>

<template>
  <span class="tooltip" @click.stop="">
    <span class="trigger" @click="toggle">
      <slot name="trigger">
        <button class="icon" aria-label="Показать подсказку">ℹ️</button>
      </slot>
    </span>
    <div
        v-if="open"
        class="bubble"
        :class="placement"
        role="tooltip"
        :style="{ maxWidth }"
    >
      {{ text }}
    </div>
  </span>
</template>

<style scoped>
.tooltip { position: relative; display: inline-flex; }
.icon { background: transparent; border: 1px solid #ddd; border-radius: 8px; padding: 4px 8px; cursor: pointer; }
.bubble {
  position: absolute; z-index: 3000;
  background: #111; color: #fff;
  padding: 8px 10px; border-radius: 8px;
  font-size: 12px; line-height: 1.3;
  box-shadow: 0 6px 20px rgba(0,0,0,.25);
  white-space: normal;
}
.bubble.top { bottom: calc(100% + 8px); left: 50%; transform: translateX(-50%); }
.bubble.bottom { top: calc(100% + 8px); left: 50%; transform: translateX(-50%); }
.bubble.left { right: calc(100% + 8px); top: 50%; transform: translateY(-50%); }
.bubble.right { left: calc(100% + 8px); top: 50%; transform: translateY(-50%); }
</style>