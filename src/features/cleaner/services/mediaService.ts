import { GalleryCleaner, type MediaItem } from '@/capacitor/GalleryCleaner'

const thumbCache = new Map<string, string>()

export const mediaService = {
    async ensurePermissions() {
        const { granted } = await GalleryCleaner.checkPermissions()
        if (!granted) {
            const r = await GalleryCleaner.requestPermissions()
            if (!r.granted) throw new Error('Нет разрешений на медиа')
        }
    },

    async listImagesPage(pageSize: number, offset: number) {
        const { items } = await GalleryCleaner.listMediaPage({ type: 'images', pageSize, offset })
        return items
    },

    async listVideosPage(pageSize: number, offset: number) {
        const { items } = await GalleryCleaner.listMediaPage({ type: 'videos', pageSize, offset })
        return items
    },

    async hashAndMetrics(uris: string[]) {
        const { items } = await GalleryCleaner.hashAndMetrics({ uris })
        return items // { uri, dhash64, sharpness }[]
    },

    async getThumb(uri: string, w = 200, h = 200) {
        if (thumbCache.has(uri)) return thumbCache.get(uri)!
        const { dataUrl } = await GalleryCleaner.getThumbnail({ uri, width: w, height: h })
        thumbCache.set(uri, dataUrl)
        return dataUrl
    },

    async requestDelete(uris: string[], toTrash = true) {
        return GalleryCleaner.requestDelete({ uris, trash: toTrash })
    }
}