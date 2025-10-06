<script setup lang="ts">
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { mediaService } from '@/features/cleaner/services/mediaService'
import { StatusBar } from '@capacitor/status-bar'
import { App } from '@capacitor/app'

const vw = ref(window.innerWidth)
const vh = ref(window.innerHeight)
const index = ref(0)

type Meta = {
  width?: number
  height?: number
  size?: number
  dateTaken?: number
  bucket?: string
  mime?: string
}

const props = defineProps<{
  uris: string[]
  start?: number
  isSelected: (u: string) => boolean
  toggleSelect: (u: string) => void
  getMeta: (u: string) => Meta | undefined
}>()
const emit = defineEmits<{
  (e: 'close'): void
  (e: 'deleteCurrent', uri: string): void
}>()

watch(() => props.start, (s) => {
  if (typeof s === 'number') index.value = Math.min(Math.max(0, s), props.uris.length - 1)
})

const images = ref<Record<string, string>>({})
const loading = ref(false)

// Слайдер (когда scale=1)
const slideDx = ref(0)
const slideAnim = ref(false)
let slideStartX = 0
let slideDragging = false

// Зум/пан
const scale = ref(1)
const minScale = 1
const maxScale = 4
const tx = ref(0)
const ty = ref(0)
let panStartX = 0
let panStartY = 0
let panStartTx = 0
let panStartTy = 0

// Pinch
let pinchActive = false
let pinchStartDist = 0
let pinchStartScale = 1

// double tap
let lastTap = 0

const currentUri = computed(() => props.uris[index.value])
const currentMeta = computed(() => props.getMeta(currentUri.value) || {})

// натуральные размеры изображений при загрузке
// 1) Натуральные размеры изображений
const natural = ref<Record<string, { w: number; h: number }>>({})
function onImgLoad(u: string, e: Event) {
  const img = e.target as HTMLImageElement
  natural.value[u] = { w: img.naturalWidth, h: img.naturalHeight }
}


// 2) Базовый размер “вписанного” изображения при scale=1
function baseFitDims(u: string) {
  const n = natural.value[u]
  if (!n || !n.w || !n.h) return { w: Math.min(vw.value, vh.value), h: Math.min(vh.value, vw.value) }
  const r = Math.min(vw.value / n.w, vh.value / n.h)
  return { w: n.w * r, h: n.h * r }
}



function clamp(n: number, a: number, b: number) {
  return Math.min(b, Math.max(a, n))
}
// 3) Кламп панорамирования от базового размера текущего кадра
function clampPan() {
  const u = currentUri.value
  const base = baseFitDims(u)
  const maxX = Math.max(0, (scale.value - 1) * base.w / 2)
  const maxY = Math.max(0, (scale.value - 1) * base.h / 2)
  tx.value = Math.max(-maxX, Math.min(maxX, tx.value))
  ty.value = Math.max(-maxY, Math.min(maxY, ty.value))
}


function resetView() {
  scale.value = 1
  tx.value = 0
  ty.value = 0
  slideDx.value = 0
}

async function ensureLoaded(i: number, size = 1600) {
  if (i < 0 || i >= props.uris.length) return
  const uri = props.uris[i]
  if (images.value[uri]) return
  try {
    const  dataUrl = await mediaService.getThumb(uri, size, size)
    images.value = { ...images.value, [uri]: dataUrl }
  } catch {}
}
async function loadAround() {
  loading.value = true
  await ensureLoaded(index.value, 2000)
  await Promise.all([ensureLoaded(index.value - 1), ensureLoaded(index.value + 1)])
  loading.value = false
}
watch(() => index.value, () => {
  resetView()
  loadAround()
})
watch(() => props.uris, () => {
  index.value = Math.min(index.value, props.uris.length - 1)
  loadAround()
})

onMounted(async () => {
  // надежнее всего спрятать статус‑бар
  try { await StatusBar.hide() } catch {
    // фолбэк: отключить overlay, если hide недоступен
    try { await StatusBar.setOverlaysWebView({ overlay: false }) } catch {}
  }
  backSub = await App.addListener('backButton', () => emit('close'))
  window.addEventListener('resize', onResize)
  window.addEventListener('keydown', onKey)
})

