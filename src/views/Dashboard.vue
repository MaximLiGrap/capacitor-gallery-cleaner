<script setup lang="ts">
import { onMounted, computed } from 'vue'
import { useCleaner } from '@/features/cleaner/composables/useCleaner'
import FeatureCard from '@/components/FeatureCard.vue'
import ProgressBar from '@/components/ProgressBar.vue'
import ThumbImg from '@/components/ThumbImg.vue'
import DuplicateGroup from '@/components/DuplicateGroup.vue'
import { fmtBytes } from '@/features/cleaner/utils/format'
const { state, itemByUri, freedPotential, ensurePermissions, scan, deleteBatch, screenshots, oldScreenshots, cancelScan } = useCleaner()

const blurryBelow = 50
const blurryToDelete = computed(() => state.blurry.filter(b => b.sharpness < blurryBelow).map(b => b.uri))


onMounted(async () => {
  try { await ensurePermissions() } catch (e) { console.error(e) }
})
</script>

<template>
  <main class="wrap">
    <header class="top">
      <h1>Чистильщик галереи</h1>
      <p class="muted">Можно освободить примерно: <b>{{ fmtBytes(freedPotential) }}</b></p>
      <button class="primary" @click="scan" :disabled="state.scanning">Сканировать</button>
      <button v-if="state.scanning" class="danger" @click="cancelScan">Отменить</button>
      <ProgressBar v-if="state.scanning" :value="state.progress" />
    </header>

    <section class="cards">
      <FeatureCard :title="'Дубликаты'" :subtitle="state.dupGroups.length + ' групп'">
        <div v-if="state.dupGroups.length" class="groups">
          <DuplicateGroup
              v-for="(g, idx) in state.dupGroups"
              :key="idx"
              :uris="g"
              :itemByUri="itemByUri"
              :sharpByUri="state.sharpByUri"
              @deleteRest="(uris) => deleteBatch(uris as string[], true)"
          />
        </div>
      </FeatureCard>

      <FeatureCard :title="'Размытые'" :subtitle="state.blurry.length + ' фото ниже порога'">
        <div v-if="state.blurry.length" class="grid">
          <div class="tile" v-for="b in state.blurry" :key="b.uri">
            <ThumbImg :uri="b.uri" />
            <div class="meta">S={{ b.sharpness.toFixed(0) }}</div>
          </div>
        </div>
        <button
            v-if="state.blurry.length"
            class="danger"
            @click="deleteBatch(blurryToDelete as string[], true)"
        >
          В корзину все размытые
        </button>
      </FeatureCard>

      <FeatureCard :title="'Большие видео'" :subtitle="state.bigVideos.length + ' файлов ≥100 МБ'">
        <ul v-if="state.bigVideos.length">
          <li v-for="v in state.bigVideos" :key="v.uri" class="row">
            <span>{{ (v.bucket || 'Видео') }} — {{ fmtBytes(v.size) }}</span>
            <button class="danger small" @click="deleteBatch([v.uri], true)">В корзину</button>
          </li>
        </ul>
      </FeatureCard>
      <FeatureCard :title="'Скриншоты'" v-if="screenshots" :subtitle="screenshots.length + ' шт.'">
        <div v-if="screenshots.length">
          <p class="muted">Старше 30 дней: {{ oldScreenshots.length }}</p>
          <div class="grid">
            <div class="tile" v-for="s in screenshots.slice(0, 24)" :key="s.uri">
              <ThumbImg :uri="s.uri" />
              <div class="meta">📁 {{ s.bucket || 'Screenshots' }}</div>
            </div>
          </div>
          <div style="display:flex; gap:8px; margin-top:8px;">
            <button class="danger" @click="deleteBatch(oldScreenshots.map(s => s.uri) as string[], true)">В корзину старые (30д)</button>
            <button class="danger" @click="deleteBatch(screenshots.map(s => s.uri) as string[], true)">В корзину все</button>
          </div>
        </div>
      </FeatureCard>
    </section>
  </main>
</template>

<style scoped>
.wrap { max-width: 980px; margin: 0 auto; padding: 16px; font-family: system-ui, -apple-system, Roboto, Arial; }
.top { display: grid; gap: 8px; }
.muted { color: #666; }
.primary { padding: 10px 16px; border: 0; background: #2d6cdf; color: #fff; border-radius: 8px; }
.cards { display: grid; grid-template-columns: repeat(auto-fit,minmax(280px,1fr)); gap: 12px; margin-top: 16px; }
.groups { display: flex; flex-direction: column; gap: 10px; }
.grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(90px, 1fr)); gap: 8px; }
.tile { position: relative; }
.meta { position: absolute; right: 4px; bottom: 4px; background: rgba(0,0,0,.6); color: #fff; font-size: 10px; padding: 2px 4px; border-radius: 4px; }
.danger { background: #e23d3d; color: #fff; border: 0; padding: 8px 12px; border-radius: 8px; }
.small { font-size: 12px; padding: 6px 8px; }
</style>