<script setup lang="ts">
/**
 * 空状态:真实猫咪照片(取自用户视频抽帧,替换接口:public/assets/empty-cat.jpg)+ 引导按钮
 */
defineProps<{
  title: string
  desc?: string
  actionText?: string
}>()

const emit = defineEmits<{ action: [] }>()
const photoUrl = `${import.meta.env.BASE_URL}assets/empty-cat.jpg`
</script>

<template>
  <div class="empty card">
    <div class="photo">
      <img :src="photoUrl" alt="" loading="lazy" />
    </div>
    <h3>{{ title }}</h3>
    <p v-if="desc">{{ desc }}</p>
    <button v-if="actionText" class="btn btn-primary" @click="emit('action')">
      {{ actionText }}
    </button>
  </div>
</template>

<style scoped>
.empty {
  padding: 26px 24px 28px;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
}

.photo {
  width: 148px;
  height: 148px;
  border-radius: 42%;
  overflow: hidden;
  box-shadow: var(--shadow-md);
  margin-bottom: 6px;
}

.photo img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

h3 {
  font-size: 17px;
}

p {
  font-size: 13.5px;
  color: var(--ink-soft);
  max-width: 300px;
}

.btn {
  margin-top: 8px;
}
</style>
