<script setup lang="ts">
import { useRouter } from 'vue-router'
import PetAvatar from '@/components/PetAvatar.vue'
import EmptyState from '@/components/EmptyState.vue'
import { usePetStore } from '@/stores/pets'
import { SPECIES_META } from '@/config/reminderRules'
import { petAge } from '@/utils/date'

const router = useRouter()
const petStore = usePetStore()
</script>

<template>
  <div class="page">
    <h1 class="page-title">宠物档案</h1>
    <p class="page-sub">档案与基础数据</p>

    <EmptyState
      v-if="!petStore.pets.length"
      title="尚未建立档案"
      desc="建立档案后,所有提醒将自动关联。"
      action-text="新增宠物"
      @action="router.push('/pets/new')"
    />

    <template v-else>
      <div class="list">
        <article
          v-for="pet in petStore.pets"
          :key="pet.id"
          class="card hoverable pet-item"
          @click="router.push(`/pets/${pet.id}/edit`)"
        >
          <PetAvatar :pet="pet" :size="56" />
          <div class="info">
            <div class="name">
              {{ pet.name }}
              <span v-if="pet.id === petStore.currentPetId" class="pill current">当前</span>
            </div>
            <p class="meta">
              {{ SPECIES_META[pet.species] }}{{ pet.breed ? ` · ${pet.breed}` : '' }}
              <template v-if="petAge(pet.birthday)"> · {{ petAge(pet.birthday) }}</template>
            </p>
          </div>
          <button
            v-if="pet.id !== petStore.currentPetId"
            class="btn btn-soft use-btn"
            @click.stop="petStore.setCurrent(pet.id)"
          >
            切换
          </button>
        </article>
      </div>

      <button class="btn btn-primary btn-block add" @click="router.push('/pets/new')">
        ＋ 新增宠物
      </button>
    </template>
  </div>
</template>

<style scoped>
.list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.pet-item {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 14px 16px;
  cursor: pointer;
}

.info {
  flex: 1;
  min-width: 0;
}

.name {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 600;
  font-size: 16px;
}

.pill.current {
  background: linear-gradient(135deg, var(--honey), var(--caramel));
  border-color: transparent;
  color: #fff;
}

.meta {
  font-size: 13px;
  color: var(--ink-soft);
  margin-top: 2px;
}

.use-btn {
  padding: 7px 16px;
  font-size: 13px;
  flex-shrink: 0;
}

.add {
  margin-top: 20px;
}
</style>
