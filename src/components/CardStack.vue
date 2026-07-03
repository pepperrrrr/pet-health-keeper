<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import type { HealthRecord } from '@/types'
import { RECORD_TYPE_META } from '@/config/reminderRules'
import { daysUntil, dueText, formatDate } from '@/utils/date'
import { useRecordStore } from '@/stores/records'
import { useSettingsStore } from '@/stores/settings'
import { useToast } from '@/composables/useToast'
import { gsap, ScrollTrigger, prefersReducedMotion } from '@/lib/motion'

/**
 * 折叠卡片堆叠(lusion 式):每张卡片 sticky 停驻,
 * 下一张滑入覆盖时,下层卡片随滚动进度缩小、下沉 —— 折叠收纳的手感。
 */
defineProps<{ records: HealthRecord[] }>()

const router = useRouter()
const recordStore = useRecordStore()
const settings = useSettingsStore()
const { toast } = useToast()

const rootEl = ref<HTMLElement | null>(null)
let ctx: gsap.Context | null = null

async function complete(id: string): Promise<void> {
  const updated = await recordStore.complete(id)
  if (updated) toast(`已完成 · 下次 ${formatDate(updated.nextDate)}`)
  requestAnimationFrame(() => ScrollTrigger.refresh())
}

onMounted(() => {
  if (!settings.dynamicBg || prefersReducedMotion() || !rootEl.value) return
  ctx = gsap.context(() => {
    const cards = gsap.utils.toArray<HTMLElement>('.stack-card')
    cards.forEach((card, i) => {
      const next = cards[i + 1]
      if (!next) return
      // 被覆盖的卡片只缩小、轻微压暗,绝不透明 —— 上层卡片必须完全遮住下层内容。
      // 必须用 fromTo 显式给出 brightness(1) 起点:GSAP 从 "none" 解析不出数值,
      // 会把起点当成 brightness(0)(纯黑)。
      gsap.fromTo(
        card,
        { scale: 1, filter: 'brightness(1)' },
        {
          scale: 0.94,
          filter: 'brightness(0.95)',
          transformOrigin: 'center top',
          ease: 'none',
          scrollTrigger: {
            trigger: next,
            start: 'top bottom-=120',
            end: 'top top+=160',
            scrub: true,
          },
        },
      )
    })
  }, rootEl.value)
})

onBeforeUnmount(() => ctx?.revert())
</script>

<template>
  <div ref="rootEl" class="stack">
    <article
      v-for="(r, i) in records"
      :key="r.id"
      class="stack-card"
      :style="{ top: `calc(12vh + ${i * 12}px)`, zIndex: i + 1 }"
      @click="router.push(`/records/${r.id}`)"
    >
      <header class="row">
        <span class="tag">{{ RECORD_TYPE_META[r.type].label }}</span>
        <span class="due" :class="{ warn: daysUntil(r.nextDate) < 0 }">
          {{ dueText(r.nextDate) }}
        </span>
      </header>
      <h3 class="name">{{ r.name }}</h3>
      <p class="dates">
        上次执行 {{ formatDate(r.lastDate) }} · 下次到期 {{ formatDate(r.nextDate) }} · 周期
        {{ r.cycleDays }} 天
      </p>
      <footer class="row foot">
        <span class="idx">{{ String(i + 1).padStart(2, '0') }} / {{ String(records.length).padStart(2, '0') }}</span>
        <button class="done" @click.stop="complete(r.id)">标记完成</button>
      </footer>
    </article>
  </div>
</template>

<style scoped>
.stack {
  width: min(760px, 100%);
  margin: 0 auto;
}

.stack-card {
  position: sticky;
  /* 统一高度 + 完全不透明底色:上层卡片能完整盖住下层,只露出 12px 堆叠峰线 */
  min-height: clamp(300px, 38vh, 380px);
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  background: var(--card);
  border: 1px solid var(--line);
  border-radius: clamp(20px, 2.6vw, 30px);
  padding: clamp(24px, 3.4vw, 40px);
  margin-bottom: 14vh;
  box-shadow: var(--shadow-lg);
  cursor: pointer;
  will-change: transform, filter;
  text-align: left;
}

.stack-card:last-child {
  margin-bottom: 4vh;
}

.row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.due {
  font-size: 14px;
  font-weight: 600;
  color: var(--ink-soft);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.due.warn {
  color: var(--terra);
}

.name {
  font-size: clamp(26px, 4vw, 40px);
  font-weight: 700;
  letter-spacing: -0.02em;
  margin: 18px 0 8px;
}

.dates {
  font-size: 14px;
  color: var(--ink-soft);
}

.foot {
  margin-top: clamp(22px, 3vh, 34px);
}

.idx {
  font-size: 12px;
  letter-spacing: 0.18em;
  color: var(--ink-faint);
  font-variant-numeric: tabular-nums;
}

.done {
  padding: 10px 22px;
  border-radius: var(--radius-pill);
  border: 1px solid var(--line);
  font-size: 14px;
  font-weight: 500;
  color: var(--caramel-deep);
  transition: all 0.3s var(--ease-out);
}

@media (hover: hover) {
  .done:hover {
    background: linear-gradient(135deg, var(--honey), var(--caramel));
    border-color: transparent;
    color: #fff;
  }
}
</style>
