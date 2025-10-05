import { reactive, computed } from 'vue';
import { mediaService } from '../services/mediaService';
import { groupNearDuplicates } from '../utils/groupNearDuplicates';
const state = reactive({
    ready: false,
    scanning: false,
    progress: 0,
    items: [],
    dupGroups: [],
    blurry: [],
    bigVideos: [],
    sharpByUri: new Map()
});
const itemByUri = computed(() => {
    const m = new Map();
    for (const it of state.items)
        m.set(it.uri, it);
    return m;
});
const freedPotential = computed(() => {
    let bytes = 0;
    for (const g of state.dupGroups) {
        const inGroup = g.map(u => itemByUri.value.get(u)).filter(Boolean);
        const sorted = inGroup.sort((a, b) => b.size - a.size);
        for (let i = 1; i < sorted.length; i++)
            bytes += sorted[i].size;
    }
    const blurrySet = new Set(state.blurry.map(b => b.uri));
    for (const it of state.items)
        if (blurrySet.has(it.uri))
            bytes += it.size;
    for (const v of state.bigVideos)
        bytes += v.size;
    return bytes;
});
async function ensurePermissions() {
    await mediaService.ensurePermissions();
    state.ready = true;
}
async function scan() {
    state.scanning = true;
    state.progress = 0;
    state.items = [];
    state.dupGroups = [];
    state.blurry = [];
    state.bigVideos = [];
    state.sharpByUri.clear();
    // 1) Загружаем изображения батчами
    const max = 1200, page = 300;
    for (let offset = 0; offset < max; offset += page) {
        const items = await mediaService.listImagesPage(page, offset);
        state.items.push(...items);
        state.progress = Math.min(70, Math.round(((offset + page) / max) * 70));
        if (items.length < page)
            break;
    }
    // 2) Хэши и резкость
    const uris = state.items.map(i => i.uri);
    const batch = 200;
    const hashResults = [];
    for (let i = 0; i < uris.length; i += batch) {
        const slice = uris.slice(i, i + batch);
        const items = await mediaService.hashAndMetrics(slice);
        hashResults.push(...items);
        for (const it of items)
            state.sharpByUri.set(it.uri, it.sharpness);
        state.progress = 70 + Math.round((i / uris.length) * 20);
    }
    // 3) Дубликаты
    state.dupGroups = groupNearDuplicates(hashResults.map(h => ({ uri: h.uri, dhash64: h.dhash64 })), 8);
    // 4) Размытые
    state.blurry = hashResults.filter(h => h.sharpness < 50).map(h => ({ uri: h.uri, sharpness: h.sharpness }));
    // 5) Видео
    const vids = [];
    for (let offset = 0; offset < 600; offset += 300) {
        const items = await mediaService.listVideosPage(300, offset);
        vids.push(...items);
        if (items.length < 300)
            break;
    }
    state.bigVideos = vids.filter(v => v.size >= 100 * 1024 * 1024);
    state.progress = 100;
    state.scanning = false;
}
async function deleteBatch(uris, toTrash = true) {
    if (uris.length === 0)
        return;
    await mediaService.requestDelete(uris, toTrash).catch(() => null);
    const set = new Set(uris);
    state.items = state.items.filter(i => !set.has(i.uri));
    state.dupGroups = state.dupGroups.map(g => g.filter(u => !set.has(u))).filter(g => g.length > 1);
    state.blurry = state.blurry.filter(b => !set.has(b.uri));
    state.bigVideos = state.bigVideos.filter(v => !set.has(v.uri));
    for (const u of uris)
        state.sharpByUri.delete(u);
}
export function useCleaner() {
    return {
        state,
        itemByUri,
        freedPotential,
        ensurePermissions,
        scan,
        deleteBatch
    };
}
