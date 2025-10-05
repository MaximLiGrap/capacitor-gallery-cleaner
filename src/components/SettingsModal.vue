<script setup lang="ts">
import { useSettings, resetSettings } from '@/features/settings/useSettings'
import { ref, watch, onMounted } from 'vue'
import { fmtBytes } from '@/features/cleaner/utils/format'
import { mediaService } from '@/features/cleaner/services/mediaService'

const props = defineProps<{ open: boolean }>()
const emit = defineEmits<{ (e: 'close'): void }>()
const { settings } = useSettings()

const cacheInfo = ref<{ files: number; totalBytes: number; limitBytes: number; limitFiles: number } | null>(null)

async function refreshCacheInfo() {
  const info = await mediaService.getFullresCacheInfo()
  cacheInfo.value = {
    files: info.files, totalBytes: info.totalBytes,
    limitBytes: info.limitBytes, limitFiles: info.limitFiles
  }
}
async function applyHdLimits() {
  await mediaService.setFullresCacheLimits(settings.hdCacheMb, settings.hdCacheMaxFiles).catch(() => null)
  await refreshCacheInfo()
}

watch(() => props.open, (o) => { if (o) { refreshCacheInfo(); applyHdLimits() } })
watch(() => [settings.hdCacheMb, settings.hdCacheMaxFiles], () => { if (props.open) applyHdLimits() })

async function clearHdCache() {
  await mediaService.clearFullresCache()
  await refreshCacheInfo()
}
</script>

<template>
  <div v-if="open" class="overlay" @click.self="emit('close')">
    <div class="modal">
      <header class="head">
        <h3>Настройки</h3>
        <button class="icon" @click="emit('close')">✖</button>
      </header>

      <div class="row">
        <label>Дубликаты: макс. расстояние Хэмминга</label>
        <div class="inputs">
          <input type="range" min="0" max="16" v-model.number="settings.dupHamming" />
          <input type="number" min="0" max="16" v-model.number="settings.dupHamming" />
        </div>
        <small>Чем выше — тем больше “похожих” попадут в одну группу. Изменение применится после нового сканирования.</small>
      </div>

      <div class="row">
        <label>Размытые: порог резкости</label>
        <div class="inputs">
          <input type="range" min="0" max="200" v-model.number="settings.blurThreshold" />
          <input type="number" min="0" max="9999" v-model.number="settings.blurThreshold" />
        </div>
        <small>Ниже порога — считаем размытыми.</small>
      </div>

      <div class="row">
        <label>Большие видео (МБ)</label>
        <div class="inputs">
          <input type="range" min="20" max="2000" step="10" v-model.number="settings.bigVideoMb" />
          <input type="number" min="1" max="100000" v-model.number="settings.bigVideoMb" />
        </div>
      </div>

      <div class="row">
        <label>Скриншоты: старше N дней</label>
        <div class="inputs">
          <input type="range" min="0" max="365" v-model.number="settings.screenshotDays" />
          <input type="number" min="0" max="3650" v-model.number="settings.screenshotDays" />
        </div>
        <small>0 = предлагать удалить все скриншоты.</small>
      </div>

      <div class="row">
        <label>Сколько фото сканировать за проход</label>
        <div class="inputs">
          <input type="range" min="300" max="10000" step="100" v-model.number="settings.maxImages" />
          <input type="number" min="100" max="100000" step="100" v-model.number="settings.maxImages" />
        </div>
      </div>

      <div class="row">
        <label>Режим удаления</label>
        <div class="inputs">
          <label><input type="radio" value="trash" v-model="settings.deleteMode" /> В корзину</label>
          <label><input type="radio" value="delete" v-model="settings.deleteMode" /> Удалять навсегда</label>
        </div>
      </div>
      <div class="row">
        <label>HD‑кэш (full‑res): лимиты</label>

        <!-- было: <div class="inputs"> ... много в одну строку ... </div> -->
        <div class="hd-inputs">
          <div class="field">
            <div class="lbl">Размер, МБ:</div>
            <div class="controls">
              <input type="range" min="50" max="2000" step="50" v-model.number="settings.hdCacheMb" />
              <input type="number" min="10" max="10000" step="10" v-model.number="settings.hdCacheMb" />
            </div>
          </div>

          <div class="field">
            <div class="lbl">Файлов, макс.:</div>
            <div class="controls">
              <input type="number" min="50" max="10000" step="50" v-model.number="settings.hdCacheMaxFiles" />
            </div>
          </div>
        </div>

        <small>Кэш очищается автоматически (LRU), начиная с самых старых. Изменение лимитов применяется сразу.</small>

        <div v-if="cacheInfo" class="muted">
          Текущий: {{ cacheInfo.files }} файл(ов) • {{ fmtBytes(cacheInfo.totalBytes) }}
        </div>
        <div class="inputs" style="margin-top:8px;">
          <button class="ghost" @click="refreshCacheInfo()">Обновить</button>
          <button class="danger" @click="clearHdCache()">Очистить HD‑кэш</button>
        </div>
      </div>

      <footer class="foot">
        <button class="ghost" @click="resetSettings()">Сбросить</button>
        <button class="primary" @click="emit('close')">Готово</button>
      </footer>
    </div>
  </div>
</template>

<style scoped>
.overlay { position: fixed; inset: 0; background: rgba(0,0,0,.3); display: grid; place-items: center; z-index: 2000; }
.modal { width: min(680px, 92vw); max-height: 86vh; overflow: auto; background: #fff; border-radius: 12px; padding: 12px; box-shadow: 0 10px 30px rgba(0,0,0,.2);box-sizing: border-box; overflow-x: hidden; }
.head { display:flex; align-items:center; justify-content:space-between; margin-bottom:8px; }
.icon { background: transparent; border: 0; font-size: 18px; }
.row { display: grid; gap: 6px; margin: 10px 0; }
.inputs { display: flex; gap: 8px; align-items: center; }
input[type="number"] { width: 100px; padding: 6px 8px; }
.foot { display: flex; justify-content: flex-end; gap: 8px; margin-top: 12px; }
.primary { padding: 8px 12px; border: 0; background: #2d6cdf; color: #fff; border-radius: 8px; }
.ghost { padding: 8px 12px; border: 1px solid #ddd; background: #fff; border-radius: 8px; }
.danger { background: #e23d3d; color: #fff; border: 0; padding: 8px 12px; border-radius: 8px; }
/* общий контейнер для HD-кэша: 2 колонки, на узких — 1 */
.hd-inputs {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px 12px;
  width: 100%;
}
@media (max-width: 640px) {
  .hd-inputs { grid-template-columns: 1fr; }
}
/* поле: подпись + контролы в две строки */
.field { display: grid; gap: 6px; min-width: 0; }
.lbl { color: #333; }

/* контролы: диапазон тянется, number компактный */
.controls { display: flex; gap: 8px; align-items: center; min-width: 0; }
.controls input[type="range"] { flex: 1 1 auto; min-width: 140px; max-width: 100%; }
.controls input[type="number"] { width: 110px; max-width: 40vw; }

/* на очень узких экранах стекаем контролы вертикально */
@media (max-width: 420px) {
  .controls { flex-direction: column; align-items: stretch; }
  .controls input[type="number"] { width: 100%; max-width: 100%; }
}
</style>