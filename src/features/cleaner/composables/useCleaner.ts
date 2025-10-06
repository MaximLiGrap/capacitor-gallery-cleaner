import { reactive, computed, unref, type Ref } from 'vue'
import { mediaService } from '../services/mediaService'
import { groupNearDuplicates } from '../utils/groupNearDuplicates'
import type { ScanState } from '../types'
import type { MediaItem } from '@/capacitor/GalleryCleaner'
import { useSettings } from '@/features/settings/useSettings'
import { getKnownMetrics, saveMetrics, getKnownFaces, saveFaceMetrics } from '../services/metricsService'
const { settings } = useSettings()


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
const faceByUri = reactive(new Map<string, { faces: number; faceScore: number }>())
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
    const oldScreenshots = computed(() => {
     const days = settings.screenshotDays
          if (days === 0) return screenshots.value
          const cutoff = Date.now() - days * 24 * 60 * 60 * 1000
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
            for (const b of state.blurry) if (b.sharpness < settings.blurThreshold) delUris.add(b.uri)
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
    const max = settings.maxImages
    const page = 300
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
    state.dupGroups = groupNearDuplicates(
            hashResults.map(h => ({ uri: h.uri, dhash64: h.dhash64 })),
            settings.dupHamming
          )

        // 3.1) Лица — считаем только для участников групп дубликатов
         const groupUris = Array.from(new Set(state.dupGroups.flat()))
          if (groupUris.length) {
            const itemsInGroups = state.items.filter(it => groupUris.includes(it.uri))
                const itemLookup = new Map(itemsInGroups.map(i => [i.uri, i]))
               const { known: knownFaces, missing: missingFaces } = await getKnownFaces(itemsInGroups)
            for (const [u, v] of knownFaces.entries()) faceByUri.set(u, v)
            const FBATCH = 100
                for (let i = 0; i < missingFaces.length; i += FBATCH) {
                  if (abortScan) break
                  const slice = missingFaces.slice(i, i + FBATCH)
                     const res = await mediaService.faceMetrics(slice)
                      for (const r of res) faceByUri.set(r.uri, { faces: r.faces, faceScore: r.faceScore })
                  await saveFaceMetrics(res, itemLookup)
                }
          }

    // 4) Размытые
    // храним все; порог применяем в UI/подсчётах
    state.blurry = hashResults.map(h => ({ uri: h.uri, sharpness: h.sharpness }))

    // 5) Видео
    const vids: MediaItem[] = []
    for (let offset = 0; offset < 600; offset += 300) {
        if (abortScan) break
        const items = await mediaService.listVideosPage(300, offset)
        vids.push(...items)
        if (items.length < 300) break
    }
    state.bigVideos = vids.filter(v => v.size >= settings.bigVideoMb * 1024 * 1024)

    state.progress = 100
    state.scanning = false
}

async function deleteBatch(uris: string[], toTrash: boolean | Ref<boolean> = true) {
    if (uris.length === 0) return
    const toTrashBool = unref(toTrash)
    await mediaService.requestDelete(uris, toTrashBool).catch(() => null)
    const set = new Set(uris)
    state.items = state.items.filter(i => !set.has(i.uri))
    state.dupGroups = state.dupGroups.map(g => g.filter(u => !set.has(u))).filter(g => g.length > 1)
    state.blurry = state.blurry.filter(b => !set.has(b.uri))
    state.bigVideos = state.bigVideos.filter(v => !set.has(v.uri))
    for (const u of uris) state.sharpByUri.delete(u)
}

const blurryFiltered = computed(() =>
    state.blurry.filter(b => b.sharpness < settings.blurThreshold)
)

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
        cancelScan,
        faceByUri,
        blurryFiltered
    }
}