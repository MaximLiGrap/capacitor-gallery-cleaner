import { ref, watch, onMounted, onBeforeUnmount, computed } from 'vue';
import { mediaService } from '@/features/cleaner/services/mediaService';
import { fmtBytes, fmtDate } from '@/features/cleaner/utils/format';
import { StatusBar } from '@capacitor/status-bar';
import { App } from '@capacitor/app';
const props = defineProps();
const emit = defineEmits();
const index = ref(props.start ?? 0);
watch(() => props.start, (s) => {
    if (typeof s === 'number')
        index.value = Math.min(Math.max(0, s), props.uris.length - 1);
});
const images = ref({});
const loading = ref(false);
const vw = ref(window.innerWidth);
const vh = ref(window.innerHeight);
// Слайдер (когда scale=1)
const slideDx = ref(0);
const slideAnim = ref(false);
let slideStartX = 0;
let slideDragging = false;
// Зум/пан
const scale = ref(1);
const minScale = 1;
const maxScale = 4;
const tx = ref(0);
const ty = ref(0);
let panStartX = 0;
let panStartY = 0;
let panStartTx = 0;
let panStartTy = 0;
// Pinch
let pinchActive = false;
let pinchStartDist = 0;
let pinchStartScale = 1;
// double tap
let lastTap = 0;
const currentUri = computed(() => props.uris[index.value]);
const currentMeta = computed(() => props.getMeta(currentUri.value) || {});
// натуральные размеры изображений при загрузке
const natural = ref({});
function onImgLoad(u, e) {
    const img = e.target;
    natural.value[u] = { w: img.naturalWidth, h: img.naturalHeight };
}
// размеры “вписанного” изображения при scale=1 (fit contain)
function baseFitDims(u) {
    const n = natural.value[u];
    if (!n || !n.w || !n.h)
        return { w: Math.min(vw.value, vh.value), h: Math.min(vw.value, vh.value) };
    const r = Math.min(vw.value / n.w, vh.value / n.h);
    return { w: n.w * r, h: n.h * r };
}
function clamp(n, a, b) {
    return Math.min(b, Math.max(a, n));
}
// Кламп панорамирования с учётом реальных размеров
function clampPan() {
    const u = currentUri.value;
    const base = baseFitDims(u);
    const maxX = Math.max(0, (scale.value - 1) * base.w / 2);
    const maxY = Math.max(0, (scale.value - 1) * base.h / 2);
    tx.value = Math.max(-maxX, Math.min(maxX, tx.value));
    ty.value = Math.max(-maxY, Math.min(maxY, ty.value));
}
// на время вьювера — убираем overlay статус-бара и ловим кнопу “Назад”
let backSub = null;
onMounted(async () => {
    try {
        await StatusBar.setOverlaysWebView({ overlay: false });
    }
    catch { }
    backSub = await App.addListener('backButton', () => emit('close'));
    loadAround();
    window.addEventListener('resize', onResize);
    window.addEventListener('keydown', onKey);
});
function resetView() {
    scale.value = 1;
    tx.value = 0;
    ty.value = 0;
    slideDx.value = 0;
}
async function ensureLoaded(i, size = 1600) {
    if (i < 0 || i >= props.uris.length)
        return;
    const uri = props.uris[i];
    if (images.value[uri])
        return;
    try {
        const dataUrl = await mediaService.getThumb(uri, size, size);
        images.value = { ...images.value, [uri]: dataUrl };
    }
    catch { }
}
async function loadAround() {
    loading.value = true;
    await ensureLoaded(index.value, 2000);
    await Promise.all([ensureLoaded(index.value - 1), ensureLoaded(index.value + 1)]);
    loading.value = false;
}
watch(() => index.value, () => {
    resetView();
    loadAround();
});
watch(() => props.uris, () => {
    index.value = Math.min(index.value, props.uris.length - 1);
    loadAround();
});
onMounted(() => {
    loadAround();
    window.addEventListener('resize', onResize);
    window.addEventListener('keydown', onKey);
});
onBeforeUnmount(async () => {
    try {
        await StatusBar.setOverlaysWebView({ overlay: true });
    }
    catch { }
    backSub?.remove?.();
    window.removeEventListener('resize', onResize);
    window.removeEventListener('keydown', onKey);
});
function onResize() { vw.value = window.innerWidth; vh.value = window.innerHeight; }
function onKey(e) {
    if (e.key === 'ArrowLeft')
        prev();
    else if (e.key === 'ArrowRight')
        next();
    else if (e.key === 'Escape')
        emit('close');
}
// Touch handlers: отличаем pinch/pan/slide
function onTouchStart(e) {
    if (e.touches.length === 2) {
        pinchActive = true;
        pinchStartDist = dist(e.touches[0], e.touches[1]);
        pinchStartScale = scale.value;
    }
    else if (e.touches.length === 1) {
        const t = e.touches[0];
        if (scale.value > 1) {
            panStartX = t.clientX;
            panStartY = t.clientY;
            panStartTx = tx.value;
            panStartTy = ty.value;
        }
        else {
            slideDragging = true;
            slideAnim.value = false;
            slideStartX = t.clientX;
            slideDx.value = 0;
        }
    }
}
function onTouchMove(e) {
    if (pinchActive && e.touches.length === 2) {
        const d = dist(e.touches[0], e.touches[1]);
        scale.value = clamp(pinchStartScale * (d / pinchStartDist), minScale, maxScale);
        clampPan();
    }
    else if (!pinchActive && e.touches.length === 1) {
        const t = e.touches[0];
        if (scale.value > 1) {
            tx.value = panStartTx + (t.clientX - panStartX);
            ty.value = panStartTy + (t.clientY - panStartY);
            clampPan();
        }
        else if (slideDragging) {
            slideDx.value = t.clientX - slideStartX;
        }
    }
}
function onTouchEnd(e) {
    if (pinchActive && e.touches.length < 2) {
        pinchActive = false;
        return;
    }
    if (scale.value > 1)
        return;
    if (!slideDragging)
        return;
    slideDragging = false;
    const threshold = Math.max(60, vw.value * 0.15);
    if (slideDx.value < -threshold)
        next();
    else if (slideDx.value > threshold)
        prev();
    else {
        slideAnim.value = true;
        slideDx.value = 0;
        setTimeout(() => { slideAnim.value = false; }, 200);
    }
}
function dist(a, b) {
    const dx = a.clientX - b.clientX;
    const dy = a.clientY - b.clientY;
    return Math.hypot(dx, dy);
}
function prev() {
    if (index.value > 0) {
        slideAnim.value = true;
        index.value -= 1;
        slideDx.value = 0;
        setTimeout(() => slideAnim.value = false, 200);
    }
    else {
        slideAnim.value = true;
        slideDx.value = 0;
        setTimeout(() => slideAnim.value = false, 200);
    }
}
function next() {
    if (index.value < props.uris.length - 1) {
        slideAnim.value = true;
        index.value += 1;
        slideDx.value = 0;
        setTimeout(() => slideAnim.value = false, 200);
    }
    else {
        slideAnim.value = true;
        slideDx.value = 0;
        setTimeout(() => slideAnim.value = false, 200);
    }
}
function onMouseDown(e) {
    if (scale.value <= 1)
        return;
    e.preventDefault();
    slideDragging = false;
    panStartX = e.clientX;
    panStartY = e.clientY;
    panStartTx = tx.value;
    panStartTy = ty.value;
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
}
function onMouseMove(e) {
    tx.value = panStartTx + (e.clientX - panStartX);
    ty.value = panStartTy + (e.clientY - panStartY);
    clampPan();
}
function onMouseUp() {
    window.removeEventListener('mousemove', onMouseMove);
    window.removeEventListener('mouseup', onMouseUp);
}
function onToggleSelect() {
    const u = currentUri.value;
    if (u)
        props.toggleSelect(u);
}
function onDelete() {
    const u = currentUri.value;
    if (u)
        emit('deleteCurrent', u);
}
const railStyle = computed(() => {
    const base = -index.value * vw.value + (scale.value > 1 ? 0 : slideDx.value);
    return {
        transform: `translateX(${base}px)`,
        transition: slideAnim.value ? 'transform .2s ease' : 'none'
    };
});
// стиль для картинки
const imgStyle = computed(() => ({
    transform: `translate(${tx.value}px, ${ty.value}px) scale(${scale.value})`,
    transformOrigin: 'center center',
}));
const dots = computed(() => props.uris.map((u, i) => ({
    uri: u,
    current: i === index.value,
    checked: props.isSelected(u)
})));
const full = ref({});
const fullRequesting = ref({});
async function ensureFullAt(i) {
    if (i < 0 || i >= props.uris.length)
        return;
    const u = props.uris[i];
    if (full.value[u] || fullRequesting.value[u])
        return;
    try {
        fullRequesting.value = { ...fullRequesting.value, [u]: true };
        const web = await mediaService.getFullResWebPath(u);
        full.value = { ...full.value, [u]: web };
    }
    finally {
        const copy = { ...fullRequesting.value };
        delete copy[u];
        fullRequesting.value = copy;
    }
}
function wantFullIfZoomed() {
    if (scale.value >= 2) {
        ensureFullAt(index.value);
        ensureFullAt(index.value + 1);
        ensureFullAt(index.value - 1);
    }
}
watch(() => scale.value, wantFullIfZoomed);
watch(() => index.value, () => { resetView(); loadAround(); /* full подгрузится при зуме */ });
function onDoubleTap() {
    const now = Date.now();
    if (now - lastTap < 300) {
        if (scale.value === 1) {
            scale.value = 2.5;
            wantFullIfZoomed();
        }
        else {
            scale.value = 1;
            tx.value = 0;
            ty.value = 0;
        }
    }
    lastTap = now;
}
function onWheel(e) {
    e.preventDefault();
    const dir = e.deltaY > 0 ? -1 : 1;
    scale.value = clamp(scale.value + dir * 0.2, minScale, maxScale);
    clampPan();
    wantFullIfZoomed();
}
const srcFor = (u) => full.value[u] || images.value[u];
const isFullReady = (u) => !!full.value[u];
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
/** @type {__VLS_StyleScopedClasses['bar']} */ ;
/** @type {__VLS_StyleScopedClasses['bar']} */ ;
/** @type {__VLS_StyleScopedClasses['top']} */ ;
/** @type {__VLS_StyleScopedClasses['bar']} */ ;
/** @type {__VLS_StyleScopedClasses['bottom']} */ ;
/** @type {__VLS_StyleScopedClasses['icon']} */ ;
/** @type {__VLS_StyleScopedClasses['slide']} */ ;
/** @type {__VLS_StyleScopedClasses['dot']} */ ;
/** @type {__VLS_StyleScopedClasses['dot']} */ ;
/** @type {__VLS_StyleScopedClasses['icon']} */ ;
__VLS_asFunctionalElement(__VLS_elements.div, __VLS_elements.div)({
    ...{ onTouchstart: (__VLS_ctx.onTouchStart) },
    ...{ onTouchmove: (__VLS_ctx.onTouchMove) },
    ...{ onTouchend: (__VLS_ctx.onTouchEnd) },
    ...{ onWheel: (__VLS_ctx.onWheel) },
    ...{ onDblclick: (__VLS_ctx.onDoubleTap) },
    ...{ class: "fs" },
});
// @ts-ignore
[onTouchStart, onTouchMove, onTouchEnd, onWheel, onDoubleTap,];
__VLS_asFunctionalElement(__VLS_elements.header, __VLS_elements.header)({
    ...{ class: "bar top" },
});
__VLS_asFunctionalElement(__VLS_elements.button, __VLS_elements.button)({
    ...{ onClick: (...[$event]) => {
            __VLS_ctx.$emit('close');
            // @ts-ignore
            [$emit,];
        } },
    ...{ class: "icon" },
});
__VLS_asFunctionalElement(__VLS_elements.div, __VLS_elements.div)({
    ...{ class: "title" },
});
(__VLS_ctx.index + 1);
(__VLS_ctx.uris.length);
// @ts-ignore
[index, uris,];
__VLS_asFunctionalElement(__VLS_elements.div, __VLS_elements.div)({
    ...{ class: "actions" },
});
__VLS_asFunctionalElement(__VLS_elements.button, __VLS_elements.button)({
    ...{ onClick: (__VLS_ctx.onToggleSelect) },
    ...{ class: "icon" },
});
// @ts-ignore
[onToggleSelect,];
(__VLS_ctx.isSelected(__VLS_ctx.currentUri) ? '✅ Выбрано' : '☐ Выбрать');
// @ts-ignore
[isSelected, currentUri,];
__VLS_asFunctionalElement(__VLS_elements.button, __VLS_elements.button)({
    ...{ onClick: (...[$event]) => {
            __VLS_ctx.ensureFullAt(__VLS_ctx.index);
            // @ts-ignore
            [index, ensureFullAt,];
        } },
    ...{ class: "icon" },
    ...{ class: ({ active: __VLS_ctx.isFullReady(__VLS_ctx.currentUri) }) },
});
// @ts-ignore
[currentUri, isFullReady,];
if (__VLS_ctx.isFullReady(__VLS_ctx.currentUri)) {
    // @ts-ignore
    [currentUri, isFullReady,];
    __VLS_asFunctionalElement(__VLS_elements.span, __VLS_elements.span)({});
}
else {
    __VLS_asFunctionalElement(__VLS_elements.span, __VLS_elements.span)({});
}
__VLS_asFunctionalElement(__VLS_elements.button, __VLS_elements.button)({
    ...{ onClick: (__VLS_ctx.onDelete) },
    ...{ class: "icon danger" },
});
// @ts-ignore
[onDelete,];
__VLS_asFunctionalElement(__VLS_elements.div, __VLS_elements.div)({
    ...{ onMousedown: (__VLS_ctx.onMouseDown) },
    ...{ class: "rail" },
    ...{ style: (__VLS_ctx.railStyle) },
});
// @ts-ignore
[onMouseDown, railStyle,];
for (const [u] of __VLS_getVForSourceType((__VLS_ctx.uris))) {
    // @ts-ignore
    [uris,];
    __VLS_asFunctionalElement(__VLS_elements.div, __VLS_elements.div)({
        ...{ class: "slide" },
        key: (u),
    });
    if (__VLS_ctx.srcFor(u)) {
        // @ts-ignore
        [srcFor,];
        __VLS_asFunctionalElement(__VLS_elements.img)({
            ...{ onLoad: (...[$event]) => {
                    if (!(__VLS_ctx.srcFor(u)))
                        return;
                    __VLS_ctx.onImgLoad(u, $event);
                    // @ts-ignore
                    [onImgLoad,];
                } },
            src: (__VLS_ctx.srcFor(u)),
            ...{ style: (__VLS_ctx.imgStyle) },
        });
        // @ts-ignore
        [srcFor, imgStyle,];
    }
    else {
        __VLS_asFunctionalElement(__VLS_elements.div, __VLS_elements.div)({
            ...{ class: "loading" },
        });
    }
}
__VLS_asFunctionalElement(__VLS_elements.footer, __VLS_elements.footer)({
    ...{ class: "bar bottom" },
});
__VLS_asFunctionalElement(__VLS_elements.div, __VLS_elements.div)({
    ...{ class: "meta" },
});
if (__VLS_ctx.currentMeta) {
    // @ts-ignore
    [currentMeta,];
    if (__VLS_ctx.currentMeta.width && __VLS_ctx.currentMeta.height) {
        // @ts-ignore
        [currentMeta, currentMeta,];
        __VLS_asFunctionalElement(__VLS_elements.span, __VLS_elements.span)({});
        (__VLS_ctx.currentMeta.width);
        (__VLS_ctx.currentMeta.height);
        // @ts-ignore
        [currentMeta, currentMeta,];
    }
    if (__VLS_ctx.currentMeta.size) {
        // @ts-ignore
        [currentMeta,];
        __VLS_asFunctionalElement(__VLS_elements.span, __VLS_elements.span)({});
        (__VLS_ctx.fmtBytes(__VLS_ctx.currentMeta.size));
        // @ts-ignore
        [currentMeta, fmtBytes,];
    }
    if (__VLS_ctx.currentMeta.dateTaken) {
        // @ts-ignore
        [currentMeta,];
        __VLS_asFunctionalElement(__VLS_elements.span, __VLS_elements.span)({});
        (__VLS_ctx.fmtDate(__VLS_ctx.currentMeta.dateTaken));
        // @ts-ignore
        [currentMeta, fmtDate,];
    }
    if (__VLS_ctx.currentMeta.bucket) {
        // @ts-ignore
        [currentMeta,];
        __VLS_asFunctionalElement(__VLS_elements.span, __VLS_elements.span)({});
        (__VLS_ctx.currentMeta.bucket);
        // @ts-ignore
        [currentMeta,];
    }
    if (__VLS_ctx.currentMeta.mime) {
        // @ts-ignore
        [currentMeta,];
        __VLS_asFunctionalElement(__VLS_elements.span, __VLS_elements.span)({});
        (__VLS_ctx.currentMeta.mime);
        // @ts-ignore
        [currentMeta,];
    }
}
__VLS_asFunctionalElement(__VLS_elements.div, __VLS_elements.div)({
    ...{ class: "dots" },
});
for (const [d, i] of __VLS_getVForSourceType((__VLS_ctx.dots))) {
    // @ts-ignore
    [dots,];
    __VLS_asFunctionalElement(__VLS_elements.button)({
        ...{ onClick: (...[$event]) => {
                __VLS_ctx.index = i;
                // @ts-ignore
                [index,];
            } },
        key: (d.uri),
        ...{ class: "dot" },
        ...{ class: ({ current: d.current, checked: d.checked }) },
        title: (d.checked ? 'Выбрано' : 'Не выбрано'),
    });
}
/** @type {__VLS_StyleScopedClasses['fs']} */ ;
/** @type {__VLS_StyleScopedClasses['bar']} */ ;
/** @type {__VLS_StyleScopedClasses['top']} */ ;
/** @type {__VLS_StyleScopedClasses['icon']} */ ;
/** @type {__VLS_StyleScopedClasses['title']} */ ;
/** @type {__VLS_StyleScopedClasses['actions']} */ ;
/** @type {__VLS_StyleScopedClasses['icon']} */ ;
/** @type {__VLS_StyleScopedClasses['icon']} */ ;
/** @type {__VLS_StyleScopedClasses['active']} */ ;
/** @type {__VLS_StyleScopedClasses['icon']} */ ;
/** @type {__VLS_StyleScopedClasses['danger']} */ ;
/** @type {__VLS_StyleScopedClasses['rail']} */ ;
/** @type {__VLS_StyleScopedClasses['slide']} */ ;
/** @type {__VLS_StyleScopedClasses['loading']} */ ;
/** @type {__VLS_StyleScopedClasses['bar']} */ ;
/** @type {__VLS_StyleScopedClasses['bottom']} */ ;
/** @type {__VLS_StyleScopedClasses['meta']} */ ;
/** @type {__VLS_StyleScopedClasses['dots']} */ ;
/** @type {__VLS_StyleScopedClasses['dot']} */ ;
/** @type {__VLS_StyleScopedClasses['current']} */ ;
/** @type {__VLS_StyleScopedClasses['checked']} */ ;
const __VLS_export = (await import('vue')).defineComponent({
    __typeEmits: {},
    __typeProps: {},
});
export default {};
