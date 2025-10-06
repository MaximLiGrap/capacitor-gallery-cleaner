<script setup lang="ts">
import { useDupSelection } from '@/features/cleaner/composables/useDupSelection'
import { onMounted, computed, ref, watch } from 'vue'
import { useCleaner } from '@/features/cleaner/composables/useCleaner'
import FeatureCard from '@/components/FeatureCard.vue'
import ProgressBar from '@/components/ProgressBar.vue'
import { useTrash } from '@/features/cleaner/composables/useTrash'
import ThumbImg from '@/components/ThumbImg.vue'
import DuplicateGroup from '@/components/DuplicateGroup.vue'
import FullscreenViewer from '@/components/FullscreenViewer.vue'
import SettingsModal from '@/components/SettingsModal.vue'
import { useSettings, loadSettings } from '@/features/settings/useSettings'
import Tooltip from '@/components/Tooltip.vue'
import { fmtBytes, fmtDate } from '@/features/cleaner/utils/format'
import { mediaService } from '@/features/cleaner/services/mediaService'
const { state, itemByUri, freedPotential, ensurePermissions, scan, deleteBatch, screenshots, oldScreenshots, cancelScan, faceByUri, blurryFiltered } = useCleaner()
const { settings, deleteToTrash } = useSettings()

async function onScan() {
  try {
    // покажем системный диалог, если прав нет
    await ensurePermissions()
    await scan()
  } catch (e) {
    console.error(e)
  }
}

const sel = useDupSelection()
const selectedBytes = computed(() =>
    sel.list.value.reduce((sum, u) => sum + (itemByUri.value.get(u)?.size || 0), 0)
)

function computeBestInGroup(g: string[]) {
  let best = g[0]
  for (const u of g) {
    const a = faceByUri.get(u) || { faces: 0, faceScore: 0 }
    const b = faceByUri.get(best) || { faces: 0, faceScore: 0 }
    if (a.faces > 0 && b.faces === 0) { best = u; continue }
    if (a.faces > 0 && b.faces > 0 && a.faceScore > b.faceScore + 1e-6) { best = u; continue }
    const itU = itemByUri.value.get(u)
    const itB = itemByUri.value.get(best)
    const sharpU = state.sharpByUri.get(u) ?? 0
    const sharpB = state.sharpByUri.get(best) ?? 0
    const baseU = (itU ? (sharpU + itU.width * itU.height / 1e6 + itU.size / (1024 * 1024) * 0.1) : -Infinity)
    const baseB = (itB ? (sharpB + itB.width * itB.height / 1e6 + itB.size / (1024 * 1024) * 0.1) : -Infinity)
    if (baseU > baseB) best = u
  }
  return best
}

function autoSelectAllGroupsExceptBest() {
  for (const g of state.dupGroups) {
    if (g.length <= 1) continue
    const best = computeBestInGroup(g)
    sel.select(g.filter(u => u !== best))
  }
}

function getMeta(uri: string) {
   const it = itemByUri.value.get(uri)
  if (!it) return undefined
  return {
        width: it.width, height: it.height, size: it.size,
        dateTaken: it.dateTaken, bucket: it.bucket, mime: it.mime
    }
  }

const showViewer = ref(false)
    const viewerUris = ref<string[]>([])
    const viewerStart = ref(0)

    function openViewer(uris: string[], start: number) {
        viewerUris.value = uris
       viewerStart.value = start
      showViewer.value = true
          }
    function closeViewer() {
  showViewer.value = false;
  mediaService.clearFullresCache().catch(() => null)
}
    async function deleteCurrentFromViewer(uri: string) {
        await deleteBatch([uri], deleteToTrash)
        // обновим массив вьювера
        viewerUris.value = viewerUris.value.filter(u => u !== uri)
            sel.deselect([uri])
            if (viewerUris.value.length === 0) showViewer.value = false
            else if (viewerStart.value >= viewerUris.value.length) viewerStart.value = viewerUris.value.length - 1
          }

async function deleteSelected() {
  const uris = sel.list.value
  if (!uris.length) return
  await deleteBatch(uris, deleteToTrash)
  sel.deselect(uris) // почистим выделение
}

const { trash, loadTrash, restoreUris, clearTrash, deleteUrisPermanent, daysLeft } = useTrash()

const dayMs = 24 * 60 * 60 * 1000

const totalTrashBytes = computed(() =>
    trash.items.reduce((sum, it) => sum + (it.size || 0), 0)
)

const earliestExpiryMs = computed<number | null>(() => {
  const times = trash.items
      .map(i => i.dateExpires ?? 0)
      .filter(t => typeof t === 'number' && t > 0) as number[]
  return times.length ? Math.min(...times) : null
})

const earliestExpiryDays = computed<number | null>(() => {
  return earliestExpiryMs.value
      ? Math.max(0, Math.ceil((earliestExpiryMs.value - Date.now()) / dayMs))
      : null
})

