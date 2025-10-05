import { ref, computed } from 'vue';
export function useDupSelection() {
    const selected = ref(new Set());
    function isSelected(uri) { return selected.value.has(uri); }
    function select(uris) {
        const s = new Set(selected.value);
        for (const u of uris)
            s.add(u);
        selected.value = s;
    }
    function deselect(uris) {
        const s = new Set(selected.value);
        for (const u of uris)
            s.delete(u);
        selected.value = s;
    }
    function toggle(uri) {
        const s = new Set(selected.value);
        if (s.has(uri))
            s.delete(uri);
        else
            s.add(uri);
        selected.value = s;
    }
    function clear() { selected.value = new Set(); }
    const count = computed(() => selected.value.size);
    const list = computed(() => Array.from(selected.value));
    return { selected, isSelected, select, deselect, toggle, clear, count, list };
}
