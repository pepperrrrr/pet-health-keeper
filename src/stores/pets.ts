import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { db, getSetting, putSetting } from '@/db'
import type { Pet } from '@/types'

export const usePetStore = defineStore('pets', () => {
  const pets = ref<Pet[]>([])
  const currentPetId = ref<string>('')
  const loaded = ref(false)

  const currentPet = computed<Pet | null>(
    () => pets.value.find((p) => p.id === currentPetId.value) ?? null,
  )

  async function load(): Promise<void> {
    pets.value = await db.pets.toArray()
    const saved = await getSetting<string>('currentPetId')
    currentPetId.value =
      saved && pets.value.some((p) => p.id === saved) ? saved : (pets.value[0]?.id ?? '')
    loaded.value = true
  }

  async function setCurrent(id: string): Promise<void> {
    currentPetId.value = id
    await putSetting('currentPetId', id)
  }

  async function savePet(pet: Pet): Promise<void> {
    await db.pets.put({ ...pet })
    const i = pets.value.findIndex((p) => p.id === pet.id)
    if (i >= 0) pets.value[i] = pet
    else pets.value.push(pet)
    if (!currentPetId.value) await setCurrent(pet.id)
  }

  /** 删除宠物及其全部健康记录 */
  async function removePet(id: string): Promise<void> {
    await db.transaction('rw', db.pets, db.records, async () => {
      await db.pets.delete(id)
      await db.records.where('petId').equals(id).delete()
    })
    pets.value = pets.value.filter((p) => p.id !== id)
    if (currentPetId.value === id) await setCurrent(pets.value[0]?.id ?? '')
  }

  return { pets, currentPetId, currentPet, loaded, load, setCurrent, savePet, removePet }
})
