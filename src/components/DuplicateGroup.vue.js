import { computed } from 'vue';
import ThumbImg from './ThumbImg.vue';
const props = defineProps();
const emit = defineEmits();
function baseScore(uri) {
    const it = props.itemByUri.get(uri);
    const sharp = props.sharpByUri.get(uri) ?? 0;
    if (!it)
        return -Infinity;
    // базовая эвристика
    return sharp * 1.0 + (it.width * it.height) / 1e6 + it.size / (1024 * 1024) * 0.1;
}
function faceInfo(uri) {
    const m = props.faceByUri.get(uri);
    return { faces: m?.faces ?? 0, faceScore: m?.faceScore ?? 0 };
}
const bestUri = computed(() => {
    let best = props.uris[0];
    for (const u of props.uris) {
        const a = faceInfo(u);
        const b = faceInfo(best);
        // 1) если у u есть лицо, а у best нет — u лучше
        if (a.faces > 0 && b.faces === 0) {
            best = u;
            continue;
        }
        if (a.faces > 0 && b.faces > 0) {
            // 2) среди с лицами сравним faceScore
            if (a.faceScore > b.faceScore + 1e-6) {
                best = u;
                continue;
            }
        }
        // 3) иначе базовая эвристика
        if (baseScore(u) > baseScore(best))
            best = u;
    }
    return best;
});
const others = computed(() => props.uris.filter(u => u !== bestUri.value));
function selectOthers() { props.selectUris(others.value); }
function clearSelectionInGroup() { props.deselectUris(props.uris); }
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
/** @type {__VLS_StyleScopedClasses['chk']} */ ;
__VLS_asFunctionalElement(__VLS_elements.div, __VLS_elements.div)({
    ...{ class: "group" },
});
__VLS_asFunctionalElement(__VLS_elements.div, __VLS_elements.div)({
    ...{ class: "row" },
});
for (const [u, idx] of __VLS_getVForSourceType((__VLS_ctx.uris))) {
    // @ts-ignore
    [uris,];
    __VLS_asFunctionalElement(__VLS_elements.div, __VLS_elements.div)({
        ...{ class: "tile" },
        key: (u),
    });
    /** @type {[typeof ThumbImg, ]} */ ;
    // @ts-ignore
    const __VLS_0 = __VLS_asFunctionalComponent(ThumbImg, new ThumbImg({
        ...{ 'onClick': {} },
        uri: (u),
        ...{ class: "clickable" },
    }));
    const __VLS_1 = __VLS_0({
        ...{ 'onClick': {} },
        uri: (u),
        ...{ class: "clickable" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_0));
    let __VLS_3;
    let __VLS_4;
    const __VLS_5 = ({ click: {} },
        { onClick: (...[$event]) => {
                __VLS_ctx.emit('open', idx);
                // @ts-ignore
                [emit,];
            } });
    var __VLS_2;
    __VLS_asFunctionalElement(__VLS_elements.label, __VLS_elements.label)({
        ...{ class: "chk" },
    });
    __VLS_asFunctionalElement(__VLS_elements.input)({
        ...{ onChange: (...[$event]) => {
                __VLS_ctx.toggleSelect(u);
                // @ts-ignore
                [toggleSelect,];
            } },
        type: "checkbox",
        checked: (__VLS_ctx.isSelected(u)),
    });
    // @ts-ignore
    [isSelected,];
    if (u === __VLS_ctx.bestUri) {
        // @ts-ignore
        [bestUri,];
        __VLS_asFunctionalElement(__VLS_elements.span, __VLS_elements.span)({
            ...{ class: "best" },
        });
    }
    else if (__VLS_ctx.faceByUri.get(u)?.faces) {
        // @ts-ignore
        [faceByUri,];
        __VLS_asFunctionalElement(__VLS_elements.span, __VLS_elements.span)({
            ...{ class: "face" },
        });
    }
}
__VLS_asFunctionalElement(__VLS_elements.div, __VLS_elements.div)({
    ...{ class: "actions" },
});
__VLS_asFunctionalElement(__VLS_elements.button, __VLS_elements.button)({
    ...{ onClick: (...[$event]) => {
            __VLS_ctx.selectOthers();
            // @ts-ignore
            [selectOthers,];
        } },
    ...{ class: "ghost small" },
});
__VLS_asFunctionalElement(__VLS_elements.button, __VLS_elements.button)({
    ...{ onClick: (...[$event]) => {
            __VLS_ctx.clearSelectionInGroup();
            // @ts-ignore
            [clearSelectionInGroup,];
        } },
    ...{ class: "ghost small" },
});
/** @type {__VLS_StyleScopedClasses['group']} */ ;
/** @type {__VLS_StyleScopedClasses['row']} */ ;
/** @type {__VLS_StyleScopedClasses['tile']} */ ;
/** @type {__VLS_StyleScopedClasses['clickable']} */ ;
/** @type {__VLS_StyleScopedClasses['chk']} */ ;
/** @type {__VLS_StyleScopedClasses['best']} */ ;
/** @type {__VLS_StyleScopedClasses['face']} */ ;
/** @type {__VLS_StyleScopedClasses['actions']} */ ;
/** @type {__VLS_StyleScopedClasses['ghost']} */ ;
/** @type {__VLS_StyleScopedClasses['small']} */ ;
/** @type {__VLS_StyleScopedClasses['ghost']} */ ;
/** @type {__VLS_StyleScopedClasses['small']} */ ;
const __VLS_export = (await import('vue')).defineComponent({
    __typeEmits: {},
    __typeProps: {},
});
export default {};