const trashSubtitle = computed(() => {
  if (!trash.items.length) return 'пусто'
  let s = `${trash.items.length} элемент(ов) • ${fmtBytes(totalTrashBytes.value)}`
  if (earliestExpiryMs.value) {
    s += ` • ближайшее автоудаление: ${fmtDate(earliestExpiryMs.value)} (${earliestExpiryDays.value} дн)`
  }
  return s
})
function itemTooltip(it: any) {
  const d = daysLeft(it)
  const exp = it.dateExpires || 0
  if (d !== null) {
    return `Этот элемент в корзине Android. Он будет автоматически удалён системой через ${d} дн (ориентировочно: ${fmtDate(exp)}). Чтобы сохранить — нажмите «Восстановить».`
  }
  return 'Этот элемент в корзине Android. Обычно система хранит элементы до 30 дней, затем удаляет их автоматически.'
}
const trashGeneralTip =
    'Корзина — безопасное удаление. Элементы обычно хранятся до 30 дней и могут быть восстановлены. «Очистить корзину» — удаление без возможности восстановления.'


function onClearTrash() {
  const ok = confirm('Очистить корзину? Эти элементы будут удалены безвозвратно.')
  if (!ok) return
  clearTrash()
}

function onDeletePermanent(uris: string[]) {
  const ok = confirm('Удалить выбранное безвозвратно?')
  if (!ok) return
  deleteUrisPermanent(uris)
}


const blurryToDelete = computed(() => blurryFiltered.value.map(b => b.uri))
const showSettings = ref(false)

watch(() => [settings.hdCacheMb, settings.hdCacheMaxFiles], ([mb, files]) => {
  mediaService.setFullresCacheLimits(mb as number, files as number).catch(() => null)
})

onMounted(async () => {
  try {
    await Promise.all([ensurePermissions(), loadSettings()])
    await mediaService.setFullresCacheLimits(settings.hdCacheMb, settings.hdCacheMaxFiles)
  } catch (e) { console.error(e) }

})
</script>

