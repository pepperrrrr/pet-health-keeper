import dayjs from 'dayjs'
import type { HealthRecord, Pet } from '@/types'

/**
 * 生成 iCalendar(.ics)文件:每条健康记录的下次到期日一个全天事件,
 * 自带提前 1 天的提醒(VALARM)。导入系统日历后由系统负责准时通知,
 * 无需本应用常驻后台 —— 本地优先应用最可靠的提醒通道。
 */
export function buildICS(records: HealthRecord[], pets: Pet[]): string {
  const petName = (id: string): string => pets.find((p) => p.id === id)?.name ?? '宠物'
  const stamp = dayjs().format('YYYYMMDDTHHmmss')

  const events = records
    .filter((r) => r.nextDate)
    .map((r) => {
      const date = dayjs(r.nextDate).format('YYYYMMDD')
      const dateEnd = dayjs(r.nextDate).add(1, 'day').format('YYYYMMDD')
      const title = `${petName(r.petId)} · ${r.name}`
      return [
        'BEGIN:VEVENT',
        `UID:${r.id}@pet-health-keeper`,
        `DTSTAMP:${stamp}`,
        `DTSTART;VALUE=DATE:${date}`,
        `DTEND;VALUE=DATE:${dateEnd}`,
        `SUMMARY:${escapeICS(title)}`,
        `DESCRIPTION:${escapeICS(`周期 ${r.cycleDays} 天 · 来自宠物健康管家`)}`,
        'BEGIN:VALARM',
        'TRIGGER:-P1D',
        'ACTION:DISPLAY',
        `DESCRIPTION:${escapeICS(`${title} 明天到期`)}`,
        'END:VALARM',
        'END:VEVENT',
      ].join('\r\n')
    })

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//pet-health-keeper//ZH-CN',
    'CALSCALE:GREGORIAN',
    'X-WR-CALNAME:宠物健康提醒',
    ...events,
    'END:VCALENDAR',
  ].join('\r\n')
}

function escapeICS(s: string): string {
  return s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n')
}

export function downloadICS(content: string, filename: string): void {
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}
