<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import HeroScene from '@/components/HeroScene.vue'
import CardStack from '@/components/CardStack.vue'
import PetSwitcher from '@/components/PetSwitcher.vue'
import { usePetStore } from '@/stores/pets'
import { useRecordStore } from '@/stores/records'
import { useSettingsStore } from '@/stores/settings'
import { useToast } from '@/composables/useToast'
import { SPECIES_META } from '@/config/reminderRules'
import { daysUntil, formatDate, petAge } from '@/utils/date'
import { gsap, ScrollTrigger, prefersReducedMotion } from '@/lib/motion'

const router = useRouter()
const petStore = usePetStore()
const recordStore = useRecordStore()
const settings = useSettingsStore()
const { toast } = useToast()

const pet = computed(() => petStore.currentPet)
const sorted = computed(() => (pet.value ? recordStore.byPet(pet.value.id) : []))
const nextUp = computed(() => sorted.value[0] ?? null)
const nextDays = computed(() => (nextUp.value ? daysUntil(nextUp.value.nextDate) : 0))
const overdue = computed(() => nextDays.value < 0)

const prefersReduced = prefersReducedMotion()
const mediaAnimated = computed(() => settings.dynamicBg && !prefersReduced)
const baseUrl = import.meta.env.BASE_URL

async function completeNext(): Promise<void> {
  if (!nextUp.value) return
  const updated = await recordStore.complete(nextUp.value.id)
  if (updated) toast(`已完成 · 下次 ${formatDate(updated.nextDate)}`)
  requestAnimationFrame(() => ScrollTrigger.refresh())
}

/** 一键按物种规则表生成疫苗/驱虫计划 */
async function generatePlan(): Promise<void> {
  if (!pet.value) return
  const rules = settings.rules.filter((r) => r.species === pet.value!.species)
  const n = await recordStore.generateStandardPlan(pet.value.id, rules)
  toast(n > 0 ? `已生成 ${n} 项标准计划,点开卡片可修正上次执行日期` : '标准计划已存在')
  requestAnimationFrame(() => ScrollTrigger.refresh())
}

/* ———— 滚动编排(lusion 式):每幕钉住,动画随滚动进度播放 ———— */
const rootEl = ref<HTMLElement | null>(null)
let ctx: gsap.Context | null = null

function initStory(): void {
  if (!rootEl.value || ctx) return
  ctx = gsap.context(() => {
    // 开场:标题级联入场(非滚动)
    gsap.from('.hero-inner > *', {
      y: 70,
      opacity: 0,
      stagger: 0.09,
      duration: 1.1,
      ease: 'power3.out',
      delay: 0.15,
    })

    // 第一幕钉住:滚动时标题上移淡出,让位给液态体
    gsap
      .timeline({
        scrollTrigger: {
          trigger: '.hero',
          start: 'top top',
          end: '+=70%',
          pin: true,
          scrub: 0.5,
        },
      })
      .to('.hero-inner', { yPercent: -22, opacity: 0, ease: 'none' }, 0)
      .to('.scroll-hint', { opacity: 0, ease: 'none' }, 0)

    // 第二幕钉住:影像从小方框放大到全幅,字幕随后浮现
    if (document.querySelector('.media-sec')) {
      gsap
        .timeline({
          scrollTrigger: {
            trigger: '.media-sec',
            start: 'top top',
            end: '+=110%',
            pin: true,
            scrub: 0.5,
          },
        })
        .fromTo('.media-frame', { scale: 0.62, y: 60 }, { scale: 1, y: 0, ease: 'none' }, 0)
        .fromTo('.media-caption', { y: 80, opacity: 0 }, { y: 0, opacity: 1, ease: 'none' }, 0.35)
        .fromTo('.media-side', { opacity: 0 }, { opacity: 1, ease: 'none' }, 0.55)
    }

    // 第三幕钉住:巨型数字随滚动缩放浮现
    if (document.querySelector('.count-sec')) {
      gsap
        .timeline({
          scrollTrigger: {
            trigger: '.count-sec',
            start: 'top top',
            end: '+=80%',
            pin: true,
            scrub: 0.5,
          },
        })
        .fromTo('.mega-num', { scale: 0.55, opacity: 0.1 }, { scale: 1, opacity: 1, ease: 'none' }, 0)
        .fromTo('.count-meta > *', { y: 46, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.12, ease: 'none' }, 0.3)
    }

    // 第四幕标题浮现(卡片折叠由 CardStack 自己驱动)
    if (document.querySelector('.list-sec')) {
      gsap.from('.sec-title', {
        y: 60,
        opacity: 0,
        duration: 0.9,
        ease: 'power3.out',
        scrollTrigger: { trigger: '.list-sec', start: 'top 70%' },
      })
    }
  }, rootEl.value)
}

