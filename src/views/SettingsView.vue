<script setup lang="ts">
import { computed, ref } from 'vue'
import dayjs from 'dayjs'
import { useSettingsStore } from '@/stores/settings'
import { usePetStore } from '@/stores/pets'
import { useRecordStore } from '@/stores/records'
import { useToast } from '@/composables/useToast'
import { SPECIES_META } from '@/config/reminderRules'
import { downloadJSON } from '@/utils/misc'
import { buildICS, downloadICS } from '@/utils/ics'
import type { ExportPayload, Species } from '@/types'

const settings = useSettingsStore()
const petStore = usePetStore()
const recordStore = useRecordStore()
const { toast } = useToast()

/* —— 背景媒体 —— */
const bgInput = ref<HTMLInputElement | null>(null)

async function onBgFile(e: Event): Promise<void> {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  try {
    await settings.setCustomBackground(file)
    toast(file.type.startsWith('video/') ? '主角视频已更换' : '主角图片已更换')
  } catch (err) {
    toast(err instanceof Error ? err.message : '更换失败,请换个文件试试')
  }
}

async function resetBg(): Promise<void> {
  await settings.resetBackground()
  toast('已恢复默认影像')
}

/* —— 提醒方式 —— */
async function toggleNotify(): Promise<void> {
  if (settings.notifyEnabled) {
    await settings.setNotifyEnabled(false)
    return
  }
  if (!('Notification' in window)) {
    toast('当前浏览器不支持通知')
    return
  }
  const perm = await Notification.requestPermission()
  if (perm === 'granted') {
    await settings.setNotifyEnabled(true)
    toast('已开启:打开应用时提醒到期事项')
  } else {
    toast('浏览器未授权通知')
  }
}

function exportCalendar(): void {
  if (!recordStore.records.length) {
    toast('暂无可导出的计划')
    return
  }
  downloadICS(buildICS(recordStore.records, petStore.pets), '宠物健康提醒.ics')
  toast('已导出,导入系统日历即可获得准时提醒')
}

/* —— 周期规则 —— */
const speciesTab = ref<Species>('cat')
const speciesList: Species[] = ['cat', 'dog']

const rulesOfSpecies = computed(() => settings.rules.filter((r) => r.species === speciesTab.value))

function onCycleInput(id: string, e: Event): void {
  const v = Number((e.target as HTMLInputElement).value)
  if (Number.isFinite(v) && v >= 1) void settings.updateRuleCycle(id, v)
}

async function resetRules(): Promise<void> {
  await settings.resetRules()
  toast('已恢复默认周期')
}

/* —— 数据备份 —— */
async function exportData(): Promise<void> {
  const payload = await settings.exportAll()
  downloadJSON(payload, `宠物健康数据-${dayjs().format('YYYYMMDD')}.json`)
  toast('已导出 JSON 文件')
}

const importInput = ref<HTMLInputElement | null>(null)

async function onImportFile(e: Event): Promise<void> {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  if (!window.confirm('导入会覆盖当前全部本地数据,确定继续吗?')) return
  try {
    const payload = JSON.parse(await file.text()) as ExportPayload
    await settings.importAll(payload)
    await Promise.all([petStore.load(), recordStore.load(), settings.load()])
    toast('导入成功')
  } catch (err) {
    toast(err instanceof Error && err.message === '文件格式不正确' ? '文件格式不正确' : '导入失败,请检查文件')
  }
}
</script>

