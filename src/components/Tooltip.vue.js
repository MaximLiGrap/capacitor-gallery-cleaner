import { ref, onMounted, onBeforeUnmount } from 'vue';
const props = withDefaults(defineProps(), {
    placement: 'top',
    maxWidth: '280px'
});
const open = ref(false);
let rootEl = null;
function onDocClick(e) {
    if (!rootEl)
        return;
    if (!rootEl.contains(e.target))
        open.value = false;
}
function toggle() { open.value = !open.value; }
onMounted(() => {
    rootEl = document.currentScript?.parentElement ?? null;
    document.addEventListener('click', onDocClick, true);
});
onBeforeUnmount(() => {
    document.removeEventListener('click', onDocClick, true);
});
debugger; /* PartiallyEnd: #3632/scriptSetup.vue */
const __VLS_defaults = {
    placement: 'top',
    maxWidth: '280px'
};
const __VLS_ctx = {
    ...{},
    ...{},
    ...{},
    ...{},
};
let __VLS_elements;
let __VLS_components;
let __VLS_directives;
/** @type {__VLS_StyleScopedClasses['bubble']} */ ;
/** @type {__VLS_StyleScopedClasses['bubble']} */ ;
/** @type {__VLS_StyleScopedClasses['bubble']} */ ;
/** @type {__VLS_StyleScopedClasses['bubble']} */ ;
__VLS_asFunctionalElement(__VLS_elements.span, __VLS_elements.span)({
    ...{ onClick: (__VLS_ctx.) },
    ...{ class: "tooltip" },
});
// @ts-ignore
[,];
__VLS_asFunctionalElement(__VLS_elements.span, __VLS_elements.span)({
    ...{ onClick: (__VLS_ctx.toggle) },
    ...{ class: "trigger" },
});
// @ts-ignore
[toggle,];
var __VLS_0 = {};
__VLS_asFunctionalElement(__VLS_elements.button, __VLS_elements.button)({
    ...{ class: "icon" },
    'aria-label': "Показать подсказку",
});
if (__VLS_ctx.open) {
    // @ts-ignore
    [open,];
    __VLS_asFunctionalElement(__VLS_elements.div, __VLS_elements.div)({
        ...{ class: "bubble" },
        ...{ class: (__VLS_ctx.placement) },
        role: "tooltip",
        ...{ style: ({ maxWidth: __VLS_ctx.maxWidth }) },
    });
    // @ts-ignore
    [placement, maxWidth,];
    (__VLS_ctx.text);
    // @ts-ignore
    [text,];
}
/** @type {__VLS_StyleScopedClasses['tooltip']} */ ;
/** @type {__VLS_StyleScopedClasses['trigger']} */ ;
/** @type {__VLS_StyleScopedClasses['icon']} */ ;
/** @type {__VLS_StyleScopedClasses['bubble']} */ ;
// @ts-ignore
var __VLS_1 = __VLS_0;
const __VLS_base = (await import('vue')).defineComponent({
    __typeProps: {},
    props: {},
});
const __VLS_export = {};
export default {};
