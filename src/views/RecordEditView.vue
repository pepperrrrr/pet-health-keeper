<script setup lang="ts">
import { computed, reactive } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { usePetStore } from '@/stores/pets'
import { useRecordStore } from '@/stores/records'
import { useSettingsStore } from '@/stores/settings'
import { useToast } from '@/composables/useToast'
import { RECORD_TYPES, RECORD_TYPE_META } from '@/config/reminderRules'
import { computeNextDate, dueText, formatDate, today } from '@/utils/date'
import { uid } from '@/utils/misc'
import type { HealthRecord, RecordType } from '@/types'

const route = useRoute()
const router = useRouter()
const petStore = usePetStore()
const recordStore = useRecordStore()
const settings = useSettingsStore()
const { toast } = useToast()

const editingId = typeof route.params.id === 'string' ? route.params.id : ''
const existing = editingId ? recordStore.records.find((r) => r.id === editingId) : undefined
const isEdit = Boolean(existing)

const pet = computed(() => petStore.currentPet)

const form = reactive<HealthRecord>({
  id: existing?.id ?? uid(),
  petId: existing?.petId ?? pet.value?.id ?? '',
  type: existing?.type ?? 'vaccine',
  name: existing?.name ?? '',
  lastDate: existing?.lastDate ?? today(),
  cycleDays: existing?.cycleDays ?? 365,
  nextDate: existing?.nextDate ?? '',
  note: existing?.note ?? '',
  createdAt: existing?.createdAt ?? new Date().toISOString(),
})

/** 当前宠物物种 + 所选类型下的推荐规则(常用项目) */
const suggestions = computed(() =>
  settings.rules.filter(
    (r) => r.species === (pet.value?.species ?? 'cat') && r.type === form.type,
  ),
)

/** 选择类型时自动带出该类型的默认周期 */
function onTypeChange(): void {
  const first = suggestions.value[0]
  if (first) {
    form.cycleDays = first.defaultCycleDays
    if (!isEdit && (form.type === 'deworm_internal' || form.type === 'deworm_external')) {
      form.name = first.label
    }
  }
}

function applySuggestion(label: string, cycleDays: number): void {
  form.name = label
  form.cycleDays = cycleDays
}

const previewNext = computed(() =>
  form.lastDate && form.cycleDays >= 1 ? computeNextDate(form.lastDate, form.cycleDays) : '',
)

const canSave = computed(
  () => Boolean(form.petId) && form.name.trim().length > 0 && Boolean(form.lastDate) && form.cycleDays >= 1,
)

async function save(): Promise<void> {
  if (!canSave.value) return
  form.name = form.name.trim()
  form.cycleDays = Math.round(form.cycleDays)
  await recordStore.saveRecord({ ...form })
  toast(`已保存,下次 ${formatDate(previewNext.value)}`)
  router.back()
}

async function markDone(): Promise<void> {
  const updated = await recordStore.complete(form.id)
  if (updated) {
    toast(`已完成,下次 ${formatDate(updated.nextDate)}`)
    router.back()
  }
}

async function remove(): Promise<void> {
  if (!existing) return
  if (!window.confirm(`确定删除「${existing.name}」这条记录吗?`)) return
  await recordStore.removeRecord(existing.id)
  toast('已删除')
  router.replace('/records')
}
</script>

