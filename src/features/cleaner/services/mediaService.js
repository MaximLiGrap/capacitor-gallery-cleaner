import { GalleryCleaner } from '@/capacitor/GalleryCleaner';
import { Capacitor } from '@capacitor/core';
const thumbCache = new Map();
const fullCache = new Map();
const fullLoading = new Set();
export const mediaService = {
    async ensurePermissions() {
        const { granted } = await GalleryCleaner.checkPermissions();
        if (!granted) {
            const r = await GalleryCleaner.requestPermissions();
            if (!r.granted)
                throw new Error('Нет разрешений на медиа');
        }
    },
    async listImagesPage(pageSize, offset, filter = 'active') {
        const { items } = await GalleryCleaner.listMediaPage({ type: 'images', pageSize, offset, filter });
        return items;
    },
    async listVideosPage(pageSize, offset, filter = 'active') {
        const { items } = await GalleryCleaner.listMediaPage({ type: 'videos', pageSize, offset, filter });
        return items;
    },
    async hashAndMetrics(uris) {
        const { items } = await GalleryCleaner.hashAndMetrics({ uris });
        return items;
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
    },
    async requestUntrash(uris) {
        return GalleryCleaner.requestUntrash({ uris });
    },
    async getFullResWebPath(uri) {
        if (fullCache.has(uri))
            return fullCache.get(uri);
        if (fullLoading.has(uri))
            return fullCache.get(uri) ?? ''; // защита от дублей
        try {
            fullLoading.add(uri);
            const { filePath } = await GalleryCleaner.getWebPathForUri({ uri });
            const webUrl = Capacitor.convertFileSrc(filePath); // http://localhost/_capacitor_file_/...
            fullCache.set(uri, webUrl);
            return webUrl;
        }
        finally {
            fullLoading.delete(uri);
        }
    },
    async getFullresCacheInfo() {
        try {
            return await GalleryCleaner.getFullresCacheInfo();
        }
        catch {
            return { dir: '', files: 0, totalBytes: 0, limitBytes: 0, limitFiles: 0 };
        }
    },
    async setFullresCacheLimits(maxBytesMb, maxFiles) {
        return GalleryCleaner.setFullresCacheLimits({ maxBytesMb, maxFiles });
    },
    async clearFullresCache() {
        fullCache.clear();
        await GalleryCleaner.clearFullresCache().catch(() => null);
    },
    async faceMetrics(uris) {
        const { items } = await GalleryCleaner.faceMetrics({ uris });
        return items; // { uri, faces, faceScore }[]
    }
};
