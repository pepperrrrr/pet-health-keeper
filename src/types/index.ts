/** 宠物种类,v1 以猫为主,规则表已为狗预留 */
export type Species = 'cat' | 'dog'

export type Gender = 'male' | 'female' | 'unknown'

/** 健康事项类型 */
export type RecordType = 'vaccine' | 'deworm_internal' | 'deworm_external' | 'medication'

export interface Pet {
  id: string
  name: string
  species: Species
  breed: string
  /** YYYY-MM-DD */
  birthday: string
  gender: Gender
  /** 千克,可为空 */
  weight: number | null
  neutered: boolean
  /** base64 data URL,空字符串表示未上传 */
  avatar: string
  note: string
}

export interface HealthRecord {
  id: string
  petId: string
  type: RecordType
  name: string
  /** 上次执行日期 YYYY-MM-DD */
  lastDate: string
  /** 周期(天) */
  cycleDays: number
  /** 下次到期日 YYYY-MM-DD,由 lastDate + cycleDays 计算得出 */
  nextDate: string
  note: string
  /** ISO 时间戳 */
  createdAt: string
}

/** 标准周期规则(内置默认值,用户可改) */
export interface ReminderRule {
  id: string
  species: Species
  type: RecordType
  label: string
  defaultCycleDays: number
  description: string
}

/** 全局背景媒体类型 */
export type BgKind = 'video' | 'image'

/** settings 表的 key-value 存储 */
export interface StoredSetting {
  key: string
  value: unknown
}

/** 导出文件的结构 */
export interface ExportPayload {
  app: 'pet-health-keeper'
  version: 1
  exportedAt: string
  pets: Pet[]
  records: HealthRecord[]
  settings: StoredSetting[]
}
