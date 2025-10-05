import { onMounted, computed } from 'vue';
import { useCleaner } from '@/features/cleaner/composables/useCleaner';
import FeatureCard from '@/components/FeatureCard.vue';
import ProgressBar from '@/components/ProgressBar.vue';
import ThumbImg from '@/components/ThumbImg.vue';
import DuplicateGroup from '@/components/DuplicateGroup.vue';
import { fmtBytes } from '@/features/cleaner/utils/format';
const { state, itemByUri, freedPotential, ensurePermissions, scan, deleteBatch } = useCleaner();
const blurryBelow = 50;
const blurryToDelete = computed(() => state.blurry.filter(b => b.sharpness < blurryBelow).map(b => b.uri));
onMounted(async () => {
    try {
        await ensurePermissions();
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
    ...{ onClick: (__VLS_ctx.scan) },
    ...{ class: "primary" },
    disabled: (__VLS_ctx.state.scanning),
});
// @ts-ignore
[scan, state,];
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
        ...{ class: "groups" },
    });
    for (const [g, idx] of __VLS_getVForSourceType((__VLS_ctx.state.dupGroups))) {
        // @ts-ignore
        [state,];
        /** @type {[typeof DuplicateGroup, ]} */ ;
        // @ts-ignore
        const __VLS_8 = __VLS_asFunctionalComponent(DuplicateGroup, new DuplicateGroup({
            ...{ 'onDeleteRest': {} },
            key: (idx),
            uris: (g),
            itemByUri: (__VLS_ctx.itemByUri),
            sharpByUri: (__VLS_ctx.state.sharpByUri),
        }));
        const __VLS_9 = __VLS_8({
            ...{ 'onDeleteRest': {} },
            key: (idx),
            uris: (g),
            itemByUri: (__VLS_ctx.itemByUri),
            sharpByUri: (__VLS_ctx.state.sharpByUri),
        }, ...__VLS_functionalComponentArgsRest(__VLS_8));
        let __VLS_11;
        let __VLS_12;
        const __VLS_13 = ({ deleteRest: {} },
            { onDeleteRest: ((uris) => __VLS_ctx.deleteBatch(uris, true)) });
        // @ts-ignore
        [state, itemByUri, deleteBatch,];
        var __VLS_10;
    }
}
var __VLS_6;
/** @type {[typeof FeatureCard, typeof FeatureCard, ]} */ ;
// @ts-ignore
const __VLS_15 = __VLS_asFunctionalComponent(FeatureCard, new FeatureCard({
    title: ('Размытые'),
    subtitle: (__VLS_ctx.state.blurry.length + ' фото ниже порога'),
}));
const __VLS_16 = __VLS_15({
    title: ('Размытые'),
    subtitle: (__VLS_ctx.state.blurry.length + ' фото ниже порога'),
}, ...__VLS_functionalComponentArgsRest(__VLS_15));
const { default: __VLS_18 } = __VLS_17.slots;
// @ts-ignore
[state,];
if (__VLS_ctx.state.blurry.length) {
    // @ts-ignore
    [state,];
    __VLS_asFunctionalElement(__VLS_elements.div, __VLS_elements.div)({
        ...{ class: "grid" },
    });
    for (const [b] of __VLS_getVForSourceType((__VLS_ctx.state.blurry))) {
        // @ts-ignore
        [state,];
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
if (__VLS_ctx.state.blurry.length) {
    // @ts-ignore
    [state,];
    __VLS_asFunctionalElement(__VLS_elements.button, __VLS_elements.button)({
        ...{ onClick: (...[$event]) => {
                if (!(__VLS_ctx.state.blurry.length))
                    return;
                __VLS_ctx.deleteBatch(__VLS_ctx.blurryToDelete, true);
                // @ts-ignore
                [deleteBatch, blurryToDelete,];
            } },
        ...{ class: "danger" },
    });
}
var __VLS_17;
/** @type {[typeof FeatureCard, typeof FeatureCard, ]} */ ;
// @ts-ignore
const __VLS_23 = __VLS_asFunctionalComponent(FeatureCard, new FeatureCard({
    title: ('Большие видео'),
    subtitle: (__VLS_ctx.state.bigVideos.length + ' файлов ≥100 МБ'),
}));
const __VLS_24 = __VLS_23({
    title: ('Большие видео'),
    subtitle: (__VLS_ctx.state.bigVideos.length + ' файлов ≥100 МБ'),
}, ...__VLS_functionalComponentArgsRest(__VLS_23));
const { default: __VLS_26 } = __VLS_25.slots;
// @ts-ignore
[state,];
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
                    __VLS_ctx.deleteBatch([v.uri], true);
                    // @ts-ignore
                    [deleteBatch,];
                } },
            ...{ class: "danger small" },
        });
    }
}
var __VLS_25;
/** @type {__VLS_StyleScopedClasses['wrap']} */ ;
/** @type {__VLS_StyleScopedClasses['top']} */ ;
/** @type {__VLS_StyleScopedClasses['muted']} */ ;
/** @type {__VLS_StyleScopedClasses['primary']} */ ;
/** @type {__VLS_StyleScopedClasses['cards']} */ ;
/** @type {__VLS_StyleScopedClasses['groups']} */ ;
/** @type {__VLS_StyleScopedClasses['grid']} */ ;
/** @type {__VLS_StyleScopedClasses['tile']} */ ;
/** @type {__VLS_StyleScopedClasses['meta']} */ ;
/** @type {__VLS_StyleScopedClasses['danger']} */ ;
/** @type {__VLS_StyleScopedClasses['row']} */ ;
/** @type {__VLS_StyleScopedClasses['danger']} */ ;
/** @type {__VLS_StyleScopedClasses['small']} */ ;
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
