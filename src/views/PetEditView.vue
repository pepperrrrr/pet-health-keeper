<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { usePetStore } from '@/stores/pets'
import { useToast } from '@/composables/useToast'
import { fileToAvatar, uid } from '@/utils/misc'
import { BREED_GUIDE } from '@/config/breedGuide'
import type { Pet } from '@/types'

const route = useRoute()
const router = useRouter()
const petStore = usePetStore()
const { toast } = useToast()

const editingId = typeof route.params.id === 'string' ? route.params.id : ''
const existing = editingId ? petStore.pets.find((p) => p.id === editingId) : undefined
const isEdit = Boolean(existing)

const form = reactive<Pet>({
  id: existing?.id ?? uid(),
  name: existing?.name ?? '',
  species: existing?.species ?? 'cat',
  breed: existing?.breed ?? '',
  birthday: existing?.birthday ?? '',
  gender: existing?.gender ?? 'unknown',
  weight: existing?.weight ?? null,
  neutered: existing?.neutered ?? false,
  avatar: existing?.avatar ?? '',
  note: existing?.note ?? '',
})

const fileInput = ref<HTMLInputElement | null>(null)
const canSave = computed(() => form.name.trim().length > 0)

async function onAvatarChange(e: Event): Promise<void> {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file) return
  try {
    form.avatar = await fileToAvatar(file)
  } catch {
    toast('图片读取失败,换一张试试')
  }
}

async function save(): Promise<void> {
  if (!canSave.value) return
  form.name = form.name.trim()
  await petStore.savePet({ ...form })
  toast(isEdit ? '已保存' : '档案已创建')
  router.back()
}

async function remove(): Promise<void> {
  if (!existing) return
  if (!window.confirm(`确定删除「${existing.name}」的档案吗?TA 的健康记录也会一并删除。`)) return
  await petStore.removePet(existing.id)
  toast('已删除')
  router.replace('/pets')
}
</script>

<template>
  <div class="page">
    <h1 class="page-title">{{ isEdit ? '编辑档案' : '新增宠物' }}</h1>
    <p class="page-sub">{{ isEdit ? `${form.name} · 基础信息与身体数据` : '基础信息与身体数据' }}</p>

    <div class="glass-panel">
    <!-- 头像:真实照片上传 -->
    <div class="avatar-row">
      <button class="avatar-btn" @click="fileInput?.click()">
        <img v-if="form.avatar" :src="form.avatar" alt="宠物头像" />
        <span v-else class="avatar-hint">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
            <path d="M12 5v14M5 12h14" />
          </svg>
          上传照片
        </span>
      </button>
      <input ref="fileInput" type="file" accept="image/*" hidden @change="onAvatarChange" />
      <p class="avatar-tip">建议使用清晰的正面照片</p>
    </div>

    <div class="field">
      <label class="field-label" for="pet-name">名字 *</label>
      <input id="pet-name" v-model="form.name" class="input" placeholder="比如:年糕" maxlength="20" />
    </div>

    <div class="grid-2">
      <div class="field">
        <label class="field-label" for="pet-species">种类</label>
        <select id="pet-species" v-model="form.species" class="select">
          <option value="cat">猫</option>
          <option value="dog">狗</option>
        </select>
      </div>
      <div class="field">
        <label class="field-label" for="pet-breed">品种</label>
        <input
          id="pet-breed"
          v-model="form.breed"
          class="input"
          placeholder="比如:狸花"
          maxlength="20"
          list="breed-suggestions"
        />
        <datalist id="breed-suggestions">
          <option v-for="b in BREED_GUIDE" :key="b.id" :value="b.name"></option>
        </datalist>
      </div>
    </div>

    <div class="grid-2">
      <div class="field">
        <label class="field-label" for="pet-birthday">生日</label>
        <input id="pet-birthday" v-model="form.birthday" class="input" type="date" />
      </div>
      <div class="field">
        <label class="field-label" for="pet-gender">性别</label>
        <select id="pet-gender" v-model="form.gender" class="select">
          <option value="unknown">未知</option>
          <option value="male">公</option>
          <option value="female">母</option>
        </select>
      </div>
    </div>

    <div class="grid-2">
      <div class="field">
        <label class="field-label" for="pet-weight">体重(kg)</label>
        <input
          id="pet-weight"
          v-model.number="form.weight"
          class="input"
          type="number"
          min="0"
          step="0.1"
          placeholder="4.2"
        />
      </div>
      <div class="field">
        <span class="field-label">是否绝育</span>
        <button
          class="switch"
          :class="{ on: form.neutered }"
          role="switch"
          :aria-checked="form.neutered"
          aria-label="是否绝育"
          @click="form.neutered = !form.neutered"
        ></button>
      </div>
    </div>

    <div class="field">
      <label class="field-label" for="pet-note">备注</label>
      <textarea id="pet-note" v-model="form.note" class="textarea" placeholder="过敏史、既往病史、注意事项…" maxlength="500"></textarea>
    </div>

    <div class="actions">
      <button class="btn btn-primary btn-block" :disabled="!canSave" :style="{ opacity: canSave ? 1 : 0.5 }" @click="save">
        保存
      </button>
      <button class="btn btn-ghost btn-block" @click="router.back()">取消</button>
      <button v-if="isEdit" class="btn btn-danger btn-block" @click="remove">删除档案</button>
    </div>
    </div>
  </div>
</template>

<style scoped>
.avatar-row {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 22px;
}

.avatar-btn {
  width: 92px;
  height: 92px;
  border-radius: 40%;
  overflow: hidden;
  background: var(--beige);
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: var(--shadow-sm);
  transition: box-shadow 0.3s var(--ease-soft);
  flex-shrink: 0;
}

@media (hover: hover) {
  .avatar-btn:hover {
    box-shadow: var(--shadow-md), 0 0 0 4px rgba(227, 169, 79, 0.18);
  }
}

.avatar-btn img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.avatar-hint {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  color: var(--ink-soft);
}

.avatar-hint svg {
  width: 20px;
  height: 20px;
}

.avatar-tip {
  font-size: 13px;
  color: var(--ink-faint);
}

.grid-2 {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px;
}

.actions {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-top: 26px;
}
</style>
