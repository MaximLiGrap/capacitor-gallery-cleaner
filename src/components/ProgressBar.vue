<script setup lang="ts">
defineProps<{ value: number }>()
</script>

<template>
  <div class="progress">
    <div class="bar" :style="{ width: value + '%' }"></div>
  </div>
</template>

<style scoped>
.progress { background: #eee; height: 8px; border-radius: 4px; overflow: hidden; }
.bar { background: #2d6cdf; height: 100%; transition: width .2s; }
</style>