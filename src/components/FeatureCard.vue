<script setup lang="ts">
defineProps<{ title: string; subtitle?: string }>()
</script>

<template>
  <div class="card">
    <h3>{{ title }}</h3>
    <p class="muted" v-if="subtitle">{{ subtitle }}</p>
    <slot />
  </div>
</template>

<style scoped>
.card { border: 1px solid #e5e5e5; border-radius: 12px; padding: 12px; background: #fff; }
.muted { color: #666; margin-top: -4px; }
</style>