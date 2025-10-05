import { reactive } from 'vue'
import { mediaService } from '../services/mediaService'
import type { MediaItem } from '@/capacitor/GalleryCleaner'

const state = reactive({
    loading: false,
    items: [] as MediaItem[],
    restoring: false,
    deleting: false
})

async function loadTrash(limit = 1000) {
    state.loading = true
    state.items = []
    try {
        for (const type of ['images', 'videos'] as const) {
            const page = 300
            for (let offset = 0; offset < limit; offset += page) {
                const items = type === 'images'
                    ? await mediaService.listImagesPage(page, offset, 'trash')
                    : await mediaService.listVideosPage(page, offset, 'trash')
                state.items.push(...items)
                if (items.length < page) break
            }
        }
    } finally {
        state.loading = false
    }
}

async function restoreUris(uris: string[]) {
    if (!uris.length) return
    state.restoring = true
    try {
        await mediaService.requestUntrash(uris)
        const set = new Set(uris)
        state.items = state.items.filter(i => !set.has(i.uri))
    } catch (e) {
        console.warn('Untrash cancelled/failed', e)
    } finally {
        state.restoring = false
    }
}

async function deleteUrisPermanent(uris: string[]) {
    if (!uris.length) return
    state.deleting = true
    try {
        // Чанкуем, чтобы не перегружать системный интент
        const CHUNK = 100
        for (let i = 0; i < uris.length; i += CHUNK) {
            const slice = uris.slice(i, i + CHUNK)
            await mediaService.requestDelete(slice, false).catch(e => console.warn('perm delete failed', e))
        }
        const set = new Set(uris)
        state.items = state.items.filter(i => !set.has(i.uri))
    } finally {
        state.deleting = false
    }
}

async function clearTrash() {
    await deleteUrisPermanent(state.items.map(i => i.uri))
}

function daysLeft(it: MediaItem): number | null {
    const exp = it.dateExpires ?? 0
    if (!exp || exp <= 0) return null
    const d = Math.ceil((exp - Date.now()) / (24 * 60 * 60 * 1000))
    return Math.max(0, d)
}

export function useTrash() {
    return { trash: state, loadTrash, restoreUris, deleteUrisPermanent, clearTrash, daysLeft }
}