import { useDupSelection } from '@/features/cleaner/composables/useDupSelection';
import { onMounted, computed, ref, watch } from 'vue';
import { useCleaner } from '@/features/cleaner/composables/useCleaner';
import FeatureCard from '@/components/FeatureCard.vue';
import ProgressBar from '@/components/ProgressBar.vue';
import { useTrash } from '@/features/cleaner/composables/useTrash';
import ThumbImg from '@/components/ThumbImg.vue';
import DuplicateGroup from '@/components/DuplicateGroup.vue';
import FullscreenViewer from '@/components/FullscreenViewer.vue';
import SettingsModal from '@/components/SettingsModal.vue';
import { useSettings, loadSettings } from '@/features/settings/useSettings';
import Tooltip from '@/components/Tooltip.vue';
import { fmtBytes, fmtDate } from '@/features/cleaner/utils/format';
import { mediaService } from '@/features/cleaner/services/mediaService';
const { state, itemByUri, freedPotential, ensurePermissions, scan, deleteBatch, screenshots, oldScreenshots, cancelScan, faceByUri, blurryFiltered } = useCleaner();
const { settings, deleteToTrash } = useSettings();
async function onScan() {
    try {
        // покажем системный диалог, если прав нет
        await ensurePermissions();
        await scan();
    }
    catch (e) {
        console.error(e);
    }
}
const sel = useDupSelection();
const selectedBytes = computed(() => sel.list.value.reduce((sum, u) => sum + (itemByUri.value.get(u)?.size || 0), 0));
function computeBestInGroup(g) {
    let best = g[0];
    for (const u of g) {
        const a = faceByUri.get(u) || { faces: 0, faceScore: 0 };
        const b = faceByUri.get(best) || { faces: 0, faceScore: 0 };
        if (a.faces > 0 && b.faces === 0) {
            best = u;
            continue;
        }
        if (a.faces > 0 && b.faces > 0 && a.faceScore > b.faceScore + 1e-6) {
            best = u;
            continue;
        }
        const itU = itemByUri.value.get(u);
        const itB = itemByUri.value.get(best);
        const sharpU = state.sharpByUri.get(u) ?? 0;
        const sharpB = state.sharpByUri.get(best) ?? 0;
        const baseU = (itU ? (sharpU + itU.width * itU.height / 1e6 + itU.size / (1024 * 1024) * 0.1) : -Infinity);
        const baseB = (itB ? (sharpB + itB.width * itB.height / 1e6 + itB.size / (1024 * 1024) * 0.1) : -Infinity);
        if (baseU > baseB)
            best = u;
    }
    return best;
}
function autoSelectAllGroupsExceptBest() {
    for (const g of state.dupGroups) {
        if (g.length <= 1)
            continue;
        const best = computeBestInGroup(g);
        sel.select(g.filter(u => u !== best));
    }
}
function getMeta(uri) {
    const it = itemByUri.value.get(uri);
    if (!it)
        return undefined;
    return {
        width: it.width, height: it.height, size: it.size,
        dateTaken: it.dateTaken, bucket: it.bucket, mime: it.mime
    };
}
const showViewer = ref(false);
const viewerUris = ref([]);
const viewerStart = ref(0);
function openViewer(uris, start) {
    viewerUris.value = uris;
    viewerStart.value = start;
    showViewer.value = true;
}
function closeViewer() {
    showViewer.value = false;
    mediaService.clearFullresCache().catch(() => null);
}
async function deleteCurrentFromViewer(uri) {
    await deleteBatch([uri], deleteToTrash);
    // обновим массив вьювера
    viewerUris.value = viewerUris.value.filter(u => u !== uri);
    sel.deselect([uri]);
    if (viewerUris.value.length === 0)
        showViewer.value = false;
    else if (viewerStart.value >= viewerUris.value.length)
        viewerStart.value = viewerUris.value.length - 1;
}
async function deleteSelected() {
    const uris = sel.list.value;
    if (!uris.length)
        return;
    await deleteBatch(uris, deleteToTrash);
    sel.deselect(uris); // почистим выделение
}
const { trash, loadTrash, restoreUris, clearTrash, deleteUrisPermanent, daysLeft } = useTrash();
const dayMs = 24 * 60 * 60 * 1000;
const totalTrashBytes = computed(() => trash.items.reduce((sum, it) => sum + (it.size || 0), 0));
const earliestExpiryMs = computed(() => {
    const times = trash.items
        .map(i => i.dateExpires ?? 0)
        .filter(t => typeof t === 'number' && t > 0);
    return times.length ? Math.min(...times) : null;
});
const earliestExpiryDays = computed(() => {
    return earliestExpiryMs.value
        ? Math.max(0, Math.ceil((earliestExpiryMs.value - Date.now()) / dayMs))
        : null;
});
const trashSubtitle = computed(() => {
    if (!trash.items.length)
        return 'пусто';
    let s = `${trash.items.length} элемент(ов) • ${fmtBytes(totalTrashBytes.value)}`;
    if (earliestExpiryMs.value) {
        s += ` • ближайшее автоудаление: ${fmtDate(earliestExpiryMs.value)} (${earliestExpiryDays.value} дн)`;
    }
    return s;
});
function itemTooltip(it) {
    const d = daysLeft(it);
    const exp = it.dateExpires || 0;
    if (d !== null) {
        return `Этот элемент в корзине Android. Он будет автоматически удалён системой через ${d} дн (ориентировочно: ${fmtDate(exp)}). Чтобы сохранить — нажмите «Восстановить».`;
    }
    return 'Этот элемент в корзине Android. Обычно система хранит элементы до 30 дней, затем удаляет их автоматически.';
}
const trashGeneralTip = 'Корзина — безопасное удаление. Элементы обычно хранятся до 30 дней и могут быть восстановлены. «Очистить корзину» — удаление без возможности восстановления.';
function onClearTrash() {
    const ok = confirm('Очистить корзину? Эти элементы будут удалены безвозвратно.');
    if (!ok)
        return;
    clearTrash();
}
function onDeletePermanent(uris) {
    const ok = confirm('Удалить выбранное безвозвратно?');
    if (!ok)
        return;
    deleteUrisPermanent(uris);
}
const blurryToDelete = computed(() => blurryFiltered.value.map(b => b.uri));
const showSettings = ref(false);
watch(() => [settings.hdCacheMb, settings.hdCacheMaxFiles], ([mb, files]) => {
    mediaService.setFullresCacheLimits(mb, files).catch(() => null);
});
onMounted(async () => {
    try {
        await Promise.all([ensurePermissions(), loadSettings()]);
        await mediaService.setFullresCacheLimits(settings.hdCacheMb, settings.hdCacheMaxFiles);
    }
    catch (e) {
        console.error(e);
    }
});
debugger; /* PartiallyEnd: #3632/scriptSetup.vue */
const __VLS_ctx = {
    ...{},
    ...{},
};
let __VLS_elements;
let __VLS_components;
let __VLS_directives;
/** @type {__VLS_StyleScopedClasses['meta']} */ ;
__VLS_asFunctionalElement(__VLS_elements.main, __VLS_elements.main)({
    ...{ class: "wrap" },
});
__VLS_asFunctionalElement(__VLS_elements.header, __VLS_elements.header)({
    ...{ class: "top" },
});
__VLS_asFunctionalElement(__VLS_elements.h1, __VLS_elements.h1)({});
__VLS_asFunctionalElement(__VLS_elements.p, __VLS_elements.p)({
    ...{ class: "muted" },
});
__VLS_asFunctionalElement(__VLS_elements.b, __VLS_elements.b)({});
(__VLS_ctx.fmtBytes(__VLS_ctx.freedPotential));
// @ts-ignore
[fmtBytes, freedPotential,];
__VLS_asFunctionalElement(__VLS_elements.button, __VLS_elements.button)({
    ...{ onClick: (__VLS_ctx.onScan) },
    ...{ class: "primary" },
    disabled: (__VLS_ctx.state.scanning),
});
// @ts-ignore
[onScan, state,];
if (__VLS_ctx.state.scanning) {
    // @ts-ignore
    [state,];
    __VLS_asFunctionalElement(__VLS_elements.button, __VLS_elements.button)({
        ...{ onClick: (__VLS_ctx.cancelScan) },
        ...{ class: "danger" },
    });
    // @ts-ignore
    [cancelScan,];
}
__VLS_asFunctionalElement(__VLS_elements.button, __VLS_elements.button)({
    ...{ onClick: (...[$event]) => {
            __VLS_ctx.showSettings = true;
            // @ts-ignore
            [showSettings,];
        } },
    ...{ class: "ghost" },
});
if (__VLS_ctx.state.scanning) {
    // @ts-ignore
    [state,];
    /** @type {[typeof ProgressBar, ]} */ ;
    // @ts-ignore
    const __VLS_0 = __VLS_asFunctionalComponent(ProgressBar, new ProgressBar({
        value: (__VLS_ctx.state.progress),
    }));
    const __VLS_1 = __VLS_0({
        value: (__VLS_ctx.state.progress),
    }, ...__VLS_functionalComponentArgsRest(__VLS_0));
    // @ts-ignore
    [state,];
}
__VLS_asFunctionalElement(__VLS_elements.section, __VLS_elements.section)({
    ...{ class: "cards" },
});
/** @type {[typeof FeatureCard, typeof FeatureCard, ]} */ ;
// @ts-ignore
const __VLS_4 = __VLS_asFunctionalComponent(FeatureCard, new FeatureCard({
    title: ('Дубликаты'),
    subtitle: (__VLS_ctx.state.dupGroups.length + ' групп'),
}));
const __VLS_5 = __VLS_4({
    title: ('Дубликаты'),
    subtitle: (__VLS_ctx.state.dupGroups.length + ' групп'),
}, ...__VLS_functionalComponentArgsRest(__VLS_4));
const { default: __VLS_7 } = __VLS_6.slots;
// @ts-ignore
[state,];
if (__VLS_ctx.state.dupGroups.length) {
    // @ts-ignore
    [state,];
    __VLS_asFunctionalElement(__VLS_elements.div, __VLS_elements.div)({
        ...{ class: "dup-toolbar" },
    });
    __VLS_asFunctionalElement(__VLS_elements.div, __VLS_elements.div)({
        ...{ class: "muted" },
    });
    __VLS_asFunctionalElement(__VLS_elements.b, __VLS_elements.b)({});
    (__VLS_ctx.sel.count.value);
    // @ts-ignore
    [sel,];
    (__VLS_ctx.fmtBytes(__VLS_ctx.selectedBytes));
    // @ts-ignore
    [fmtBytes, selectedBytes,];
    __VLS_asFunctionalElement(__VLS_elements.div, __VLS_elements.div)({
        ...{ class: "actions" },
    });
    __VLS_asFunctionalElement(__VLS_elements.button, __VLS_elements.button)({
        ...{ onClick: (...[$event]) => {
                if (!(__VLS_ctx.state.dupGroups.length))
                    return;
                __VLS_ctx.autoSelectAllGroupsExceptBest();
                // @ts-ignore
                [autoSelectAllGroupsExceptBest,];
            } },
        ...{ class: "ghost small" },
    });
    __VLS_asFunctionalElement(__VLS_elements.button, __VLS_elements.button)({
        ...{ onClick: (...[$event]) => {
                if (!(__VLS_ctx.state.dupGroups.length))
                    return;
                __VLS_ctx.sel.clear();
                // @ts-ignore
                [sel,];
            } },
        ...{ class: "ghost small" },
    });
    __VLS_asFunctionalElement(__VLS_elements.button, __VLS_elements.button)({
        ...{ onClick: (...[$event]) => {
                if (!(__VLS_ctx.state.dupGroups.length))
                    return;
                __VLS_ctx.deleteSelected();
                // @ts-ignore
                [deleteSelected,];
            } },
        ...{ class: "danger small" },
        disabled: (__VLS_ctx.sel.count.value === 0),
    });
    // @ts-ignore
    [sel,];
    (__VLS_ctx.settings.deleteMode === 'trash' ? 'В корзину' : 'Удалить');
    (__VLS_ctx.sel.count.value);
    // @ts-ignore
    [sel, settings,];
}
if (__VLS_ctx.state.dupGroups.length) {
    // @ts-ignore
    [state,];
    __VLS_asFunctionalElement(__VLS_elements.div, __VLS_elements.div)({
        ...{ class: "groups" },
    });
    for (const [g, idx] of __VLS_getVForSourceType((__VLS_ctx.state.dupGroups))) {
        // @ts-ignore
        [state,];
        /** @type {[typeof DuplicateGroup, ]} */ ;
        // @ts-ignore
        const __VLS_8 = __VLS_asFunctionalComponent(DuplicateGroup, new DuplicateGroup({
            ...{ 'onOpen': {} },
            key: (idx),
            uris: (g),
            itemByUri: (__VLS_ctx.itemByUri),
            sharpByUri: (__VLS_ctx.state.sharpByUri),
            faceByUri: (__VLS_ctx.faceByUri),
            isSelected: (__VLS_ctx.sel.isSelected),
            toggleSelect: (__VLS_ctx.sel.toggle),
            selectUris: (__VLS_ctx.sel.select),
            deselectUris: (__VLS_ctx.sel.deselect),
            thumbSize: (112),
        }));
        const __VLS_9 = __VLS_8({
            ...{ 'onOpen': {} },
            key: (idx),
            uris: (g),
            itemByUri: (__VLS_ctx.itemByUri),
            sharpByUri: (__VLS_ctx.state.sharpByUri),
            faceByUri: (__VLS_ctx.faceByUri),
            isSelected: (__VLS_ctx.sel.isSelected),
            toggleSelect: (__VLS_ctx.sel.toggle),
            selectUris: (__VLS_ctx.sel.select),
            deselectUris: (__VLS_ctx.sel.deselect),
            thumbSize: (112),
        }, ...__VLS_functionalComponentArgsRest(__VLS_8));
        let __VLS_11;
        let __VLS_12;
        const __VLS_13 = ({ open: {} },
            { onOpen: ((start) => __VLS_ctx.openViewer(g, start)) });
        // @ts-ignore
        [state, sel, sel, sel, sel, itemByUri, faceByUri, openViewer,];
        var __VLS_10;
    }
}
var __VLS_6;
/** @type {[typeof FeatureCard, typeof FeatureCard, ]} */ ;
// @ts-ignore
const __VLS_15 = __VLS_asFunctionalComponent(FeatureCard, new FeatureCard({
    title: ('Размытые'),
    subtitle: (__VLS_ctx.blurryFiltered.length + ' фото ниже порога'),
}));
const __VLS_16 = __VLS_15({
    title: ('Размытые'),
    subtitle: (__VLS_ctx.blurryFiltered.length + ' фото ниже порога'),
}, ...__VLS_functionalComponentArgsRest(__VLS_15));
const { default: __VLS_18 } = __VLS_17.slots;
// @ts-ignore
[blurryFiltered,];
if (__VLS_ctx.blurryFiltered.length) {
    // @ts-ignore
    [blurryFiltered,];
    __VLS_asFunctionalElement(__VLS_elements.div, __VLS_elements.div)({
        ...{ class: "grid" },
    });
    for (const [b] of __VLS_getVForSourceType((__VLS_ctx.blurryFiltered))) {
        // @ts-ignore
        [blurryFiltered,];
        __VLS_asFunctionalElement(__VLS_elements.div, __VLS_elements.div)({
            ...{ class: "tile" },
            key: (b.uri),
        });
        /** @type {[typeof ThumbImg, ]} */ ;
        // @ts-ignore
        const __VLS_19 = __VLS_asFunctionalComponent(ThumbImg, new ThumbImg({
            uri: (b.uri),
        }));
        const __VLS_20 = __VLS_19({
            uri: (b.uri),
        }, ...__VLS_functionalComponentArgsRest(__VLS_19));
        __VLS_asFunctionalElement(__VLS_elements.div, __VLS_elements.div)({
            ...{ class: "meta" },
        });
        (b.sharpness.toFixed(0));
    }
}
if (__VLS_ctx.blurryFiltered.length) {
    // @ts-ignore
    [blurryFiltered,];
    __VLS_asFunctionalElement(__VLS_elements.button, __VLS_elements.button)({
        ...{ onClick: (...[$event]) => {
                if (!(__VLS_ctx.blurryFiltered.length))
                    return;
                __VLS_ctx.deleteBatch(__VLS_ctx.blurryToDelete, __VLS_ctx.deleteToTrash);
                // @ts-ignore
                [deleteBatch, blurryToDelete, deleteToTrash,];
            } },
        ...{ class: "danger" },
    });
    (__VLS_ctx.settings.deleteMode === 'trash' ? 'В корзину' : 'Удалить');
    (__VLS_ctx.settings.blurThreshold);
    // @ts-ignore
    [settings, settings,];
}
var __VLS_17;
/** @type {[typeof FeatureCard, typeof FeatureCard, ]} */ ;
// @ts-ignore
const __VLS_23 = __VLS_asFunctionalComponent(FeatureCard, new FeatureCard({
    title: ('Большие видео'),
    subtitle: (__VLS_ctx.state.bigVideos.length + ' файлов ≥' + __VLS_ctx.settings.bigVideoMb + ' МБ'),
}));
const __VLS_24 = __VLS_23({
    title: ('Большие видео'),
    subtitle: (__VLS_ctx.state.bigVideos.length + ' файлов ≥' + __VLS_ctx.settings.bigVideoMb + ' МБ'),
}, ...__VLS_functionalComponentArgsRest(__VLS_23));
const { default: __VLS_26 } = __VLS_25.slots;
// @ts-ignore
[state, settings,];
if (__VLS_ctx.state.bigVideos.length) {
    // @ts-ignore
    [state,];
    __VLS_asFunctionalElement(__VLS_elements.ul, __VLS_elements.ul)({});
    for (const [v] of __VLS_getVForSourceType((__VLS_ctx.state.bigVideos))) {
        // @ts-ignore
        [state,];
        __VLS_asFunctionalElement(__VLS_elements.li, __VLS_elements.li)({
            key: (v.uri),
            ...{ class: "row" },
        });
        __VLS_asFunctionalElement(__VLS_elements.span, __VLS_elements.span)({});
        ((v.bucket || 'Видео'));
        (__VLS_ctx.fmtBytes(v.size));
        // @ts-ignore
        [fmtBytes,];
        __VLS_asFunctionalElement(__VLS_elements.button, __VLS_elements.button)({
            ...{ onClick: (...[$event]) => {
                    if (!(__VLS_ctx.state.bigVideos.length))
                        return;
                    __VLS_ctx.deleteBatch([v.uri], __VLS_ctx.deleteToTrash);
                    // @ts-ignore
                    [deleteBatch, deleteToTrash,];
                } },
            ...{ class: "danger small" },
        });
        (__VLS_ctx.settings.deleteMode === 'trash' ? 'В корзину' : 'Удалить');
        // @ts-ignore
        [settings,];
    }
}
var __VLS_25;
if (__VLS_ctx.screenshots) {
    // @ts-ignore
    [screenshots,];
    /** @type {[typeof FeatureCard, typeof FeatureCard, ]} */ ;
    // @ts-ignore
    const __VLS_27 = __VLS_asFunctionalComponent(FeatureCard, new FeatureCard({
        title: ('Скриншоты'),
        subtitle: (__VLS_ctx.screenshots.length + ' шт.'),
    }));
    const __VLS_28 = __VLS_27({
        title: ('Скриншоты'),
        subtitle: (__VLS_ctx.screenshots.length + ' шт.'),
    }, ...__VLS_functionalComponentArgsRest(__VLS_27));
    const { default: __VLS_30 } = __VLS_29.slots;
    // @ts-ignore
    [screenshots,];
    if (__VLS_ctx.screenshots.length) {
        // @ts-ignore
        [screenshots,];
        __VLS_asFunctionalElement(__VLS_elements.div, __VLS_elements.div)({});
        __VLS_asFunctionalElement(__VLS_elements.p, __VLS_elements.p)({
            ...{ class: "muted" },
        });
        (__VLS_ctx.settings.screenshotDays);
        (__VLS_ctx.oldScreenshots.length);
        // @ts-ignore
        [settings, oldScreenshots,];
        __VLS_asFunctionalElement(__VLS_elements.div, __VLS_elements.div)({
            ...{ class: "grid" },
        });
        for (const [s] of __VLS_getVForSourceType((__VLS_ctx.screenshots.slice(0, 24)))) {
            // @ts-ignore
            [screenshots,];
            __VLS_asFunctionalElement(__VLS_elements.div, __VLS_elements.div)({
                ...{ class: "tile" },
                key: (s.uri),
            });
            /** @type {[typeof ThumbImg, ]} */ ;
            // @ts-ignore
            const __VLS_31 = __VLS_asFunctionalComponent(ThumbImg, new ThumbImg({
                uri: (s.uri),
            }));
            const __VLS_32 = __VLS_31({
                uri: (s.uri),
            }, ...__VLS_functionalComponentArgsRest(__VLS_31));
            __VLS_asFunctionalElement(__VLS_elements.div, __VLS_elements.div)({
                ...{ class: "meta" },
            });
            (s.bucket || 'Screenshots');
        }
        __VLS_asFunctionalElement(__VLS_elements.div, __VLS_elements.div)({
            ...{ style: {} },
        });
        __VLS_asFunctionalElement(__VLS_elements.button, __VLS_elements.button)({
            ...{ onClick: (...[$event]) => {
                    if (!(__VLS_ctx.screenshots))
                        return;
                    if (!(__VLS_ctx.screenshots.length))
                        return;
                    __VLS_ctx.deleteBatch(__VLS_ctx.oldScreenshots.map(s => s.uri), __VLS_ctx.deleteToTrash);
                    // @ts-ignore
                    [deleteBatch, deleteToTrash, oldScreenshots,];
                } },
            ...{ class: "danger" },
        });
        (__VLS_ctx.settings.deleteMode === 'trash' ? 'В корзину' : 'Удалить');
        // @ts-ignore
        [settings,];
        __VLS_asFunctionalElement(__VLS_elements.button, __VLS_elements.button)({
            ...{ onClick: (...[$event]) => {
                    if (!(__VLS_ctx.screenshots))
                        return;
                    if (!(__VLS_ctx.screenshots.length))
                        return;
                    __VLS_ctx.deleteBatch(__VLS_ctx.screenshots.map(s => s.uri), __VLS_ctx.deleteToTrash);
                    // @ts-ignore
                    [deleteBatch, deleteToTrash, screenshots,];
                } },
            ...{ class: "danger" },
        });
        (__VLS_ctx.settings.deleteMode === 'trash' ? 'В корзину' : 'Удалить');
        // @ts-ignore
        [settings,];
    }
    var __VLS_29;
}
/** @type {[typeof FeatureCard, typeof FeatureCard, ]} */ ;
// @ts-ignore
const __VLS_35 = __VLS_asFunctionalComponent(FeatureCard, new FeatureCard({
    title: ('Корзина'),
    subtitle: (__VLS_ctx.trashSubtitle),
}));
const __VLS_36 = __VLS_35({
    title: ('Корзина'),
    subtitle: (__VLS_ctx.trashSubtitle),
}, ...__VLS_functionalComponentArgsRest(__VLS_35));
const { default: __VLS_38 } = __VLS_37.slots;
// @ts-ignore
[trashSubtitle,];
__VLS_asFunctionalElement(__VLS_elements.div, __VLS_elements.div)({
    ...{ class: "row" },
    ...{ style: {} },
});
__VLS_asFunctionalElement(__VLS_elements.button, __VLS_elements.button)({
    ...{ onClick: (...[$event]) => {
            __VLS_ctx.loadTrash();
            // @ts-ignore
            [loadTrash,];
        } },
    ...{ class: "ghost" },
    disabled: (__VLS_ctx.trash.loading),
});
// @ts-ignore
[trash,];
__VLS_asFunctionalElement(__VLS_elements.button, __VLS_elements.button)({
    ...{ onClick: (...[$event]) => {
            __VLS_ctx.restoreUris(__VLS_ctx.trash.items.map(i => i.uri));
            // @ts-ignore
            [trash, restoreUris,];
        } },
    ...{ class: "primary" },
    disabled: (__VLS_ctx.trash.loading || __VLS_ctx.trash.items.length === 0 || __VLS_ctx.trash.restoring),
});
// @ts-ignore
[trash, trash, trash,];
__VLS_asFunctionalElement(__VLS_elements.button, __VLS_elements.button)({
    ...{ onClick: (__VLS_ctx.onClearTrash) },
    ...{ class: "danger" },
    disabled: (__VLS_ctx.trash.loading || __VLS_ctx.trash.items.length === 0 || __VLS_ctx.trash.deleting),
});
// @ts-ignore
[trash, trash, trash, onClearTrash,];
/** @type {[typeof Tooltip, typeof Tooltip, ]} */ ;
// @ts-ignore
const __VLS_39 = __VLS_asFunctionalComponent(Tooltip, new Tooltip({
    text: (__VLS_ctx.trashGeneralTip),
}));
const __VLS_40 = __VLS_39({
    text: (__VLS_ctx.trashGeneralTip),
}, ...__VLS_functionalComponentArgsRest(__VLS_39));
const { default: __VLS_42 } = __VLS_41.slots;
// @ts-ignore
[trashGeneralTip,];
{
    const { trigger: __VLS_43 } = __VLS_41.slots;
    __VLS_asFunctionalElement(__VLS_elements.button, __VLS_elements.button)({
        ...{ class: "ghost" },
    });
}
var __VLS_41;
if (__VLS_ctx.trash.loading) {
    // @ts-ignore
    [trash,];
    __VLS_asFunctionalElement(__VLS_elements.div, __VLS_elements.div)({
        ...{ class: "muted" },
    });
}
else if (__VLS_ctx.trash.items.length === 0) {
    // @ts-ignore
    [trash,];
    __VLS_asFunctionalElement(__VLS_elements.div, __VLS_elements.div)({
        ...{ class: "muted" },
    });
}
else {
    __VLS_asFunctionalElement(__VLS_elements.div, __VLS_elements.div)({
        ...{ class: "grid" },
    });
    for (const [it] of __VLS_getVForSourceType((__VLS_ctx.trash.items.slice(0, 60)))) {
        // @ts-ignore
        [trash,];
        __VLS_asFunctionalElement(__VLS_elements.div, __VLS_elements.div)({
            ...{ class: "tile" },
            key: (it.uri),
        });
        /** @type {[typeof ThumbImg, ]} */ ;
        // @ts-ignore
        const __VLS_44 = __VLS_asFunctionalComponent(ThumbImg, new ThumbImg({
            uri: (it.uri),
        }));
        const __VLS_45 = __VLS_44({
            uri: (it.uri),
        }, ...__VLS_functionalComponentArgsRest(__VLS_44));
        __VLS_asFunctionalElement(__VLS_elements.div, __VLS_elements.div)({
            ...{ class: "meta" },
            ...{ class: ({ warn: (__VLS_ctx.daysLeft(it) ?? 9999) <= 7 }) },
        });
        // @ts-ignore
        [daysLeft,];
        (__VLS_ctx.daysLeft(it) !== null ? (__VLS_ctx.daysLeft(it) + ' дн') : '—');
        // @ts-ignore
        [daysLeft, daysLeft,];
        /** @type {[typeof Tooltip, typeof Tooltip, ]} */ ;
        // @ts-ignore
        const __VLS_48 = __VLS_asFunctionalComponent(Tooltip, new Tooltip({
            text: (__VLS_ctx.itemTooltip(it)),
        }));
        const __VLS_49 = __VLS_48({
            text: (__VLS_ctx.itemTooltip(it)),
        }, ...__VLS_functionalComponentArgsRest(__VLS_48));
        const { default: __VLS_51 } = __VLS_50.slots;
        // @ts-ignore
        [itemTooltip,];
        {
            const { trigger: __VLS_52 } = __VLS_50.slots;
            __VLS_asFunctionalElement(__VLS_elements.button, __VLS_elements.button)({
                ...{ class: "small" },
                ...{ style: {} },
            });
        }
        var __VLS_50;
        __VLS_asFunctionalElement(__VLS_elements.button, __VLS_elements.button)({
            ...{ onClick: (...[$event]) => {
                    if (!!(__VLS_ctx.trash.loading))
                        return;
                    if (!!(__VLS_ctx.trash.items.length === 0))
                        return;
                    __VLS_ctx.restoreUris([it.uri]);
                    // @ts-ignore
                    [restoreUris,];
                } },
            ...{ class: "small" },
            ...{ style: {} },
        });
        __VLS_asFunctionalElement(__VLS_elements.button, __VLS_elements.button)({
            ...{ onClick: (...[$event]) => {
                    if (!!(__VLS_ctx.trash.loading))
                        return;
                    if (!!(__VLS_ctx.trash.items.length === 0))
                        return;
                    __VLS_ctx.onDeletePermanent([it.uri]);
                    // @ts-ignore
                    [onDeletePermanent,];
                } },
            ...{ class: "small" },
            ...{ style: {} },
        });
    }
}
var __VLS_37;
/** @type {[typeof SettingsModal, ]} */ ;
// @ts-ignore
const __VLS_53 = __VLS_asFunctionalComponent(SettingsModal, new SettingsModal({
    ...{ 'onClose': {} },
    open: (__VLS_ctx.showSettings),
}));
const __VLS_54 = __VLS_53({
    ...{ 'onClose': {} },
    open: (__VLS_ctx.showSettings),
}, ...__VLS_functionalComponentArgsRest(__VLS_53));
let __VLS_56;
let __VLS_57;
const __VLS_58 = ({ close: {} },
    { onClose: (...[$event]) => {
            __VLS_ctx.showSettings = false;
            // @ts-ignore
            [showSettings, showSettings,];
        } });
