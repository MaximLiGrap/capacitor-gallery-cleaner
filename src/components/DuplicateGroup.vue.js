import { computed } from 'vue';
import ThumbImg from './ThumbImg.vue';
const props = defineProps();
const emit = defineEmits();
function score(uri) {
    const it = props.itemByUri.get(uri);
    const sharp = props.sharpByUri.get(uri) ?? 0;
    if (!it)
        return 0;
    // Чем выше резкость и размер, тем лучше
    return sharp * 1.0 + (it.width * it.height) / 1e6 + it.size / (1024 * 1024) * 0.1;
}
const bestUri = computed(() => {
    let best = props.uris[0], bestScore = -Infinity;
    for (const u of props.uris) {
        const s = score(u);
        if (s > bestScore) {
            best = u;
            bestScore = s;
        }
    }
    return best;
});
const others = computed(() => props.uris.filter(u => u !== bestUri.value));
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
__VLS_asFunctionalElement(__VLS_elements.div, __VLS_elements.div)({
    ...{ class: "group" },
});
__VLS_asFunctionalElement(__VLS_elements.div, __VLS_elements.div)({
    ...{ class: "row" },
});
for (const [u] of __VLS_getVForSourceType((__VLS_ctx.uris))) {
    // @ts-ignore
    [uris,];
    /** @type {[typeof ThumbImg, ]} */ ;
    // @ts-ignore
    const __VLS_0 = __VLS_asFunctionalComponent(ThumbImg, new ThumbImg({
        key: (u),
        uri: (u),
    }));
    const __VLS_1 = __VLS_0({
        key: (u),
        uri: (u),
    }, ...__VLS_functionalComponentArgsRest(__VLS_0));
}
__VLS_asFunctionalElement(__VLS_elements.button, __VLS_elements.button)({
    ...{ onClick: (...[$event]) => {
            __VLS_ctx.emit('deleteRest', __VLS_ctx.others);
            // @ts-ignore
            [emit, others,];
        } },
    ...{ class: "danger small" },
});
/** @type {__VLS_StyleScopedClasses['group']} */ ;
/** @type {__VLS_StyleScopedClasses['row']} */ ;
/** @type {__VLS_StyleScopedClasses['danger']} */ ;
/** @type {__VLS_StyleScopedClasses['small']} */ ;
const __VLS_export = (await import('vue')).defineComponent({
    __typeEmits: {},
    __typeProps: {},
});
export default {};