onMounted(async () => {
  if (!settings.dynamicBg || prefersReduced) return
  await nextTick()
  initStory()
})

// 关闭动态效果时拆除滚动编排,回归普通文档流
watch(
  () => settings.dynamicBg,
  (on) => {
    if (!on) {
      ctx?.revert()
      ctx = null
    } else if (!prefersReduced) {
      nextTick(() => initStory())
    }
  },
)

onBeforeUnmount(() => {
  ctx?.revert()
  ctx = null
})
</script>

<template>
  <div ref="rootEl" class="home">
    <HeroScene />

    <!-- 第一幕:品牌陈述 -->
    <section class="sec hero">
      <div class="hero-inner">
        <p class="eyebrow">PET HEALTH KEEPER</p>
        <h1 class="mega">健康管理,<br />精确到天。</h1>
        <p class="lede">疫苗 · 体内外驱虫 · 用药 —— 自动排期,准时提醒,过期即警示。</p>
      </div>
      <div class="scroll-hint" aria-hidden="true">
        <span>SCROLL</span>
        <i></i>
      </div>
    </section>

    <!-- 第二幕:档案影像 -->
    <section v-if="pet" class="sec media-sec">
      <div class="media-frame">
        <video
          v-if="settings.bgKind === 'video'"
          :key="settings.bgUrl"
          :src="settings.bgUrl"
          :autoplay="mediaAnimated"
          :poster="settings.bgCustom ? undefined : `${baseUrl}assets/hero-cat-poster.jpg`"
          muted
          loop
          playsinline
          preload="metadata"
        ></video>
        <img v-else :src="settings.bgUrl" :alt="pet.name" />
        <div class="media-caption">
          <p class="cap-label">档案 / PROFILE</p>
          <h2 @click="router.push(`/pets/${pet.id}/edit`)">{{ pet.name }}</h2>
          <p class="cap-meta">
            {{ SPECIES_META[pet.species] }}{{ pet.breed ? ` · ${pet.breed}` : '' }}
            <template v-if="petAge(pet.birthday)"> · {{ petAge(pet.birthday) }}</template>
            <template v-if="pet.weight"> · {{ pet.weight }} kg</template>
          </p>
        </div>
      </div>
      <PetSwitcher class="media-side" />
    </section>

    <section v-else class="sec plain-sec">
      <h2 class="mega-2">从建立档案开始。</h2>
      <p class="lede">档案建立后,所有提醒将自动围绕它展开。</p>
      <button class="btn btn-primary btn-lg" @click="router.push('/pets/new')">新增宠物</button>
    </section>

    <!-- 第三幕:倒计时 -->
    <section v-if="nextUp" class="sec count-sec">
      <p class="eyebrow">下一项任务 · {{ nextUp.name }}</p>
      <div class="mega-num" :class="{ warn: overdue }">
        <template v-if="nextDays === 0">今天</template>
        <template v-else>{{ Math.abs(nextDays) }}</template>
      </div>
      <div class="count-meta">
        <p class="lede">
          <template v-if="nextDays === 0">今日到期 · {{ formatDate(nextUp.nextDate) }}</template>
          <template v-else-if="overdue">已过期 {{ -nextDays }} 天 · {{ formatDate(nextUp.nextDate) }}</template>
          <template v-else>天后到期 · {{ formatDate(nextUp.nextDate) }}</template>
        </p>
        <button class="btn btn-primary" @click="completeNext">标记完成</button>
      </div>
    </section>

    <section v-else-if="pet" class="sec plain-sec">
      <h2 class="mega-2">暂无安排。</h2>
      <p class="lede">可按标准周期一键生成疫苗与驱虫计划,再逐项微调。</p>
      <button class="btn btn-primary btn-lg" @click="generatePlan">一键生成标准计划</button>
      <button class="btn btn-ghost" @click="router.push('/records/new')">手动添加记录</button>
    </section>

    <!-- 第四幕:折叠卡片清单 -->
    <section v-if="sorted.length" class="sec list-sec">
      <h2 class="sec-title">全部安排</h2>
      <CardStack :records="sorted" />
      <div class="list-foot">
        <button class="btn btn-soft" @click="router.push('/records/new')">添加记录</button>
      </div>
    </section>
  </div>