<template>
  <div class="page">
    <h1 class="page-title">{{ isEdit ? '记录详情' : '添加记录' }}</h1>
    <p class="page-sub">
      {{ pet ? `记在 ${pet.name} 名下` : '请先创建宠物档案' }}
    </p>

    <template v-if="pet || isEdit">
      <div class="glass-panel">
      <div class="field">
        <span class="field-label">类型</span>
        <div class="type-grid">
          <button
            v-for="t in RECORD_TYPES"
            :key="t"
            class="type-btn"
            :class="{ active: form.type === t }"
            @click="((form.type = t as RecordType), onTypeChange())"
          >
            {{ RECORD_TYPE_META[t].label }}
          </button>
        </div>
      </div>

      <div v-if="suggestions.length" class="field">
        <span class="field-label">常用项目(点选自动填入周期)</span>
        <div class="sugg-row">
          <button
            v-for="s in suggestions"
            :key="s.id"
            class="sugg"
            :class="{ active: form.name === s.label }"
            @click="applySuggestion(s.label, s.defaultCycleDays)"
          >
            {{ s.label }}
            <em>每 {{ s.defaultCycleDays }} 天</em>
          </button>
        </div>
      </div>

      <div class="field">
        <label class="field-label" for="rec-name">名称 *</label>
        <input id="rec-name" v-model="form.name" class="input" placeholder="比如:猫三联疫苗(FVRCP)" maxlength="40" />
      </div>

      <div class="grid-2">
        <div class="field">
          <label class="field-label" for="rec-last">上次执行日期 *</label>
          <input id="rec-last" v-model="form.lastDate" class="input" type="date" :max="today()" />
        </div>
        <div class="field">
          <label class="field-label" for="rec-cycle">周期(天)*</label>
          <input id="rec-cycle" v-model.number="form.cycleDays" class="input" type="number" min="1" step="1" />
        </div>
      </div>

      <div v-if="previewNext" class="next-preview">
        <span>下次到期日</span>
        <strong>{{ formatDate(previewNext) }}</strong>
        <span class="due">{{ dueText(previewNext) }}</span>
      </div>

      <div class="field">
        <label class="field-label" for="rec-note">备注</label>
        <textarea id="rec-note" v-model="form.note" class="textarea" placeholder="品牌、剂量、医嘱…" maxlength="500"></textarea>
      </div>

      <p class="disclaimer">内置周期仅供参考,请遵医嘱;可在「设置」中调整默认规则。</p>

      <div class="actions">
        <button v-if="isEdit" class="btn btn-primary btn-block" @click="markDone">✓ 标记完成(推算下一次)</button>
        <button
          class="btn btn-block"
          :class="isEdit ? 'btn-soft' : 'btn-primary'"
          :disabled="!canSave"
          :style="{ opacity: canSave ? 1 : 0.5 }"
          @click="save"
        >
          保存
        </button>
        <button class="btn btn-ghost btn-block" @click="router.back()">取消</button>
        <button v-if="isEdit" class="btn btn-danger btn-block" @click="remove">删除记录</button>
      </div>
      </div>
    </template>

    <template v-else>
      <button class="btn btn-primary btn-block" @click="router.push('/pets/new')">先去新增宠物</button>
    </template>
  </div>
</template>

<style scoped>
.type-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
}

.type-btn {
  padding: 10px 4px;
  border-radius: var(--radius-md);
  background: var(--beige);
  color: var(--ink-soft);
  font-size: 13px;
  font-weight: 500;
  transition: all 0.3s var(--ease-soft);
}

.type-btn.active {
  background: linear-gradient(135deg, var(--honey), var(--caramel));
  color: #fff;
  box-shadow: 0 4px 14px rgba(193, 121, 63, 0.3);
}

.sugg-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.sugg {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  padding: 8px 14px;
  border-radius: var(--radius-md);
  background: var(--milk);
  border: 1.5px solid var(--line);
  font-size: 13px;
  color: var(--ink);
  transition: all 0.3s var(--ease-soft);
}

.sugg em {
  font-style: normal;
  font-size: 11px;
  color: var(--ink-faint);
}

.sugg.active {
  border-color: var(--caramel);
  box-shadow: 0 0 0 3px rgba(193, 121, 63, 0.14);
}

.grid-2 {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px;
}

.next-preview {
  display: flex;
  align-items: baseline;
  gap: 10px;
  padding: 14px 18px;
  margin-bottom: 18px;
  border-radius: var(--radius-md);
  background: #fff;
  border: 1px solid var(--line);
  font-size: 13px;
  color: var(--ink-soft);
}

.next-preview strong {
  font-size: 17px;
  color: var(--caramel-deep);
}

.next-preview .due {
  color: var(--caramel);
  font-weight: 600;
}

.disclaimer {
  font-size: 12px;
  color: var(--ink-faint);
  margin-bottom: 8px;
}

.actions {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-top: 18px;
}
</style>
