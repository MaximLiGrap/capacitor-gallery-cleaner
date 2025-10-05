import { reactive, watch, computed, ref } from 'vue'
import { Preferences } from '@capacitor/preferences'

export type AppSettings = {
    dupHamming: number        // расстояние Хэмминга (0–16) для групп дубликатов
    blurThreshold: number     // порог резкости: ниже — считаем размытым
    bigVideoMb: number        // видео ≥ этого порога считаются “большими”
    screenshotDays: number    // старше N дней — предлагать удалить (0 = все)
    maxImages: number         // сколько фото сканировать за проход
    deleteMode: 'trash' | 'delete'// удаление в корзину или насовсем
    hdCacheMb: number
    hdCacheMaxFiles: number
}

const DEFAULTS: AppSettings = {
    dupHamming: 8,
    blurThreshold: 50,
    bigVideoMb: 100,
    screenshotDays: 30,
    maxImages: 1200,
    deleteMode: 'trash',
    hdCacheMb: 300,
    hdCacheMaxFiles: 1000
}

const KEY = 'settings/v1'
const settings = reactive<AppSettings>({ ...DEFAULTS })
const ready = ref(false)

export async function loadSettings() {
    try {
        const { value } = await Preferences.get({ key: KEY })
        if (value) Object.assign(settings, { ...DEFAULTS, ...JSON.parse(value) })
    } catch {}
    ready.value = true
}

watch(
    () => ({ ...settings }),
    (s) => Preferences.set({ key: KEY, value: JSON.stringify(s) }),
    { deep: true }
)

export function resetSettings() {
    Object.assign(settings, DEFAULTS)
}

export function useSettings() {
    return {
        settings,
        ready,
        loadSettings,
        resetSettings,
        deleteToTrash: computed(() => settings.deleteMode === 'trash')
    }
}