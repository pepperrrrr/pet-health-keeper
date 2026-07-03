import { createRouter, createWebHistory } from 'vue-router'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', name: 'home', component: () => import('@/views/HomeView.vue') },
    { path: '/pets', name: 'pets', component: () => import('@/views/PetsView.vue') },
    { path: '/pets/new', name: 'pet-new', component: () => import('@/views/PetEditView.vue') },
    { path: '/pets/:id/edit', name: 'pet-edit', component: () => import('@/views/PetEditView.vue') },
    { path: '/records', name: 'records', component: () => import('@/views/RecordsView.vue') },
    { path: '/records/new', name: 'record-new', component: () => import('@/views/RecordEditView.vue') },
    { path: '/records/:id', name: 'record-edit', component: () => import('@/views/RecordEditView.vue') },
    { path: '/guide', name: 'guide', component: () => import('@/views/GuideView.vue') },
    { path: '/settings', name: 'settings', component: () => import('@/views/SettingsView.vue') },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
  scrollBehavior() {
    return { top: 0 }
  },
})

export default router
