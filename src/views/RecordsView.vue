<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import CardStack from '@/components/CardStack.vue'
import EmptyState from '@/components/EmptyState.vue'
import PetSwitcher from '@/components/PetSwitcher.vue'
import { usePetStore } from '@/stores/pets'
import { useRecordStore } from '@/stores/records'
import { useSettingsStore } from '@/stores/settings'
import { useToast } from '@/composables/useToast'
import { ScrollTrigger } from '@/lib/motion'

const router = useRouter()
const petStore = usePetStore()
const recordStore = useRecordStore()
const settings = useSettingsStore()
const { toast } = useToast()

const pet = computed(() => petStore.currentPet)
const records = computed(() => (pet.value ? recordStore.byPet(pet.value.id) : []))

/** 一键按物种规则表生成疫苗/驱虫计划,免逐条手填 */
async function generatePlan(): Promise<void> {
  if (!pet.value) return
  const rules = settings.rules.filter((r) => r.species === pet.value!.species)
  const n = await recordStore.generateStandardPlan(pet.value.id, rules)
  toast(n > 0 ? `已生成 ${n} 项标准计划,点开卡片可修正上次执行日期` : '标准计划已存在')
  requestAnimationFrame(() => ScrollTrigger.refresh())
}
</script>

<template>
  <div class="page wide">
    <h1 class="page-title">健康记录</h1>
    <p class="page-sub">{{ pet ? `${pet.name} · 疫苗、驱虫与用药的完整计划` : '疫苗、驱虫与用药' }}</p>

    <PetSwitcher class="switcher" />

    <EmptyState
      v-if="!pet"
      title="尚未建立档案"
      desc="健康记录与提醒基于宠物档案生成。"
      action-text="新增宠物"
      @action="router.push('/pets/new')"
    />

    <template v-else-if="!records.length">
      <EmptyState
        title="暂无记录"
        desc="可按标准周期一键生成疫苗与驱虫计划,再逐项微调。"
        action-text="一键生成标准计划"
        @action="generatePlan"
      />
      <div class="foot">
        <button class="btn btn-ghost" @click="router.push('/records/new')">手动添加记录</button>
      </div>
    </template>

    <template v-else>
      <CardStack :records="records" />
      <div class="foot">
        <button class="btn btn-primary" @click="router.push('/records/new')">添加记录</button>
      </div>
    </template>
  </div>
</template>

<style scoped>
.wide {
  max-width: 800px;
}

.switcher {
  margin-bottom: clamp(24px, 4vh, 44px);
}

.foot {
  display: flex;
  justify-content: center;
  margin-top: 6vh;
}
</style>
