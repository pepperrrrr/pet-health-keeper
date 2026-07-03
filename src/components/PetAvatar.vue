<script setup lang="ts">
import { computed } from 'vue'
import type { Pet } from '@/types'

const props = withDefaults(defineProps<{ pet: Pet | null; size?: number }>(), { size: 56 })

const style = computed(() => ({ width: `${props.size}px`, height: `${props.size}px` }))
const initial = computed(() => props.pet?.name?.slice(0, 1) ?? '?')
</script>

<template>
  <div class="avatar" :style="style">
    <img v-if="pet?.avatar" :src="pet.avatar" :alt="pet.name" />
    <span v-else class="fallback" :style="{ fontSize: `${size * 0.4}px` }">{{ initial }}</span>
  </div>
</template>

<style scoped>
.avatar {
  border-radius: 40%;
  overflow: hidden;
  background: linear-gradient(135deg, var(--beige), #e8d5b8);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  box-shadow: inset 0 0 0 2px rgba(255, 252, 245, 0.7), var(--shadow-sm);
}

.avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.fallback {
  color: var(--caramel-deep);
  font-weight: 600;
}
</style>