<template>
  <div class="page">
    <h1 class="page-title">设置</h1>
    <p class="page-sub">展示、规则与数据</p>

    <!-- 主角影像 -->
    <section class="card section">
      <h2>档案影像</h2>
      <p class="hint">自定义首页展示的图片或视频,仅保存在本机。</p>

      <div class="bg-row">
        <div class="bg-preview">
          <video
            v-if="settings.bgKind === 'video'"
            :key="settings.bgUrl"
            :src="settings.bgUrl"
            muted
            loop
            playsinline
            autoplay
            preload="metadata"
          ></video>
          <img v-else :src="settings.bgUrl" alt="当前背景" />
          <span class="bg-badge">{{ settings.bgCustom ? '自定义' : '默认' }} · {{ settings.bgKind === 'video' ? '视频' : '图片' }}</span>
        </div>
        <div class="bg-actions">
          <button class="btn btn-primary" @click="bgInput?.click()">更换图片 / 视频</button>
          <button v-if="settings.bgCustom" class="btn btn-soft" @click="resetBg">恢复默认</button>
          <p class="bg-tip">支持常见图片与 mp4/webm 视频,存在本机(≤80MB),建议压缩后的短循环视频。</p>
        </div>
        <input ref="bgInput" type="file" accept="image/*,video/*" hidden @change="onBgFile" />
      </div>

      <div class="row divider">
        <div>
          <h3 class="sub-h">动态效果</h3>
          <p class="hint no-gap">WebGL 场景、平滑滚动与滚动动画;关闭后为静态版式,更省电。</p>
        </div>
        <button
          class="switch"
          :class="{ on: settings.dynamicBg }"
          role="switch"
          :aria-checked="settings.dynamicBg"
          aria-label="动态效果"
          @click="settings.setDynamicBg(!settings.dynamicBg)"
        ></button>
      </div>
    </section>

    <!-- 提醒方式 -->
    <section class="card section">
      <h2>提醒方式</h2>
      <p class="hint">本应用无服务器、不推送;提醒通过以下两条通道触达。</p>

      <div class="row divider">
        <div>
          <h3 class="sub-h">到期通知</h3>
          <p class="hint no-gap">每天首次打开应用时,对 3 天内到期或已过期的事项发系统通知。</p>
        </div>
        <button
          class="switch"
          :class="{ on: settings.notifyEnabled }"
          role="switch"
          :aria-checked="settings.notifyEnabled"
          aria-label="到期通知"
          @click="toggleNotify"
        ></button>
      </div>

      <div class="row divider">
        <div>
          <h3 class="sub-h">订阅到系统日历</h3>
          <p class="hint no-gap">导出 .ics 文件并导入手机/电脑日历,由系统在到期前一天准时提醒 —— 不依赖打开本应用。</p>
        </div>
        <button class="btn btn-soft cal-btn" @click="exportCalendar">导出 .ics</button>
      </div>
    </section>

    <!-- 周期规则 -->
    <section class="card section">
      <h2>提醒周期规则</h2>
      <p class="hint">内置标准周期仅供参考,请遵医嘱;这里改的是新建记录时的默认值。</p>

      <div class="tabs">
        <button
          v-for="s in speciesList"
          :key="s"
          class="tab"
          :class="{ active: speciesTab === s }"
          @click="speciesTab = s"
        >
          {{ SPECIES_META[s] }}
        </button>
      </div>

      <div v-for="rule in rulesOfSpecies" :key="rule.id" class="rule">
        <div class="rule-info">
          <p class="rule-label">{{ rule.label }}</p>
          <p class="rule-desc">{{ rule.description }}</p>
        </div>
        <label class="rule-cycle">
          每
          <input
            class="input cycle-input"
            type="number"
            min="1"
            step="1"
            :value="rule.defaultCycleDays"
            @change="onCycleInput(rule.id, $event)"
          />
          天
        </label>
      </div>

      <button class="btn btn-ghost" @click="resetRules">恢复默认</button>
    </section>

    <!-- 数据 -->
    <section class="card section">
      <h2>数据备份</h2>
      <p class="hint">所有数据只存在这台设备的浏览器里(IndexedDB),建议定期导出防丢失。</p>
      <div class="data-actions">
        <button class="btn btn-soft" @click="exportData">导出 JSON</button>
        <button class="btn btn-soft" @click="importInput?.click()">导入 JSON</button>
        <input ref="importInput" type="file" accept="application/json,.json" hidden @change="onImportFile" />
      </div>
    </section>

    <p class="about">宠物健康管家 · 本地优先,无账号无上传 · v0.2</p>
  </div>
</template>

<style scoped>
.section {
  padding: 18px 20px;
  margin-bottom: 16px;
}

.section h2 {
  font-size: 16px;
}

.sub-h {
  font-size: 14.5px;
  font-weight: 600;
}

.row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
}

.divider {
  border-top: 1px solid var(--line);
  margin-top: 14px;
  padding-top: 14px;
}

.hint {
  font-size: 12.5px;
  color: var(--ink-soft);
  margin-top: 4px;
  margin-bottom: 10px;
}

.hint.no-gap {
  margin-bottom: 0;
}

/* —— 背景管理 —— */
.bg-row {
  display: flex;
  gap: 14px;
  align-items: stretch;
}

.bg-preview {
  position: relative;
  width: 132px;
  min-height: 96px;
  border-radius: var(--radius-md);
  overflow: hidden;
  border: 1px solid var(--line);
  box-shadow: var(--shadow-sm);
  flex-shrink: 0;
  background: rgba(0, 0, 0, 0.12);
}

.bg-preview video,
.bg-preview img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.bg-badge {
  position: absolute;
  left: 6px;
  bottom: 6px;
  font-size: 10.5px;
  padding: 2px 8px;
  border-radius: var(--radius-pill);
  background: rgba(28, 28, 30, 0.55);
  -webkit-backdrop-filter: var(--glass-blur);
  backdrop-filter: var(--glass-blur);
  color: rgba(255, 255, 255, 0.95);
}

.bg-actions {
  display: flex;
  flex-direction: column;
  gap: 8px;
  justify-content: center;
  min-width: 0;
}

.bg-actions .btn {
  padding: 9px 16px;
  font-size: 13.5px;
  align-self: flex-start;
}

.bg-tip {
  font-size: 11.5px;
  color: var(--ink-faint);
  line-height: 1.5;
}

/* —— 规则 —— */
.tabs {
  display: flex;
  gap: 8px;
  margin: 12px 0;
}

.tab {
  padding: 6px 18px;
  border-radius: var(--radius-pill);
  background: var(--beige);
  border: 1px solid var(--line);
  color: var(--ink-soft);
  font-size: 13px;
  transition: all 0.3s var(--ease-soft);
}

.tab.active {
  background: linear-gradient(135deg, var(--honey), var(--caramel));
  border-color: transparent;
  color: #fff;
}

.rule {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 0;
  border-top: 1px solid var(--line);
}

.rule-info {
  min-width: 0;
}

.rule-label {
  font-size: 14.5px;
  font-weight: 500;
}

.rule-desc {
  font-size: 12px;
  color: var(--ink-faint);
  margin-top: 2px;
}

.rule-cycle {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: var(--ink-soft);
  white-space: nowrap;
}

.cycle-input {
  width: 70px;
  padding: 8px 10px;
  text-align: center;
}

.data-actions {
  display: flex;
  gap: 10px;
}

.cal-btn {
  padding: 9px 18px;
  font-size: 13.5px;
  flex-shrink: 0;
}

.about {
  text-align: center;
  font-size: 12px;
  color: var(--on-bg-soft);
  text-shadow: var(--on-bg-shadow);
  margin-top: 26px;
}

@media (max-width: 420px) {
  .bg-row {
    flex-direction: column;
  }

  .bg-preview {
    width: 100%;
    min-height: 120px;
  }
}
</style>