<template>
  <main class="wrap">
    <header class="top">
      <h1>Чистильщик галереи</h1>
      <p class="muted">Можно освободить примерно: <b>{{ fmtBytes(freedPotential) }}</b></p>
      <button class="primary" @click="onScan" :disabled="state.scanning">Сканировать</button>
      <button v-if="state.scanning" class="danger" @click="cancelScan">Отменить</button>
      <button class="ghost" @click="showSettings = true">⚙️ Настройки</button>
      <ProgressBar v-if="state.scanning" :value="state.progress" />
    </header>

    <section class="cards">
      <FeatureCard :title="'Дубликаты'" :subtitle="state.dupGroups.length + ' групп'">
        <div v-if="state.dupGroups.length" class="dup-toolbar">
          <div class="muted">Выбрано: <b>{{ sel.count.value }}</b> • {{ fmtBytes(selectedBytes) }}</div>
          <div class="actions">
            <button class="ghost small" @click="autoSelectAllGroupsExceptBest()">Выбрать «кроме лучшего» по всем</button>
            <button class="ghost small" @click="sel.clear()">Снять всё</button>
            <button class="danger small" :disabled="sel.count.value===0" @click="deleteSelected()">
              {{ settings.deleteMode === 'trash' ? 'В корзину' : 'Удалить' }} выбранные ({{ sel.count.value }})
            </button>
          </div>
        </div>

        <div v-if="state.dupGroups.length" class="groups">
          <DuplicateGroup
              v-for="(g, idx) in state.dupGroups"
              :key="idx"
              :uris="g"
              :itemByUri="itemByUri"
              :sharpByUri="state.sharpByUri"
              :faceByUri="faceByUri"
              :isSelected="sel.isSelected"
              :toggleSelect="sel.toggle"
              :selectUris="sel.select"
              :deselectUris="sel.deselect"
              :thumbSize="112"
              @open="(start) => openViewer(g, start as number)"
          />
        </div>
      </FeatureCard>

      <FeatureCard :title="'Размытые'" :subtitle="blurryFiltered.length + ' фото ниже порога'">
        <div v-if="blurryFiltered.length" class="grid">
          <div class="tile" v-for="b in blurryFiltered" :key="b.uri">
            <ThumbImg :uri="b.uri" />
            <div class="meta">S={{ b.sharpness.toFixed(0) }}</div>
          </div>
        </div>
        <button
            v-if="blurryFiltered.length"
            class="danger"
            @click="deleteBatch(blurryToDelete as string[], deleteToTrash)"
        >
          {{ settings.deleteMode === 'trash' ? 'В корзину' : 'Удалить' }} все размытые ниже {{ settings.blurThreshold }}
        </button>
      </FeatureCard>

      <FeatureCard :title="'Большие видео'" :subtitle="state.bigVideos.length + ' файлов ≥'+ settings.bigVideoMb +' МБ'">
        <ul v-if="state.bigVideos.length">
          <li v-for="v in state.bigVideos" :key="v.uri" class="row">
            <span>{{ (v.bucket || 'Видео') }} — {{ fmtBytes(v.size) }}</span>
            <button class="danger small" @click="deleteBatch([v.uri], deleteToTrash)">
                           {{ settings.deleteMode === 'trash' ? 'В корзину' : 'Удалить' }}
            </button>
          </li>
        </ul>
      </FeatureCard>
      <FeatureCard :title="'Скриншоты'" v-if="screenshots" :subtitle="screenshots.length + ' шт.'">
        <div v-if="screenshots.length">
          <p class="muted">Старше {{ settings.screenshotDays }} дней: {{ oldScreenshots.length }}</p>
          <div class="grid">
            <div class="tile" v-for="s in screenshots.slice(0, 24)" :key="s.uri">
              <ThumbImg :uri="s.uri" />
              <div class="meta">📁 {{ s.bucket || 'Screenshots' }}</div>
            </div>
          </div>
          <div style="display:flex; gap:8px; margin-top:8px;">
            <button class="danger" @click="deleteBatch(oldScreenshots.map(s => s.uri) as string[], deleteToTrash)">
                            {{ settings.deleteMode === 'trash' ? 'В корзину' : 'Удалить' }} старые
            </button>
            <button class="danger" @click="deleteBatch(screenshots.map(s => s.uri) as string[], deleteToTrash)">
                           {{ settings.deleteMode === 'trash' ? 'В корзину' : 'Удалить' }} все
            </button>
          </div>
        </div>
      </FeatureCard>
      <FeatureCard :title="'Корзина'" :subtitle="trashSubtitle">
        <div class="row" style="margin-bottom:8px; gap:8px; align-items:center;">
          <button class="ghost" @click="loadTrash()" :disabled="trash.loading">Обновить</button>
          <button class="primary" @click="restoreUris(trash.items.map(i => i.uri) as string[])" :disabled="trash.loading || trash.items.length===0 || trash.restoring">
            Восстановить все
          </button>
          <button class="danger" @click="onClearTrash" :disabled="trash.loading || trash.items.length===0 || trash.deleting">
            Очистить корзину
          </button>
          <Tooltip :text="trashGeneralTip">
            <template #trigger>
              <button class="ghost">ℹ️ Подсказка</button>
            </template>
          </Tooltip>
        </div>

        <div v-if="trash.loading" class="muted">Загрузка корзины…</div>
        <div v-else-if="trash.items.length === 0" class="muted">
          Корзина пуста или не поддерживается на этой версии Android.
        </div>
        <div v-else class="grid">
          <div class="tile" v-for="it in trash.items.slice(0, 60)" :key="it.uri">
            <ThumbImg :uri="it.uri" />
            <div
                class="meta"
                :class="{ warn: (daysLeft(it) ?? 9999) <= 7 }"
            >
              ⏳ {{ daysLeft(it) !== null ? (daysLeft(it) + ' дн') : '—' }}
              <Tooltip :text="itemTooltip(it)">
                <template #trigger>
                  <button class="small" style="margin-left:6px;">?</button>
                </template>
              </Tooltip>
              <button class="small" style="margin-left:6px;" @click="restoreUris([it.uri])">Восстановить</button>
              <button class="small" style="margin-left:6px;" @click="onDeletePermanent([it.uri])">Удалить</button>
            </div>
          </div>
        </div>
      </FeatureCard>
    </section>
    <SettingsModal :open="showSettings" @close="showSettings = false" />
    <FullscreenViewer
             v-if="showViewer"
              :uris="viewerUris"
              :start="viewerStart"
              :isSelected="sel.isSelected"
              :toggleSelect="sel.toggle"
              @close="closeViewer"
             :getMeta="getMeta"
             @deleteCurrent="deleteCurrentFromViewer"
    />
  </main>
</template>

<style scoped>
.wrap { max-width: 980px; margin: 0 auto; padding: 16px; font-family: system-ui, -apple-system, Roboto, Arial; }
.top { display: grid; gap: 8px; }
.muted { color: #666; }
.primary { padding: 10px 16px; border: 0; background: #2d6cdf; color: #fff; border-radius: 8px; }
.ghost { padding: 10px 16px; border: 1px solid #ddd; background: #fff; border-radius: 8px; }
.cards { display: grid; grid-template-columns: repeat(auto-fit,minmax(280px,1fr)); gap: 12px; margin-top: 16px; }
.groups { display: flex; flex-direction: column; gap: 10px; }
.grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(90px, 1fr)); gap: 8px; }
.tile { position: relative; }
.meta { position: absolute; right: 4px; bottom: 4px; background: rgba(0,0,0,.6); color: #fff; font-size: 10px; padding: 2px 4px; border-radius: 4px; }
.meta.warn { background: rgba(226, 61, 61, .85); }
.danger { background: #e23d3d; color: #fff; border: 0; padding: 8px 12px; border-radius: 8px; }
.small { font-size: 12px; padding: 4px 6px; border-radius: 6px; border: 1px solid #ddd; background: #fff; }
.row { display: flex; gap: 10px; flex-wrap: wrap; }
.dup-toolbar {
  display: flex; flex-wrap: wrap; gap: 8px; align-items: center;
  justify-content: space-between; margin-bottom: 8px;
}
.actions { display: flex; gap: 6px; flex-wrap: wrap; }
</style>