<script setup lang="ts">
import { usePetStore } from '@/stores/pets'
import PetAvatar from '@/components/PetAvatar.vue'

/** 多宠切换:横向头像条,点击切换当前宠物 */
const petStore = usePetStore()
defineProps<{ light?: boolean }>()
</script>

<template>
  <div v-if="petStore.pets.length > 1" class="switcher" :class="{ light }">
    <button
      v-for="pet in petStore.pets"
      :key="pet.id"
      class="chip"
      :class="{ active: pet.id === petStore.currentPetId }"
      @click="petStore.setCurrent(pet.id)"
    >
      <PetAvatar :pet="pet" :size="26" />
      <span>{{ pet.name }}</span>
    </button>
  </div>
</template>

<style scoped>
.switcher {
  display: flex;
  gap: 8px;
  overflow-x: auto;
  padding-bottom: 4px;
  scrollbar-width: none;
}

.switcher::-webkit-scrollbar {
  display: none;
}

.chip {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 5px 14px 5px 6px;
  border-radius: var(--radius-pill);
  background: none;
  border: 1px solid var(--line);
  color: var(--ink-soft);
  font-size: 13px;
  font-weight: 500;
  white-space: nowrap;
  transition: all 0.3s var(--ease-soft);
}

@media (hover: hover) {
  .chip:hover {
    border-color: var(--caramel);
  }
}

.chip.active {
  background: linear-gradient(135deg, var(--honey), var(--caramel));
  border-color: transparent;
  color: #fff;
}

.light .chip.active {
  background: linear-gradient(135deg, var(--honey), var(--caramel));
  color: #fff;
}
</style>