</template>

<style scoped>
.home {
  position: relative;
}

.sec {
  position: relative;
  z-index: 1;
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  text-align: center;
  padding: 10vh 24px;
}

/* —— 排版 —— */
.eyebrow {
  font-size: 13px;
  font-weight: 600;
  letter-spacing: 0.3em;
  color: var(--ink-soft);
  text-transform: uppercase;
  margin-bottom: 24px;
}

.mega {
  font-size: clamp(52px, 10.5vw, 124px);
  font-weight: 700;
  line-height: 1.04;
  letter-spacing: -0.03em;
  color: var(--ink);
}

.mega-2 {
  font-size: clamp(38px, 7vw, 78px);
  font-weight: 700;
  line-height: 1.08;
  letter-spacing: -0.02em;
}

.lede {
  font-size: clamp(16px, 2vw, 20px);
  color: var(--ink-soft);
  margin-top: 26px;
  line-height: 1.8;
}

.btn-lg {
  font-size: 17px;
  padding: 16px 38px;
  margin-top: 38px;
}

.scroll-hint {
  position: absolute;
  bottom: 40px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  color: var(--ink-faint);
  font-size: 11px;
  letter-spacing: 0.34em;
}

.scroll-hint i {
  width: 1px;
  height: 44px;
  background: linear-gradient(180deg, var(--ink-faint), transparent);
  animation: sink 2.2s var(--ease-soft) infinite;
  transform-origin: top;
}

@keyframes sink {
  0% { transform: scaleY(0); opacity: 0; }
  40% { transform: scaleY(1); opacity: 1; }
  100% { transform: scaleY(1) translateY(10px); opacity: 0; }
}

/* —— 第二幕:影像 —— */
.media-sec {
  padding-left: 0;
  padding-right: 0;
}

.media-frame {
  position: relative;
  width: min(1120px, 94vw);
  aspect-ratio: 16 / 9;
  border-radius: clamp(18px, 2.6vw, 32px);
  overflow: hidden;
  box-shadow: var(--shadow-lg);
  background: var(--card);
  will-change: transform;
}

.media-frame video,
.media-frame img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.media-caption {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  padding: clamp(22px, 4vw, 48px);
  text-align: left;
  background: linear-gradient(180deg, transparent, rgba(30, 20, 10, 0.5));
  color: #fff;
}

.cap-label {
  font-size: 11px;
  letter-spacing: 0.3em;
  color: rgba(255, 255, 255, 0.65);
  margin-bottom: 6px;
}

.media-caption h2 {
  font-size: clamp(34px, 5.5vw, 68px);
  font-weight: 700;
  letter-spacing: -0.02em;
  cursor: pointer;
  display: inline-block;
  line-height: 1.1;
}

.cap-meta {
  font-size: clamp(13px, 1.5vw, 15px);
  color: rgba(255, 255, 255, 0.78);
  margin-top: 6px;
}

.media-side {
  margin-top: 28px;
}

/* —— 第三幕:倒计时 —— */
.mega-num {
  font-size: clamp(130px, 27vw, 320px);
  font-weight: 700;
  line-height: 1;
  letter-spacing: -0.045em;
  color: var(--ink);
  font-variant-numeric: tabular-nums;
  will-change: transform;
}

.mega-num.warn {
  color: var(--terra);
}

.count-meta .lede {
  margin-top: 8px;
}

.count-meta .btn {
  margin-top: 30px;
}

/* —— 第四幕:清单 —— */
.list-sec {
  justify-content: flex-start;
  padding-top: 14vh;
  padding-bottom: calc(120px + env(safe-area-inset-bottom));
}

.sec-title {
  font-size: clamp(30px, 4.5vw, 48px);
  font-weight: 700;
  letter-spacing: -0.02em;
  margin-bottom: clamp(36px, 6vh, 64px);
}

.list-foot {
  margin-top: 6vh;
}
</style>
