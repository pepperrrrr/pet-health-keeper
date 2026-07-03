import type { RecordType, ReminderRule, Species } from '@/types'

/** 事项类型的展示元信息 */
export const RECORD_TYPE_META: Record<RecordType, { label: string; color: string }> = {
  vaccine: { label: '疫苗', color: 'var(--tag-vaccine)' },
  deworm_internal: { label: '体内驱虫', color: 'var(--tag-deworm-in)' },
  deworm_external: { label: '体外驱虫', color: 'var(--tag-deworm-ex)' },
  medication: { label: '用药', color: 'var(--tag-medication)' },
}

export const RECORD_TYPES: RecordType[] = ['vaccine', 'deworm_internal', 'deworm_external', 'medication']

export const SPECIES_META: Record<Species, string> = {
  cat: '猫',
  dog: '狗',
}

/**
 * 标准周期规则表(默认值,界面注明"仅供参考,请遵医嘱")。
 * 用户可在设置中修改周期;按 species 组织,扩展新物种只需追加条目。
 */
export const DEFAULT_RULES: ReminderRule[] = [
  // —— 猫 ——
  {
    id: 'cat-fvrcp',
    species: 'cat',
    type: 'vaccine',
    label: '猫三联疫苗(FVRCP)',
    defaultCycleDays: 365,
    description: '幼猫首年 3 针(约 8-9 周龄起,每 3-4 周一针);成猫每年 1 针。',
  },
  {
    id: 'cat-rabies',
    species: 'cat',
    type: 'vaccine',
    label: '狂犬疫苗',
    defaultCycleDays: 365,
    description: '约 3 月龄起首针;之后每年 1 针。',
  },
  {
    id: 'cat-deworm-internal',
    species: 'cat',
    type: 'deworm_internal',
    label: '体内驱虫',
    defaultCycleDays: 90,
    description: '幼猫每月 1 次;成猫每 3 个月 1 次。',
  },
  {
    id: 'cat-deworm-external',
    species: 'cat',
    type: 'deworm_external',
    label: '体外驱虫',
    defaultCycleDays: 30,
    description: '每月 1 次。',
  },
  {
    id: 'cat-medication',
    species: 'cat',
    type: 'medication',
    label: '用药',
    defaultCycleDays: 30,
    description: '按医嘱自定义周期。',
  },
  // —— 狗(预留,可按需调整)——
  {
    id: 'dog-dhppi',
    species: 'dog',
    type: 'vaccine',
    label: '犬多联疫苗(DHPPi)',
    defaultCycleDays: 365,
    description: '幼犬首年多针;成犬每年 1 针。',
  },
  {
    id: 'dog-rabies',
    species: 'dog',
    type: 'vaccine',
    label: '狂犬疫苗',
    defaultCycleDays: 365,
    description: '约 3 月龄起首针;之后每年 1 针。',
  },
  {
    id: 'dog-deworm-internal',
    species: 'dog',
    type: 'deworm_internal',
    label: '体内驱虫',
    defaultCycleDays: 90,
    description: '幼犬每月 1 次;成犬每 3 个月 1 次。',
  },
  {
    id: 'dog-deworm-external',
    species: 'dog',
    type: 'deworm_external',
    label: '体外驱虫',
    defaultCycleDays: 30,
    description: '每月 1 次。',
  },
  {
    id: 'dog-medication',
    species: 'dog',
    type: 'medication',
    label: '用药',
    defaultCycleDays: 30,
    description: '按医嘱自定义周期。',
  },
]
