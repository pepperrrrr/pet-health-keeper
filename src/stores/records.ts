import { ref } from 'vue'
import { defineStore } from 'pinia'
import { db } from '@/db'
import type { HealthRecord, ReminderRule } from '@/types'
import { computeNextDate, daysUntil, today } from '@/utils/date'
import { uid } from '@/utils/misc'

export const useRecordStore = defineStore('records', () => {
  const records = ref<HealthRecord[]>([])

  async function load(): Promise<void> {
    records.value = await db.records.toArray()
  }

  /** 某只宠物的记录,按紧急度(到期日升序,逾期在前)排序 */
  function byPet(petId: string): HealthRecord[] {
    return records.value
      .filter((r) => r.petId === petId)
      .sort((a, b) => daysUntil(a.nextDate) - daysUntil(b.nextDate))
  }

  async function saveRecord(record: HealthRecord): Promise<void> {
    record.nextDate = computeNextDate(record.lastDate, record.cycleDays)
    await db.records.put({ ...record })
    const i = records.value.findIndex((r) => r.id === record.id)
    if (i >= 0) records.value[i] = record
    else records.value.push(record)
  }

  async function removeRecord(id: string): Promise<void> {
    await db.records.delete(id)
    records.value = records.value.filter((r) => r.id !== id)
  }

  /** 标记完成:上次日期设为今天,自动推算下一次到期日 */
  async function complete(id: string): Promise<HealthRecord | null> {
    const record = records.value.find((r) => r.id === id)
    if (!record) return null
    const updated: HealthRecord = { ...record, lastDate: today() }
    updated.nextDate = computeNextDate(updated.lastDate, updated.cycleDays)
    await saveRecord(updated)
    return updated
  }

  /**
   * 一键生成标准计划:按物种规则表(疫苗/体内外驱虫)批量建立记录,
   * 上次执行日期默认今天,用户之后只需修正个别日期,不必逐条手填。
   * 已存在同名记录的跳过;返回新建条数。
   */
  async function generateStandardPlan(petId: string, rules: ReminderRule[]): Promise<number> {
    const targets = rules.filter((r) => r.type !== 'medication')
    let created = 0
    for (const rule of targets) {
      const exists = records.value.some((r) => r.petId === petId && r.name === rule.label)
      if (exists) continue
      await saveRecord({
        id: uid(),
        petId,
        type: rule.type,
        name: rule.label,
        lastDate: today(),
        cycleDays: rule.defaultCycleDays,
        nextDate: '',
        note: '',
        createdAt: new Date().toISOString(),
      })
      created++
    }
    return created
  }

  return { records, load, byPet, saveRecord, removeRecord, complete, generateStandardPlan }
})
