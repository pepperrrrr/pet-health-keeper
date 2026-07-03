<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import AmbientBackground from '@/components/AmbientBackground.vue'
import BottomNav from '@/components/BottomNav.vue'
import { usePetStore } from '@/stores/pets'
import { useRecordStore } from '@/stores/records'
import { useSettingsStore } from '@/stores/settings'
import { useToast } from '@/composables/useToast'
import { getSetting, putSetting } from '@/db'
import { daysUntil, dueText, formatDate, today } from '@/utils/date'
import {
  ScrollTrigger,
  prefersReducedMotion,
  scrollToTop,
  startSmoothScroll,
  stopSmoothScroll,
} from '@/lib/motion'

const ready = ref(false)
const { toasts } = useToast()
const router = useRouter()
const settings = useSettingsStore()

function syncSmoothScroll(): void {
  if (settings.dynamicBg && !prefersReducedMotion()) startSmoothScroll()
  else stopSmoothScroll()
}

/** 打开应用时,对 3 天内到期或已过期的事项发系统通知(每天最多提醒一次) */
async function notifyDueItems(): Promise<void> {
  if (!settings.notifyEnabled) return
  if (!('Notification' in window) || Notification.permission !== 'granted') return
  const last = await getSetting<string>('lastNotifiedOn')
  if (last === today()) return

  const petStore = usePetStore()
  const recordStore = useRecordStore()
  const petName = (id: string): string => petStore.pets.find((p) => p.id === id)?.name ?? '宠物'
  const due = recordStore.records
    .filter((r) => daysUntil(r.nextDate) <= 3)
    .sort((a, b) => daysUntil(a.nextDate) - daysUntil(b.nextDate))
    .slice(0, 3)
  if (!due.length) return

  for (const r of due) {
    new Notification(`${petName(r.petId)} · ${r.name}`, {
      body: `${dueText(r.nextDate)} · ${formatDate(r.nextDate)}`,
      icon: `${import.meta.env.BASE_URL}assets/pwa-192.png`,
      tag: r.id,
    })
  }
  await putSetting('lastNotifiedOn', today())
}

onMounted(async () => {
  await Promise.all([usePetStore().load(), useRecordStore().load(), settings.load()])
  ready.value = true
  syncSmoothScroll()
  void notifyDueItems()
})

watch(() => settings.dynamicBg, syncSmoothScroll)

// 路由切换:回到顶部并在新页面布局稳定后重算 ScrollTrigger
router.afterEach(() => {
  scrollToTop(true)
  window.setTimeout(() => ScrollTrigger.refresh(), 420)
})
</script>

<template>
  <template v-if="ready">
    <AmbientBackground />
    <router-view v-slot="{ Component }">
      <transition name="page" mode="out-in">
        <component :is="Component" />
      </transition>
    </router-view>
    <BottomNav />
  </template>

  <div class="toast-wrap">
    <transition-group name="toast">
      <div v-for="t in toasts" :key="t.id" class="toast">{{ t.text }}</div>
    </transition-group>
  </div>
</template>
