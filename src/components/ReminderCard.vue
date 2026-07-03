<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import type { HealthRecord } from '@/types'
import { RECORD_TYPE_META } from '@/config/reminderRules'
import { daysUntil, dueText, formatDate } from '@/utils/date'
import { useRecordStore } from '@/stores/records'
import { useToast } from '@/composables/useToast'

const props = defineProps<{ record: HealthRecord }>()

const router = useRouter()
const recordStore = useRecordStore()
const { toast } = useToast()

const meta = computed(() => RECORD_TYPE_META[props.record.type])
const days = computed(() => daysUntil(props.record.nextDate))
const overdue = computed(() => days.value < 0)
const dueSoon = computed(() => days.value >= 0 && days.value <= 7)

/** 完成时的治愈小反馈:柔光扩散 + 暖色对勾,动画结束后才真正写数据 */
const celebrating = ref(false)

async function markDone(e: Event): Promise<void> {
  e.stopPropagation()
  if (celebrating.value) return
  celebrating.value = true
  window.setTimeout(async () => {
    const updated = await recordStore.complete(props.record.id)
    celebrating.value = false
    if (updated) toast(`已完成「${updated.name}」,下次 ${formatDate(updated.nextDate)}`)
  }, 950)
}
</script>

<template>
  <article
    class="card hoverable reminder"
    :class="{ overdue }"
    @click="router.push(`/records/${record.id}`)"
  >
    <div class="row">
      <span class="tag">{{ meta.label }}</span>
      <span class="due" :class="{ 'due-overdue': overdue, 'due-soon': dueSoon }">
        {{ dueText(record.nextDate) }}
      </span>
    </div>
    <h3 class="name">{{ record.name }}</h3>
    <div class="row bottom">
      <p class="dates">
        上次 {{ formatDate(record.lastDate) }} · 下次 {{ formatDate(record.nextDate) }}
      </p>
      <button class="done-btn" :title="'标记完成'" @click="markDone">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
          <path d="M5 12.5 10 17.5 19 7" />
        </svg>
        完成
      </button>
    </div>

    <!-- 柔光扩散 + 对勾动画 -->
    <transition name="glow">
      <div v-if="celebrating" class="celebrate" @click.stop>
        <span class="ripple"></span>
        <svg class="check" viewBox="0 0 48 48">
          <circle cx="24" cy="24" r="21" fill="none" stroke="rgba(255,248,236,.9)" stroke-width="2.5" />
          <path
            d="M14 25 21 32 34 17"
            fill="none"
            stroke="#fff8ec"
            stroke-width="3.5"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
      </div>
    </transition>
  </article>
</template>

<style scoped>
.reminder {
  position: relative;
  overflow: hidden;
  padding: 22px 24px;
  cursor: pointer;
}

.reminder.overdue {
  border: 1px solid rgba(224, 52, 43, 0.28);
}

.row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.name {
  font-size: 17px;
  margin: 8px 0 6px;
}

.dates {
  font-size: 12.5px;
  color: var(--ink-faint);
}

.due {
  font-size: 13px;
  font-weight: 600;
  color: var(--ink-soft);
  white-space: nowrap;
}

.due-soon {
  color: var(--ink);
}

.due-overdue {
  color: var(--terra);
}

.done-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 13px;
  font-weight: 500;
  color: var(--ink);
  background: none;
  border: 1px solid var(--line);
  border-radius: var(--radius-pill);
  padding: 6px 14px;
  flex-shrink: 0;
  transition: all 0.3s var(--ease-soft);
}

.done-btn svg {
  width: 14px;
  height: 14px;
}

@media (hover: hover) {
  .done-btn:hover {
    background: linear-gradient(135deg, var(--honey), var(--caramel));
    border-color: transparent;
    color: #fff;
  }
}

/* —— 完成反馈:暖色柔光从按钮处扩散,对勾轻轻画出 —— */
.celebrate {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: inherit;
  overflow: hidden;
}

.ripple {
  position: absolute;
  right: 24px;
  bottom: 18px;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(224, 167, 85, 0.98), rgba(193, 121, 63, 0.96) 60%);
  animation: ripple 0.55s var(--ease-soft) forwards;
}

@keyframes ripple {
  to {
    transform: scale(90);
  }
}

.check {
  width: 46px;
  height: 46px;
  position: relative;
  filter: drop-shadow(0 2px 10px rgba(0, 0, 0, 0.3));
}

.check circle {
  stroke-dasharray: 132;
  stroke-dashoffset: 132;
  animation: draw 0.5s 0.25s var(--ease-soft) forwards;
}

.check path {
  stroke-dasharray: 40;
  stroke-dashoffset: 40;
  animation: draw 0.35s 0.5s var(--ease-soft) forwards;
}

@keyframes draw {
  to {
    stroke-dashoffset: 0;
  }
}

.glow-leave-active {
  transition: opacity 0.4s var(--ease-soft);
}

.glow-leave-to {
  opacity: 0;
}
</style>
