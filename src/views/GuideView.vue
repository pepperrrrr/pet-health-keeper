<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { usePetStore } from '@/stores/pets'
import {
  BREED_GUIDE,
  FEEDING_BASICS,
  GUIDE_DISCLAIMER,
  NO_BRAND_RATING_NOTE,
  matchBreed,
} from '@/config/breedGuide'

const petStore = usePetStore()

/** 默认选中当前宠物品种匹配到的条目 */
const matched = computed(() =>
  petStore.currentPet ? matchBreed(petStore.currentPet.breed) : null,
)
const selectedId = ref(matched.value?.id ?? BREED_GUIDE[0].id)

watch(matched, (m) => {
  if (m) selectedId.value = m.id
})

const breed = computed(() => BREED_GUIDE.find((b) => b.id === selectedId.value) ?? BREED_GUIDE[0])
</script>

<template>
  <div class="page">
    <h1 class="page-title">品种指南</h1>
    <p class="page-sub">基于公开兽医资料的共识性整理 · 仅供参考,请遵医嘱</p>

    <div class="field">
      <label class="field-label" for="breed-select">
        品种
        <span v-if="matched && matched.id === selectedId" class="auto-tag">已按档案自动匹配</span>
      </label>
      <select id="breed-select" v-model="selectedId" class="select">
        <option v-for="b in BREED_GUIDE" :key="b.id" :value="b.id">{{ b.name }}</option>
      </select>
    </div>

    <!-- 速览 -->
    <section class="card section">
      <h2>{{ breed.name }} · 速览</h2>
      <div class="traits">
        <span v-for="t in breed.traits" :key="t" class="pill">{{ t }}</span>
      </div>
    </section>

    <!-- 健康关注点 -->
    <section class="card section">
      <h2>健康关注点</h2>
      <p class="hint">定性整理,不含患病率数字(各研究差异大);筛查频率遵医嘱。</p>
      <div v-for="risk in breed.healthRisks" :key="risk.name" class="risk">
        <p class="risk-name">{{ risk.name }}</p>
        <p class="risk-note">{{ risk.note }}</p>
        <p v-if="risk.screening" class="risk-screen">筛查建议:{{ risk.screening }}</p>
      </div>
    </section>

    <!-- 日常照护 -->
    <section class="card section">
      <h2>日常照护</h2>
      <ul class="list">
        <li v-for="c in breed.care" :key="c">{{ c }}</li>
      </ul>
    </section>

    <!-- 喂养要点 -->
    <section class="card section">
      <h2>喂养要点</h2>
      <p class="sub-title">本品种</p>
      <ul class="list">
        <li v-for="f in breed.feeding" :key="f">{{ f }}</li>
      </ul>
      <p class="sub-title">通用选粮方法论</p>
      <ul class="list">
        <li v-for="f in FEEDING_BASICS" :key="f">{{ f }}</li>
      </ul>
      <div class="honest">
        <p class="honest-title">为什么这里没有品牌评分?</p>
        <p class="honest-note">{{ NO_BRAND_RATING_NOTE }}</p>
      </div>
    </section>

    <p class="disclaimer">{{ GUIDE_DISCLAIMER }}</p>
  </div>
</template>

<style scoped>
.auto-tag {
  margin-left: 8px;
  font-size: 11px;
  color: var(--caramel);
}

.section {
  padding: 20px 22px;
  margin-bottom: 16px;
}

.section h2 {
  font-size: 17px;
  margin-bottom: 6px;
}

.hint {
  font-size: 12.5px;
  color: var(--ink-soft);
  margin-bottom: 12px;
}

.traits {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 10px;
}

.risk {
  padding: 13px 0;
  border-top: 1px solid var(--line);
}

.risk-name {
  font-size: 15px;
  font-weight: 600;
}

.risk-note {
  font-size: 13.5px;
  color: var(--ink-soft);
  margin-top: 4px;
  line-height: 1.7;
}

.risk-screen {
  font-size: 13px;
  color: var(--caramel-deep);
  margin-top: 6px;
}

.list {
  margin: 8px 0 0;
  padding-left: 18px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  font-size: 13.5px;
  color: var(--ink-soft);
  line-height: 1.7;
}

.sub-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--ink);
  margin-top: 16px;
}

.honest {
  margin-top: 18px;
  padding: 14px 16px;
  border-radius: var(--radius-md);
  background: rgba(193, 121, 63, 0.07);
  border: 1px solid rgba(193, 121, 63, 0.18);
}

.honest-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--caramel-deep);
}

.honest-note {
  font-size: 12.5px;
  color: var(--ink-soft);
  margin-top: 4px;
  line-height: 1.7;
}

.disclaimer {
  font-size: 12px;
  color: var(--ink-faint);
  line-height: 1.8;
  text-align: center;
  margin-top: 10px;
  padding: 0 12px;
}
</style>
