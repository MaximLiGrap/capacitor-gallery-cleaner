import { ref, onMounted, watch, onBeforeUnmount, computed } from 'vue';
import { mediaService } from '@/features/cleaner/services/mediaService';
const props = defineProps();
const boxStyle = computed(() => {
    const s = props.size ?? 96;
    return { width: `${s}px`, height: `${s}px` };
});
const src = ref(null);
let aborted = false;
async function load() {
    if (!props.uri)
        return;
    try {
        const s = props.size ?? 96;
        // берём миниатюру больше реального бокса, чтобы выглядело чётко
        const req = Math.min(2048, s * 2);
        const dataUrl = await mediaService.getThumb(props.uri, req, req);
        if (!aborted)
            src.value = dataUrl;
    }
    catch { }
}
onMounted(load);
watch(() => props.uri, load);
watch(() => props.size, load);
onBeforeUnmount(() => { aborted = true; });
debugger; /* PartiallyEnd: #3632/scriptSetup.vue */
const __VLS_ctx = {
    ...{},
    ...{},
    ...{},
    ...{},
};
let __VLS_elements;
let __VLS_components;
let __VLS_directives;
/** @type {__VLS_StyleScopedClasses['thumb']} */ ;
__VLS_asFunctionalElement(__VLS_elements.div, __VLS_elements.div)({
    ...{ class: "thumb" },
    ...{ style: (__VLS_ctx.boxStyle) },
    ...{ class: ({ rounded: !!__VLS_ctx.rounded }) },
});
// @ts-ignore
[boxStyle, rounded,];
if (__VLS_ctx.src) {
    // @ts-ignore
    [src,];
    __VLS_asFunctionalElement(__VLS_elements.img)({
        src: (__VLS_ctx.src),
        alt: "",
    });
    // @ts-ignore
    [src,];
}
else {
    __VLS_asFunctionalElement(__VLS_elements.div, __VLS_elements.div)({
        ...{ class: "ph" },
    });
}
/** @type {__VLS_StyleScopedClasses['thumb']} */ ;
/** @type {__VLS_StyleScopedClasses['rounded']} */ ;
/** @type {__VLS_StyleScopedClasses['ph']} */ ;
const __VLS_export = (await import('vue')).defineComponent({
    __typeProps: {},
});
export default {};
