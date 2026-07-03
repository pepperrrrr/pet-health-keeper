import { ref } from 'vue'
import { defineStore } from 'pinia'
import { db, getSetting, putSetting } from '@/db'
import { DEFAULT_RULES } from '@/config/reminderRules'
import type { BgKind, ExportPayload, ReminderRule } from '@/types'

/** 内置默认背景(可在设置中替换为用户自己的图片/视频);路径带 base,兼容子路径部署 */
const DEFAULT_BG_URL = `${import.meta.env.BASE_URL}assets/hero-cat.mp4`
const DEFAULT_BG_KIND: BgKind = 'video'
/** 自定义背景体积上限,IndexedDB 存得下,但太大影响加载 */
const MAX_BG_BYTES = 80 * 1024 * 1024

export const useSettingsStore = defineStore('settings', () => {
  /** 动态效果开关(视频播放 + 光影),存本地 */
  const dynamicBg = ref(true)
  /** 打开应用时对到期/过期事项发浏览器通知 */
  const notifyEnabled = ref(false)
  /** 周期规则表:内置默认值,用户可改 */
  const rules = ref<ReminderRule[]>(DEFAULT_RULES.map((r) => ({ ...r })))

  /** 全局背景媒体:默认内置视频,用户可换成自己的图片/视频(Blob 存 IndexedDB) */
  const bgKind = ref<BgKind>(DEFAULT_BG_KIND)
  const bgUrl = ref(DEFAULT_BG_URL)
  const bgCustom = ref(false)

  async function load(): Promise<void> {
    const savedBg = await getSetting<boolean>('dynamicBg')
    if (typeof savedBg === 'boolean') dynamicBg.value = savedBg

    const savedNotify = await getSetting<boolean>('notifyEnabled')
    if (typeof savedNotify === 'boolean') notifyEnabled.value = savedNotify

    // 已保存的周期覆盖默认值;新增的默认规则自动补齐
    const savedRules = await getSetting<ReminderRule[]>('rules')
    if (Array.isArray(savedRules)) {
      rules.value = DEFAULT_RULES.map((def) => {
        const saved = savedRules.find((s) => s.id === def.id)
        return saved ? { ...def, defaultCycleDays: saved.defaultCycleDays } : { ...def }
      })
    }

    const meta = await getSetting<{ kind: BgKind }>('bgMeta')
    const blob = await getSetting<Blob>('bgBlob')
    if (meta && blob instanceof Blob) {
      if (bgCustom.value) URL.revokeObjectURL(bgUrl.value)
      bgKind.value = meta.kind
      bgUrl.value = URL.createObjectURL(blob)
      bgCustom.value = true
    } else {
      bgKind.value = DEFAULT_BG_KIND
      bgUrl.value = DEFAULT_BG_URL
      bgCustom.value = false
    }
  }

  async function setDynamicBg(on: boolean): Promise<void> {
    dynamicBg.value = on
    await putSetting('dynamicBg', on)
  }

  async function setNotifyEnabled(on: boolean): Promise<void> {
    notifyEnabled.value = on
    await putSetting('notifyEnabled', on)
  }

  /** 用户上传自己的背景(图片或视频) */
  async function setCustomBackground(file: File): Promise<void> {
    const kind: BgKind | null = file.type.startsWith('video/')
      ? 'video'
      : file.type.startsWith('image/')
        ? 'image'
        : null
    if (!kind) throw new Error('仅支持图片或视频文件')
    if (file.size > MAX_BG_BYTES) throw new Error('文件太大了,请压缩到 80MB 以内')
    await putSetting('bgBlob', file)
    await putSetting('bgMeta', { kind })
    if (bgCustom.value) URL.revokeObjectURL(bgUrl.value)
    bgKind.value = kind
    bgUrl.value = URL.createObjectURL(file)
    bgCustom.value = true
  }

  async function resetBackground(): Promise<void> {
    await db.settings.bulkDelete(['bgBlob', 'bgMeta'])
    if (bgCustom.value) URL.revokeObjectURL(bgUrl.value)
    bgKind.value = DEFAULT_BG_KIND
    bgUrl.value = DEFAULT_BG_URL
    bgCustom.value = false
  }

  async function updateRuleCycle(id: string, cycleDays: number): Promise<void> {
    const rule = rules.value.find((r) => r.id === id)
    if (!rule || cycleDays < 1) return
    rule.defaultCycleDays = Math.round(cycleDays)
    await putSetting('rules', rules.value.map((r) => ({ ...r })))
  }

  async function resetRules(): Promise<void> {
    rules.value = DEFAULT_RULES.map((r) => ({ ...r }))
    await putSetting('rules', rules.value.map((r) => ({ ...r })))
  }

  /** 导出全部数据(防丢失);背景媒体是二进制,不进 JSON */
  async function exportAll(): Promise<ExportPayload> {
    const [pets, records, settings] = await Promise.all([
      db.pets.toArray(),
      db.records.toArray(),
      db.settings.toArray(),
    ])
    return {
      app: 'pet-health-keeper',
      version: 1,
      exportedAt: new Date().toISOString(),
      pets,
      records,
      settings: settings.filter((s) => s.key !== 'bgBlob' && s.key !== 'bgMeta'),
    }
  }

  /** 导入并整体替换本地数据(保留本机的自定义背景) */
  async function importAll(payload: ExportPayload): Promise<void> {
    if (payload.app !== 'pet-health-keeper' || !Array.isArray(payload.pets)) {
      throw new Error('文件格式不正确')
    }
    await db.transaction('rw', db.pets, db.records, db.settings, async () => {
      const keepBlob = await db.settings.get('bgBlob')
      const keepMeta = await db.settings.get('bgMeta')
      await Promise.all([db.pets.clear(), db.records.clear(), db.settings.clear()])
      await db.pets.bulkPut(payload.pets)
      await db.records.bulkPut(payload.records ?? [])
      await db.settings.bulkPut(
        (payload.settings ?? []).filter((s) => s.key !== 'bgBlob' && s.key !== 'bgMeta'),
      )
      if (keepBlob) await db.settings.put(keepBlob)
      if (keepMeta) await db.settings.put(keepMeta)
    })
  }

  return {
    dynamicBg,
    notifyEnabled,
    rules,
    bgKind,
    bgUrl,
    bgCustom,
    load,
    setDynamicBg,
    setNotifyEnabled,
    setCustomBackground,
    resetBackground,
    updateRuleCycle,
    resetRules,
    exportAll,
    importAll,
  }
})