onBeforeUnmount(async () => {
  try { await StatusBar.show() } catch {
    try { await StatusBar.setOverlaysWebView({ overlay: true }) } catch {}
  }
  backSub?.remove?.()
  window.removeEventListener('resize', onResize)
  window.removeEventListener('keydown', onKey)
})



// Touch handlers: отличаем pinch/pan/slide
function onTouchStart(e: TouchEvent) {
  if (e.touches.length === 2) {
    pinchActive = true
    pinchStartDist = dist(e.touches[0], e.touches[1])
    pinchStartScale = scale.value
  } else if (e.touches.length === 1) {
    const t = e.touches[0]
    if (scale.value > 1) {
      panStartX = t.clientX; panStartY = t.clientY
      panStartTx = tx.value; panStartTy = ty.value
    } else {
      slideDragging = true
      slideAnim.value = false
      slideStartX = t.clientX
      slideDx.value = 0
    }
  }
}
function onTouchMove(e: TouchEvent) {
  if (pinchActive && e.touches.length === 2) {
    const d = dist(e.touches[0], e.touches[1])
    scale.value = clamp(pinchStartScale * (d / pinchStartDist), minScale, maxScale)
    clampPan()
  } else if (!pinchActive && e.touches.length === 1) {
    const t = e.touches[0]
    if (scale.value > 1) {
      tx.value = panStartTx + (t.clientX - panStartX)
      ty.value = panStartTy + (t.clientY - panStartY)
      clampPan()
    } else if (slideDragging) {
      slideDx.value = t.clientX - slideStartX
    }
  }
}
function onTouchEnd(e: TouchEvent) {
  if (pinchActive && e.touches.length < 2) {
    pinchActive = false
    return
  }
  if (scale.value > 1) return
  if (!slideDragging) return
  slideDragging = false
  const threshold = Math.max(60, vw.value * 0.15)
  if (slideDx.value < -threshold) next()
  else if (slideDx.value > threshold) prev()
  else {
    slideAnim.value = true; slideDx.value = 0
    setTimeout(() => { slideAnim.value = false }, 200)
  }
}

function dist(a: Touch, b: Touch) {
  const dx = a.clientX - b.clientX
  const dy = a.clientY - b.clientY
  return Math.hypot(dx, dy)
}

function prev() {
  if (index.value > 0) {
    slideAnim.value = true; index.value -= 1; slideDx.value = 0
    setTimeout(() => slideAnim.value = false, 200)
  } else {
    slideAnim.value = true; slideDx.value = 0; setTimeout(() => slideAnim.value = false, 200)
  }
}
function next() {
  if (index.value < props.uris.length - 1) {
    slideAnim.value = true; index.value += 1; slideDx.value = 0
    setTimeout(() => slideAnim.value = false, 200)
  } else {
    slideAnim.value = true; slideDx.value = 0; setTimeout(() => slideAnim.value = false, 200)
  }
}

function onMouseDown(e: MouseEvent) {
  if (scale.value <= 1) return
  e.preventDefault()
  slideDragging = false
  panStartX = e.clientX; panStartY = e.clientY
  panStartTx = tx.value; panStartTy = ty.value
  window.addEventListener('mousemove', onMouseMove)
  window.addEventListener('mouseup', onMouseUp)
}
function onMouseMove(e: MouseEvent) {
  tx.value = panStartTx + (e.clientX - panStartX)
  ty.value = panStartTy + (e.clientY - panStartY)
  clampPan()
}
function onMouseUp() {
  window.removeEventListener('mousemove', onMouseMove)
  window.removeEventListener('mouseup', onMouseUp)
}

function onToggleSelect() {
  const u = currentUri.value
  if (u) props.toggleSelect(u)
}
function onDelete() {
  const u = currentUri.value
  if (u) emit('deleteCurrent', u)
}

