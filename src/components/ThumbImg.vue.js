import { ref, onMounted, watch, onBeforeUnmount } from 'vue';
import { mediaService } from '@/features/cleaner/services/mediaService';
const props = defineProps();
const src = ref(null);
let aborted = false;
async function load() {
    if (!props.uri)
        return;
    const s = props.size ?? 200;
    try {
        const dataUrl = await mediaService.getThumb(props.uri, s, s);
        if (!aborted)
            src.value = dataUrl;
    }
    catch { }
}
onMounted(load);
watch(() => props.uri, load);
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
__VLS_asFunctionalElement(__VLS_elements.div, __VLS_elements.div)({
    ...{ class: "thumb" },
});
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
/** @type {__VLS_StyleScopedClasses['ph']} */ ;
const __VLS_export = (await import('vue')).defineComponent({
    __typeProps: {},
});
export default {};
