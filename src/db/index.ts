import Dexie, { type Table } from 'dexie'
import type { HealthRecord, Pet, StoredSetting } from '@/types'

class PetHealthDB extends Dexie {
  pets!: Table<Pet, string>
  records!: Table<HealthRecord, string>
  settings!: Table<StoredSetting, string>

  constructor() {
    super('pet-health-keeper')
    this.version(1).stores({
      pets: 'id, name',
      records: 'id, petId, type, nextDate',
      settings: 'key',
    })
  }
}

export const db = new PetHealthDB()

export async function getSetting<T>(key: string): Promise<T | undefined> {
  const row = await db.settings.get(key)
  return row?.value as T | undefined
}

export async function putSetting(key: string, value: unknown): Promise<void> {
  await db.settings.put({ key, value })
}