const railStyle = computed(() => {
  const base = -index.value * vw.value + (scale.value > 1 ? 0 : slideDx.value)
  return {
    transform: `translateX(${base}px)`,
    transition: slideAnim.value ? 'transform .2s ease' : 'none'
  }
})
// стиль для картинки
const imgStyle = computed(() => ({
  transform: `translate(${tx.value}px, ${ty.value}px) scale(${scale.value})`,
  transformOrigin: 'center center',
}))
const dots = computed(() => props.uris.map((u, i) => ({
  uri: u,
  current: i === index.value,
  checked: props.isSelected(u)
})))
const full = ref<Record<string, string>>({})
const fullRequesting = ref<Record<string, boolean>>({})

async function ensureFullAt(i: number) {
  if (i < 0 || i >= props.uris.length) return
  const u = props.uris[i]
  if (full.value[u] || fullRequesting.value[u]) return
  try {
    fullRequesting.value = { ...fullRequesting.value, [u]: true }
    const web = await mediaService.getFullResWebPath(u)
    full.value = { ...full.value, [u]: web }
  } finally {
    const copy = { ...fullRequesting.value }; delete copy[u]; fullRequesting.value = copy
  }
}
function wantFullIfZoomed() {
  if (scale.value >= 2) {
    ensureFullAt(index.value)
    ensureFullAt(index.value + 1)
    ensureFullAt(index.value - 1)
  }
}
watch(() => scale.value, wantFullIfZoomed)
watch(() => index.value, () => { resetView(); loadAround(); /* full подгрузится при зуме */ })

function onDoubleTap() {
  const now = Date.now()
  if (now - lastTap < 300) {
    if (scale.value === 1) { scale.value = 2.5; wantFullIfZoomed() }
    else { scale.value = 1; tx.value = 0; ty.value = 0 }
  }
  lastTap = now
}

function onWheel(e: WheelEvent) {
  e.preventDefault()
  const dir = e.deltaY > 0 ? -1 : 1
  scale.value = clamp(scale.value + dir * 0.2, minScale, maxScale)
  clampPan()
  wantFullIfZoomed()
}

const srcFor = (u: string) => full.value[u] || images.value[u]
const isFullReady = (u: string) => !!full.value[u]

// 4) Стиль обертки для каждого слайда: фиксируем базовые w/h, трансформ только для текущего
function zoomStyle(u: string, i: number) {
  const base = baseFitDims(u)
  const isCurrent = i === index.value
  const t = isCurrent ? `translate(${tx.value}px, ${ty.value}px) scale(${scale.value})` : 'translate(0px,0px) scale(1)'
  return {
    width: `${base.w}px`,
    height: `${base.h}px`,
    transform: t,
    transformOrigin: 'center center',
    willChange: 'transform'
  }
}

// 5) Статус‑бар прячем на время вьювера + кнопка Назад
let backSub: { remove: () => void } | null = null

function onResize() { vw.value = window.innerWidth; vh.value = window.innerHeight; clampPan() }
function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape') emit('close')
  if (e.key === 'ArrowLeft') prev()
  if (e.key === 'ArrowRight') next()
}
</script>

<template>
  <div
      class="fs"
      @touchstart.passive="onTouchStart"
      @touchmove.passive="onTouchMove"
      @touchend.passive="onTouchEnd"
      @wheel.passive="onWheel"
      @dblclick="onDoubleTap"
  >
    <header class="bar top">
      <button class="icon" @click="$emit('close')">✖</button>
      <div class="title">{{ index + 1 }} / {{ uris.length }}</div>
      <div class="actions">
        <button class="icon" @click="onToggleSelect">
          {{ isSelected(currentUri) ? '✅ Выбрано' : '☐ Выбрать' }}
        </button>
        <button class="icon" :class="{ active: isFullReady(currentUri) }" @click="ensureFullAt(index)">
          <span v-if="isFullReady(currentUri)">HD</span>
          <span v-else>🔍 HD</span>
        </button>
        <button class="icon danger" @click="onDelete">🗑️ Удалить</button>
      </div>
    </header>

    <div class="rail" :style="railStyle" @mousedown="onMouseDown">
      <div class="slide" v-for="(u, i) in uris" :key="u">
        <div class="zoom" :style="zoomStyle(u, i)">
          <img :src="srcFor(u)" v-if="srcFor(u)" @load="onImgLoad(u, $event)" />
          <div v-else class="loading">Загрузка…</div>
        </div>
      </div>
    </div>

    <footer class="bar bottom">
      <div class="meta">
        <template v-if="currentMeta">
          <span v-if="currentMeta.width && currentMeta.height">{{ currentMeta.width }}×{{ currentMeta.height }}</span>
