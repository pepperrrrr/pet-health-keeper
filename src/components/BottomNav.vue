<script setup lang="ts">
import { useRoute } from 'vue-router'

const route = useRoute()

const items = [
  { to: '/', label: '首页', match: /^\/$/, icon: 'home' },
  { to: '/pets', label: '档案', match: /^\/pets/, icon: 'paw' },
  { to: '/records', label: '记录', match: /^\/records/, icon: 'list' },
  { to: '/guide', label: '指南', match: /^\/guide/, icon: 'book' },
  { to: '/settings', label: '设置', match: /^\/settings/, icon: 'gear' },
] as const
</script>

<template>
  <nav class="bottom-nav">
    <router-link
      v-for="item in items"
      :key="item.to"
      :to="item.to"
      class="nav-item"
      :class="{ active: item.match.test(route.path) }"
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
        <template v-if="item.icon === 'home'">
          <path d="M4 11.5 12 4.5l8 7" />
          <path d="M6 10.5V19a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1v-8.5" />
        </template>
        <template v-else-if="item.icon === 'paw'">
          <circle cx="7.5" cy="8.5" r="1.8" />
          <circle cx="12" cy="6.5" r="1.8" />
          <circle cx="16.5" cy="8.5" r="1.8" />
          <path d="M8.2 15.6c.8-2 2.1-3.1 3.8-3.1s3 1.1 3.8 3.1c.7 1.7-.4 3.4-2.1 3.4-.7 0-1.2-.2-1.7-.2s-1 .2-1.7.2c-1.7 0-2.8-1.7-2.1-3.4Z" />
        </template>
        <template v-else-if="item.icon === 'list'">
          <path d="M8 6.5h11M8 12h11M8 17.5h11" />
          <circle cx="4.5" cy="6.5" r="0.8" fill="currentColor" />
          <circle cx="4.5" cy="12" r="0.8" fill="currentColor" />
          <circle cx="4.5" cy="17.5" r="0.8" fill="currentColor" />
        </template>
        <template v-else-if="item.icon === 'book'">
          <path d="M12 6.5c-1.6-1.4-3.8-2-6.5-2v13c2.7 0 4.9.6 6.5 2 1.6-1.4 3.8-2 6.5-2v-13c-2.7 0-4.9.6-6.5 2Z" />
          <path d="M12 6.5v13" />
        </template>
        <template v-else>
          <circle cx="12" cy="12" r="3" />
          <path d="M12 4v2.2M12 17.8V20M4 12h2.2M17.8 12H20M6.3 6.3l1.6 1.6M16.1 16.1l1.6 1.6M17.7 6.3l-1.6 1.6M7.9 16.1l-1.6 1.6" />
        </template>
      </svg>
      <span>{{ item.label }}</span>
    </router-link>
  </nav>
</template>

<style scoped>
.bottom-nav {
  position: fixed;
  left: 50%;
  transform: translateX(-50%);
  bottom: calc(16px + env(safe-area-inset-bottom));
  z-index: 50;
  display: flex;
  gap: 4px;
  padding: 6px;
  background: rgba(255, 252, 245, 0.78);
  -webkit-backdrop-filter: var(--glass-blur-heavy);
  backdrop-filter: var(--glass-blur-heavy);
  border: 1px solid var(--line);
  border-radius: var(--radius-pill);
  box-shadow: var(--shadow-md);
}

.nav-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  min-width: 56px;
  padding: 7px 12px 6px;
  border-radius: var(--radius-pill);
  color: var(--ink-faint);
  font-size: 11px;
  font-weight: 500;
  transition: color 0.3s var(--ease-soft), background-color 0.3s var(--ease-soft);
}

.nav-item svg {
  width: 21px;
  height: 21px;
}

@media (hover: hover) {
  .nav-item:hover {
    color: var(--ink);
  }
}

.nav-item.active {
  color: #fff;
  background: linear-gradient(135deg, var(--honey), var(--caramel));
  box-shadow: 0 4px 14px rgba(193, 121, 63, 0.35);
}
</style>
