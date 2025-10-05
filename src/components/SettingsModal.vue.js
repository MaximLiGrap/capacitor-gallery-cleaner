import { useSettings, resetSettings } from '@/features/settings/useSettings';
import { ref, watch } from 'vue';
import { fmtBytes } from '@/features/cleaner/utils/format';
import { mediaService } from '@/features/cleaner/services/mediaService';
const props = defineProps();
const emit = defineEmits();
const { settings } = useSettings();
const cacheInfo = ref(null);
async function refreshCacheInfo() {
    const info = await mediaService.getFullresCacheInfo();
    cacheInfo.value = {
        files: info.files, totalBytes: info.totalBytes,
        limitBytes: info.limitBytes, limitFiles: info.limitFiles
    };
}
async function applyHdLimits() {
    await mediaService.setFullresCacheLimits(settings.hdCacheMb, settings.hdCacheMaxFiles).catch(() => null);
    await refreshCacheInfo();
}
watch(() => props.open, (o) => { if (o) {
    refreshCacheInfo();
    applyHdLimits();
} });
watch(() => [settings.hdCacheMb, settings.hdCacheMaxFiles], () => { if (props.open)
    applyHdLimits(); });
async function clearHdCache() {
    await mediaService.clearFullresCache();
    await refreshCacheInfo();
}
debugger; /* PartiallyEnd: #3632/scriptSetup.vue */
const __VLS_ctx = {
    ...{},
    ...{},
    ...{},
    ...{},
    ...{},
};
let __VLS_elements;
let __VLS_components;
let __VLS_directives;
/** @type {__VLS_StyleScopedClasses['hd-inputs']} */ ;
/** @type {__VLS_StyleScopedClasses['controls']} */ ;
/** @type {__VLS_StyleScopedClasses['controls']} */ ;
/** @type {__VLS_StyleScopedClasses['controls']} */ ;
/** @type {__VLS_StyleScopedClasses['controls']} */ ;
if (__VLS_ctx.open) {
    // @ts-ignore
    [open,];
    __VLS_asFunctionalElement(__VLS_elements.div, __VLS_elements.div)({
        ...{ onClick: (...[$event]) => {
                if (!(__VLS_ctx.open))
                    return;
                __VLS_ctx.emit('close');
                // @ts-ignore
                [emit,];
            } },
        ...{ class: "overlay" },
    });
    __VLS_asFunctionalElement(__VLS_elements.div, __VLS_elements.div)({
        ...{ class: "modal" },
    });
    __VLS_asFunctionalElement(__VLS_elements.header, __VLS_elements.header)({
        ...{ class: "head" },
    });
    __VLS_asFunctionalElement(__VLS_elements.h3, __VLS_elements.h3)({});
    __VLS_asFunctionalElement(__VLS_elements.button, __VLS_elements.button)({
        ...{ onClick: (...[$event]) => {
                if (!(__VLS_ctx.open))
                    return;
                __VLS_ctx.emit('close');
                // @ts-ignore
                [emit,];
            } },
        ...{ class: "icon" },
    });
    __VLS_asFunctionalElement(__VLS_elements.div, __VLS_elements.div)({
        ...{ class: "row" },
    });
    __VLS_asFunctionalElement(__VLS_elements.label, __VLS_elements.label)({});
    __VLS_asFunctionalElement(__VLS_elements.div, __VLS_elements.div)({
        ...{ class: "inputs" },
    });
    __VLS_asFunctionalElement(__VLS_elements.input)({
        type: "range",
        min: "0",
        max: "16",
    });
    (__VLS_ctx.settings.dupHamming);
    // @ts-ignore
    [settings,];
    __VLS_asFunctionalElement(__VLS_elements.input)({
        type: "number",
        min: "0",
        max: "16",
    });
    (__VLS_ctx.settings.dupHamming);
    // @ts-ignore
    [settings,];
    __VLS_asFunctionalElement(__VLS_elements.small, __VLS_elements.small)({});
    __VLS_asFunctionalElement(__VLS_elements.div, __VLS_elements.div)({
        ...{ class: "row" },
    });
    __VLS_asFunctionalElement(__VLS_elements.label, __VLS_elements.label)({});
    __VLS_asFunctionalElement(__VLS_elements.div, __VLS_elements.div)({
        ...{ class: "inputs" },
    });
    __VLS_asFunctionalElement(__VLS_elements.input)({
        type: "range",
        min: "0",
        max: "200",
    });
    (__VLS_ctx.settings.blurThreshold);
    // @ts-ignore
    [settings,];
    __VLS_asFunctionalElement(__VLS_elements.input)({
        type: "number",
        min: "0",
        max: "9999",
    });
    (__VLS_ctx.settings.blurThreshold);
    // @ts-ignore
    [settings,];
    __VLS_asFunctionalElement(__VLS_elements.small, __VLS_elements.small)({});
    __VLS_asFunctionalElement(__VLS_elements.div, __VLS_elements.div)({
        ...{ class: "row" },
    });
    __VLS_asFunctionalElement(__VLS_elements.label, __VLS_elements.label)({});
    __VLS_asFunctionalElement(__VLS_elements.div, __VLS_elements.div)({
        ...{ class: "inputs" },
    });
    __VLS_asFunctionalElement(__VLS_elements.input)({
        type: "range",
        min: "20",
        max: "2000",
        step: "10",
    });
    (__VLS_ctx.settings.bigVideoMb);
    // @ts-ignore
    [settings,];
    __VLS_asFunctionalElement(__VLS_elements.input)({
        type: "number",
        min: "1",
        max: "100000",
    });
    (__VLS_ctx.settings.bigVideoMb);
    // @ts-ignore
    [settings,];
    __VLS_asFunctionalElement(__VLS_elements.div, __VLS_elements.div)({
        ...{ class: "row" },
    });
    __VLS_asFunctionalElement(__VLS_elements.label, __VLS_elements.label)({});
    __VLS_asFunctionalElement(__VLS_elements.div, __VLS_elements.div)({
        ...{ class: "inputs" },
    });
    __VLS_asFunctionalElement(__VLS_elements.input)({
        type: "range",
        min: "0",
        max: "365",
    });
    (__VLS_ctx.settings.screenshotDays);
    // @ts-ignore
    [settings,];
    __VLS_asFunctionalElement(__VLS_elements.input)({
        type: "number",
        min: "0",
        max: "3650",
    });
    (__VLS_ctx.settings.screenshotDays);
    // @ts-ignore
    [settings,];
    __VLS_asFunctionalElement(__VLS_elements.small, __VLS_elements.small)({});
    __VLS_asFunctionalElement(__VLS_elements.div, __VLS_elements.div)({
        ...{ class: "row" },
    });
    __VLS_asFunctionalElement(__VLS_elements.label, __VLS_elements.label)({});
    __VLS_asFunctionalElement(__VLS_elements.div, __VLS_elements.div)({
        ...{ class: "inputs" },
    });
    __VLS_asFunctionalElement(__VLS_elements.input)({
        type: "range",
        min: "300",
        max: "10000",
        step: "100",
    });
    (__VLS_ctx.settings.maxImages);
    // @ts-ignore
    [settings,];
    __VLS_asFunctionalElement(__VLS_elements.input)({
        type: "number",
        min: "100",
        max: "100000",
        step: "100",
    });
    (__VLS_ctx.settings.maxImages);
    // @ts-ignore
    [settings,];
    __VLS_asFunctionalElement(__VLS_elements.div, __VLS_elements.div)({
        ...{ class: "row" },
    });
    __VLS_asFunctionalElement(__VLS_elements.label, __VLS_elements.label)({});
    __VLS_asFunctionalElement(__VLS_elements.div, __VLS_elements.div)({
        ...{ class: "inputs" },
    });
    __VLS_asFunctionalElement(__VLS_elements.label, __VLS_elements.label)({});
    __VLS_asFunctionalElement(__VLS_elements.input)({
        type: "radio",
        value: "trash",
    });
    (__VLS_ctx.settings.deleteMode);
    // @ts-ignore
    [settings,];
    __VLS_asFunctionalElement(__VLS_elements.label, __VLS_elements.label)({});
    __VLS_asFunctionalElement(__VLS_elements.input)({
        type: "radio",
        value: "delete",
    });
    (__VLS_ctx.settings.deleteMode);
    // @ts-ignore
    [settings,];
    __VLS_asFunctionalElement(__VLS_elements.div, __VLS_elements.div)({
        ...{ class: "row" },
    });
    __VLS_asFunctionalElement(__VLS_elements.label, __VLS_elements.label)({});
    __VLS_asFunctionalElement(__VLS_elements.div, __VLS_elements.div)({
        ...{ class: "hd-inputs" },
    });
    __VLS_asFunctionalElement(__VLS_elements.div, __VLS_elements.div)({
        ...{ class: "field" },
    });
    __VLS_asFunctionalElement(__VLS_elements.div, __VLS_elements.div)({
        ...{ class: "lbl" },
    });
    __VLS_asFunctionalElement(__VLS_elements.div, __VLS_elements.div)({
        ...{ class: "controls" },
    });
    __VLS_asFunctionalElement(__VLS_elements.input)({
        type: "range",
        min: "50",
        max: "2000",
        step: "50",
    });
    (__VLS_ctx.settings.hdCacheMb);
    // @ts-ignore
    [settings,];
    __VLS_asFunctionalElement(__VLS_elements.input)({
        type: "number",
        min: "10",
        max: "10000",
        step: "10",
    });
    (__VLS_ctx.settings.hdCacheMb);
    // @ts-ignore
    [settings,];
    __VLS_asFunctionalElement(__VLS_elements.div, __VLS_elements.div)({
        ...{ class: "field" },
    });
    __VLS_asFunctionalElement(__VLS_elements.div, __VLS_elements.div)({
        ...{ class: "lbl" },
    });
    __VLS_asFunctionalElement(__VLS_elements.div, __VLS_elements.div)({
        ...{ class: "controls" },
    });
    __VLS_asFunctionalElement(__VLS_elements.input)({
        type: "number",
        min: "50",
        max: "10000",
        step: "50",
    });
    (__VLS_ctx.settings.hdCacheMaxFiles);
    // @ts-ignore
    [settings,];
    __VLS_asFunctionalElement(__VLS_elements.small, __VLS_elements.small)({});
    if (__VLS_ctx.cacheInfo) {
        // @ts-ignore
        [cacheInfo,];
        __VLS_asFunctionalElement(__VLS_elements.div, __VLS_elements.div)({
            ...{ class: "muted" },
        });
        (__VLS_ctx.cacheInfo.files);
        (__VLS_ctx.fmtBytes(__VLS_ctx.cacheInfo.totalBytes));
        // @ts-ignore
        [cacheInfo, cacheInfo, fmtBytes,];
    }
    __VLS_asFunctionalElement(__VLS_elements.div, __VLS_elements.div)({
        ...{ class: "inputs" },
        ...{ style: {} },
    });
    __VLS_asFunctionalElement(__VLS_elements.button, __VLS_elements.button)({
        ...{ onClick: (...[$event]) => {
                if (!(__VLS_ctx.open))
                    return;
                __VLS_ctx.refreshCacheInfo();
                // @ts-ignore
                [refreshCacheInfo,];
            } },
        ...{ class: "ghost" },
    });
    __VLS_asFunctionalElement(__VLS_elements.button, __VLS_elements.button)({
        ...{ onClick: (...[$event]) => {
                if (!(__VLS_ctx.open))
                    return;
                __VLS_ctx.clearHdCache();
                // @ts-ignore
                [clearHdCache,];
            } },
        ...{ class: "danger" },
    });
    __VLS_asFunctionalElement(__VLS_elements.footer, __VLS_elements.footer)({
        ...{ class: "foot" },
    });
    __VLS_asFunctionalElement(__VLS_elements.button, __VLS_elements.button)({
        ...{ onClick: (...[$event]) => {
                if (!(__VLS_ctx.open))
                    return;
                __VLS_ctx.resetSettings();
                // @ts-ignore
                [resetSettings,];
            } },
        ...{ class: "ghost" },
    });
    __VLS_asFunctionalElement(__VLS_elements.button, __VLS_elements.button)({
        ...{ onClick: (...[$event]) => {
                if (!(__VLS_ctx.open))
                    return;
                __VLS_ctx.emit('close');
                // @ts-ignore
                [emit,];
            } },
        ...{ class: "primary" },
    });
}
/** @type {__VLS_StyleScopedClasses['overlay']} */ ;
/** @type {__VLS_StyleScopedClasses['modal']} */ ;
/** @type {__VLS_StyleScopedClasses['head']} */ ;
/** @type {__VLS_StyleScopedClasses['icon']} */ ;
/** @type {__VLS_StyleScopedClasses['row']} */ ;
/** @type {__VLS_StyleScopedClasses['inputs']} */ ;
/** @type {__VLS_StyleScopedClasses['row']} */ ;
/** @type {__VLS_StyleScopedClasses['inputs']} */ ;
/** @type {__VLS_StyleScopedClasses['row']} */ ;
/** @type {__VLS_StyleScopedClasses['inputs']} */ ;
/** @type {__VLS_StyleScopedClasses['row']} */ ;
/** @type {__VLS_StyleScopedClasses['inputs']} */ ;
/** @type {__VLS_StyleScopedClasses['row']} */ ;
/** @type {__VLS_StyleScopedClasses['inputs']} */ ;
/** @type {__VLS_StyleScopedClasses['row']} */ ;
/** @type {__VLS_StyleScopedClasses['inputs']} */ ;
/** @type {__VLS_StyleScopedClasses['row']} */ ;
/** @type {__VLS_StyleScopedClasses['hd-inputs']} */ ;
/** @type {__VLS_StyleScopedClasses['field']} */ ;
/** @type {__VLS_StyleScopedClasses['lbl']} */ ;
/** @type {__VLS_StyleScopedClasses['controls']} */ ;
/** @type {__VLS_StyleScopedClasses['field']} */ ;
/** @type {__VLS_StyleScopedClasses['lbl']} */ ;
/** @type {__VLS_StyleScopedClasses['controls']} */ ;
/** @type {__VLS_StyleScopedClasses['muted']} */ ;
/** @type {__VLS_StyleScopedClasses['inputs']} */ ;
/** @type {__VLS_StyleScopedClasses['ghost']} */ ;
/** @type {__VLS_StyleScopedClasses['danger']} */ ;
/** @type {__VLS_StyleScopedClasses['foot']} */ ;
/** @type {__VLS_StyleScopedClasses['ghost']} */ ;
/** @type {__VLS_StyleScopedClasses['primary']} */ ;
const __VLS_export = (await import('vue')).defineComponent({
    __typeEmits: {},
    __typeProps: {},
});
export default {};