<!--          <span v-if="currentMeta.size">• {{ fmtBytes(currentMeta.size) }}</span>-->
<!--          <span v-if="currentMeta.dateTaken">• {{ fmtDate(currentMeta.dateTaken) }}</span>-->
          <span v-if="currentMeta.bucket">• {{ currentMeta.bucket }}</span>
          <span v-if="currentMeta.mime">• {{ currentMeta.mime }}</span>
        </template>
      </div>
      <div class="dots">
        <button
            v-for="(d, i) in dots"
            :key="d.uri"
            class="dot"
            :class="{ current: d.current, checked: d.checked }"
            @click="index = i"
            :title="d.checked ? 'Выбрано' : 'Не выбрано'"
        />
      </div>
    </footer>
  </div>
</template>

<style scoped>
.fs {
  position: fixed; inset: 0; background: #000; color: #fff; z-index: 5000;
  touch-action: none;
}
.bar.top, .bar.bottom {
  position: absolute; left: 0; right: 0; height: 48px;
  display: flex; align-items: center; justify-content: space-between;
  padding: 0 8px;
}

.bar.top { top: 0; background: linear-gradient(to bottom, rgba(0,0,0,.6), transparent);
  padding-top: calc(8px + env(safe-area-inset-top, 0px)); /* безопасная зона */
}
.bar.bottom { bottom: 0; background: linear-gradient(to top, rgba(0,0,0,.6), transparent);
  padding-bottom: calc(8px + env(safe-area-inset-bottom, 0px));
}
.icon { background: rgba(255,255,255,.1); border: 0; color: #fff; padding: 6px 10px; border-radius: 8px; }
.icon.danger { background: rgba(226,61,61,.8); }
.title { font-weight: 600; }

.rail { position: absolute; top: 0; left: 0; height: 100%; display: flex; }
.slide { width: 100vw; height: 100vh; display: flex; align-items: center; justify-content: center; overflow: hidden; }
.slide img {
  /* ключевые строки против искажения */
  width: auto;
  height: auto;
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
  will-change: transform;
  transform-origin: center center;
}

.loading { color: #aaa; font-size: 14px; }

.meta { color: #ddd; font-size: 12px; display: flex; gap: 8px; align-items: center; }
.dots { display: flex; gap: 6px; align-items: center; }
.dot {
  width: 8px; height: 8px; border-radius: 50%;
  background: rgba(255,255,255,.5); border: 0;
}
.dot.current { background: #fff; }
.dot.checked { outline: 2px solid #4caf50; }
.icon.active { background: rgba(76, 175, 80, .8); }


.fs { position: fixed; inset: 0; background: #000; color: #fff; z-index: 5000; touch-action: none; }

.bar.top, .bar.bottom {
  position: absolute; left: 0; right: 0; height: 48px;
  display: flex; align-items: center; justify-content: space-between; padding: 0 8px;
  z-index: 2;
}
.bar.top {
  top: 0;
  background: linear-gradient(to bottom, rgba(0,0,0,.55), transparent);
  /* запас на вырезы (iOS) — на Android обычно 0 */
  padding-top: calc(8px + env(safe-area-inset-top, 0px));
}
.bar.bottom {
  bottom: 0;
  background: linear-gradient(to top, rgba(0,0,0,.55), transparent);
  padding-bottom: calc(8px + env(safe-area-inset-bottom, 0px));
}

.rail { position: absolute; top: 0; left: 0; height: 100%; display: flex; }
.slide { width: 100vw; height: 100vh; display: flex; align-items: center; justify-content: center; overflow: hidden; }
.zoom  { display: flex; align-items: center; justify-content: center; }

.slide img {
  /* Картинка заполняет базовую коробку .zoom без искажений */
  width: 100%;
  height: 100%;
  object-fit: contain;
  display: block;
  /* трансформ висит на .zoom, не на img */
}




</style>