var __VLS_55;
if (__VLS_ctx.showViewer) {
    // @ts-ignore
    [showViewer,];
    /** @type {[typeof FullscreenViewer, ]} */ ;
    // @ts-ignore
    const __VLS_60 = __VLS_asFunctionalComponent(FullscreenViewer, new FullscreenViewer({
        ...{ 'onClose': {} },
        ...{ 'onDeleteCurrent': {} },
        uris: (__VLS_ctx.viewerUris),
        start: (__VLS_ctx.viewerStart),
        isSelected: (__VLS_ctx.sel.isSelected),
        toggleSelect: (__VLS_ctx.sel.toggle),
        getMeta: (__VLS_ctx.getMeta),
    }));
    const __VLS_61 = __VLS_60({
        ...{ 'onClose': {} },
        ...{ 'onDeleteCurrent': {} },
        uris: (__VLS_ctx.viewerUris),
        start: (__VLS_ctx.viewerStart),
        isSelected: (__VLS_ctx.sel.isSelected),
        toggleSelect: (__VLS_ctx.sel.toggle),
        getMeta: (__VLS_ctx.getMeta),
    }, ...__VLS_functionalComponentArgsRest(__VLS_60));
    let __VLS_63;
    let __VLS_64;
    const __VLS_65 = ({ close: {} },
        { onClose: (__VLS_ctx.closeViewer) });
    const __VLS_66 = ({ deleteCurrent: {} },
        { onDeleteCurrent: (__VLS_ctx.deleteCurrentFromViewer) });
    // @ts-ignore
    [sel, sel, viewerUris, viewerStart, getMeta, closeViewer, deleteCurrentFromViewer,];
    var __VLS_62;
}
/** @type {__VLS_StyleScopedClasses['wrap']} */ ;
/** @type {__VLS_StyleScopedClasses['top']} */ ;
/** @type {__VLS_StyleScopedClasses['muted']} */ ;
/** @type {__VLS_StyleScopedClasses['primary']} */ ;
/** @type {__VLS_StyleScopedClasses['danger']} */ ;
/** @type {__VLS_StyleScopedClasses['ghost']} */ ;
/** @type {__VLS_StyleScopedClasses['cards']} */ ;
/** @type {__VLS_StyleScopedClasses['dup-toolbar']} */ ;
/** @type {__VLS_StyleScopedClasses['muted']} */ ;
/** @type {__VLS_StyleScopedClasses['actions']} */ ;
/** @type {__VLS_StyleScopedClasses['ghost']} */ ;
/** @type {__VLS_StyleScopedClasses['small']} */ ;
/** @type {__VLS_StyleScopedClasses['ghost']} */ ;
/** @type {__VLS_StyleScopedClasses['small']} */ ;
/** @type {__VLS_StyleScopedClasses['danger']} */ ;
/** @type {__VLS_StyleScopedClasses['small']} */ ;
/** @type {__VLS_StyleScopedClasses['groups']} */ ;
/** @type {__VLS_StyleScopedClasses['grid']} */ ;
/** @type {__VLS_StyleScopedClasses['tile']} */ ;
/** @type {__VLS_StyleScopedClasses['meta']} */ ;
/** @type {__VLS_StyleScopedClasses['danger']} */ ;
/** @type {__VLS_StyleScopedClasses['row']} */ ;
/** @type {__VLS_StyleScopedClasses['danger']} */ ;
/** @type {__VLS_StyleScopedClasses['small']} */ ;
/** @type {__VLS_StyleScopedClasses['muted']} */ ;
/** @type {__VLS_StyleScopedClasses['grid']} */ ;
/** @type {__VLS_StyleScopedClasses['tile']} */ ;
/** @type {__VLS_StyleScopedClasses['meta']} */ ;
/** @type {__VLS_StyleScopedClasses['danger']} */ ;
/** @type {__VLS_StyleScopedClasses['danger']} */ ;
/** @type {__VLS_StyleScopedClasses['row']} */ ;
/** @type {__VLS_StyleScopedClasses['ghost']} */ ;
/** @type {__VLS_StyleScopedClasses['primary']} */ ;
/** @type {__VLS_StyleScopedClasses['danger']} */ ;
/** @type {__VLS_StyleScopedClasses['ghost']} */ ;
/** @type {__VLS_StyleScopedClasses['muted']} */ ;
/** @type {__VLS_StyleScopedClasses['muted']} */ ;
/** @type {__VLS_StyleScopedClasses['grid']} */ ;
/** @type {__VLS_StyleScopedClasses['tile']} */ ;
/** @type {__VLS_StyleScopedClasses['meta']} */ ;
/** @type {__VLS_StyleScopedClasses['warn']} */ ;
/** @type {__VLS_StyleScopedClasses['small']} */ ;
/** @type {__VLS_StyleScopedClasses['small']} */ ;
/** @type {__VLS_StyleScopedClasses['small']} */ ;
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
