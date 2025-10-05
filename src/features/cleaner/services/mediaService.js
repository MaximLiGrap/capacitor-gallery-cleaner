import { GalleryCleaner } from '@/capacitor/GalleryCleaner';
const thumbCache = new Map();
export const mediaService = {
    async ensurePermissions() {
        const { granted } = await GalleryCleaner.checkPermissions();
        if (!granted) {
            const r = await GalleryCleaner.requestPermissions();
            if (!r.granted)
                throw new Error('Нет разрешений на медиа');
        }
    },
    async listImagesPage(pageSize, offset) {
        const { items } = await GalleryCleaner.listMediaPage({ type: 'images', pageSize, offset });
        return items;
    },
    async listVideosPage(pageSize, offset) {
        const { items } = await GalleryCleaner.listMediaPage({ type: 'videos', pageSize, offset });
        return items;
    },
    async hashAndMetrics(uris) {
        const { items } = await GalleryCleaner.hashAndMetrics({ uris });
        return items; // { uri, dhash64, sharpness }[]
    },
    async getThumb(uri, w = 200, h = 200) {
        if (thumbCache.has(uri))
            return thumbCache.get(uri);
        const { dataUrl } = await GalleryCleaner.getThumbnail({ uri, width: w, height: h });
        thumbCache.set(uri, dataUrl);
        return dataUrl;
    },
    async requestDelete(uris, toTrash = true) {
        return GalleryCleaner.requestDelete({ uris, trash: toTrash });
    }
};
