import { reactive, computed } from 'vue'
import { mediaService } from '../services/mediaService'
import { groupNearDuplicates } from '../utils/groupNearDuplicates'
import type { ScanState } from '../types'
import type { MediaItem } from '@/capacitor/GalleryCleaner'
import { getKnownMetrics, saveMetrics } from '../services/metricsService'


function isScreenshotPath(s?: string) {
     const x = (s || '').toLowerCase()
    return x.includes('screenshot') || x.includes('скрин')
    }
function isScreenshot(it: MediaItem) {
     return isScreenshotPath(it.bucket) || isScreenshotPath(it.relPath)
}

const state = reactive<ScanState>({
    ready: false,
    scanning: false,
    progress: 0,
    items: [],
    dupGroups: [],
    blurry: [],
    bigVideos: [],
    sharpByUri: new Map()
})
let abortScan = false
function cancelScan()
{abortScan = true
}

const itemByUri = computed(() => {
    const m = new Map<string, MediaItem>()
    for (const it of state.items) m.set(it.uri, it)
    return m
})

    // Списки скриншотов
    const screenshots = computed(() => state.items.filter(isScreenshot))
    const OLD_DAYS = 30
    const oldScreenshots = computed(() => {
          const cutoff = Date.now() - OLD_DAYS * 24 * 60 * 60 * 1000
             return screenshots.value.filter(it => (it.dateTaken || 0) < cutoff)
            })

    // Точный подсчёт без двойного учёта: берём объединение URI
        const freedPotential = computed(() => {
      const delUris = new Set<string>()
          // Дубликаты: оставляем самый большой файл в группе
          for (const g of state.dupGroups) {
            const inGroup = g.map(u => itemByUri.value.get(u)).filter(Boolean) as MediaItem[]
                if (inGroup.length <= 1) continue
            const sorted = [...inGroup].sort((a, b) => b.size - a.size)
                for (let i = 1; i < sorted.length; i++) delUris.add(sorted[i].uri)
          }
      // Размытые
          for (const b of state.blurry) delUris.add(b.uri)
      // Большие видео
     for (const v of state.bigVideos) delUris.add(v.uri)
      // Старые скриншоты
     for (const s of oldScreenshots.value) delUris.add(s.uri)
     // Суммируем по уникальным URI
     let bytes = 0
         for (const it of state.items) if (delUris.has(it.uri)) bytes += it.size
         return bytes
        })

async function ensurePermissions() {
    await mediaService.ensurePermissions()
    state.ready = true
}

async function scan() {
    state.scanning = true
    state.progress = 0
    state.items = []
    state.dupGroups = []
    state.blurry = []
    state.bigVideos = []
    state.sharpByUri.clear()
    abortScan = false

    // 1) Загружаем изображения батчами
    const max = 1200, page = 300
    for (let offset = 0; offset < max; offset += page) {
        if (abortScan) break
        const items = await mediaService.listImagesPage(page, offset)
        state.items.push(...items)
        state.progress = Math.min(70, Math.round(((offset + page) / max) * 70))
        if (items.length < page) break
    }
    if (abortScan) { state.scanning = false; return }

    // 2) Хэши и резкость
    const uris = state.items.map(i => i.uri)
    const itemLookup = new Map(state.items.map(i => [i.uri, i]))
    const { known, missing } = await getKnownMetrics(state.items)
    const batch = 200
    const hashResults: { uri: string; dhash64: string; sharpness: number }[] = []
          // добавим известные из кэша
          for (const [u, v] of known.entries()) {
            hashResults.push({ uri: u, dhash64: v.dhash64, sharpness: v.sharpness })
            state.sharpByUri.set(u, v.sharpness)
          }
      // считаем только missing
          for (let i = 0; i < missing.length; i += batch) {
            if (abortScan) break
            const slice = missing.slice(i, i + batch)
                const items = await mediaService.hashAndMetrics(slice)
                hashResults.push(...items)
                for (const it of items) state.sharpByUri.set(it.uri, it.sharpness)
            // сохраняем в кэш
            await saveMetrics(items, itemLookup)
            // прогресс: оставшиеся 30%
            const frac = missing.length ? Math.min(1, (i + slice.length) / missing.length) : 1
          state.progress = 70 + Math.round(frac * 20)
             }
      if (abortScan) { state.scanning = false; return }

    // 3) Дубликаты
    state.dupGroups = groupNearDuplicates(hashResults.map(h => ({ uri: h.uri, dhash64: h.dhash64 })), 8)

    // 4) Размытые
    state.blurry = hashResults.filter(h => h.sharpness < 50).map(h => ({ uri: h.uri, sharpness: h.sharpness }))

    // 5) Видео
    const vids: MediaItem[] = []
    for (let offset = 0; offset < 600; offset += 300) {
        if (abortScan) break
        const items = await mediaService.listVideosPage(300, offset)
        vids.push(...items)
        if (items.length < 300) break
    }
    state.bigVideos = vids.filter(v => v.size >= 100 * 1024 * 1024)

    state.progress = 100
    state.scanning = false
}

async function deleteBatch(uris: string[], toTrash = true) {
    if (uris.length === 0) return
    await mediaService.requestDelete(uris, toTrash).catch(() => null)
    const set = new Set(uris)
    state.items = state.items.filter(i => !set.has(i.uri))
    state.dupGroups = state.dupGroups.map(g => g.filter(u => !set.has(u))).filter(g => g.length > 1)
    state.blurry = state.blurry.filter(b => !set.has(b.uri))
    state.bigVideos = state.bigVideos.filter(v => !set.has(v.uri))
    for (const u of uris) state.sharpByUri.delete(u)
}

export function useCleaner() {
    return {
        state,
        itemByUri,
        freedPotential,
        ensurePermissions,
        scan,
        deleteBatch,
        screenshots,
        oldScreenshots,
        cancelScan
    }
}