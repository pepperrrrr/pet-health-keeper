import dayjs from 'dayjs'

export const DATE_FMT = 'YYYY-MM-DD'

export function today(): string {
  return dayjs().format(DATE_FMT)
}

/** 下次到期日 = 上次执行日期 + 周期天数 */
export function computeNextDate(lastDate: string, cycleDays: number): string {
  return dayjs(lastDate).add(cycleDays, 'day').format(DATE_FMT)
}

/** 距今天数:0 今天到期,负数已逾期 */
export function daysUntil(date: string): number {
  return dayjs(date).startOf('day').diff(dayjs().startOf('day'), 'day')
}

export function formatDate(date: string): string {
  if (!date) return '—'
  const d = dayjs(date)
  return d.year() === dayjs().year() ? d.format('M月D日') : d.format('YYYY年M月D日')
}

/** "还剩 X 天 / 今天 / 已过期 X 天" */
export function dueText(date: string): string {
  const n = daysUntil(date)
  if (n === 0) return '今天到期'
  if (n > 0) return `还剩 ${n} 天`
  return `已过期 ${-n} 天`
}

/** 生日 → "2岁3个月" / "5个月" / "12天" */
export function petAge(birthday: string): string {
  if (!birthday) return ''
  const birth = dayjs(birthday)
  const now = dayjs()
  if (!birth.isValid() || birth.isAfter(now)) return ''
  const months = now.diff(birth, 'month')
  if (months === 0) return `${now.diff(birth, 'day')} 天`
  const years = Math.floor(months / 12)
  const rest = months % 12
  if (years === 0) return `${rest} 个月`
  return rest === 0 ? `${years} 岁` : `${years} 岁 ${rest} 个月`
}
