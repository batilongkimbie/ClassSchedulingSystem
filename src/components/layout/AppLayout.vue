<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../../stores/auth'
import { useToast } from '../../composables/useToast'
import Sidebar from './Sidebar.vue'
import Topbar from './Topbar.vue'
import ConfirmModal from '../ui/ConfirmModal.vue'

const auth = useAuthStore(), router = useRouter(), route = useRoute(), toast = useToast()
const sidebarOpen = ref(false)
const sidebarCollapsed = ref(readSidebarPreference())
const isMobile = ref(typeof window !== 'undefined' && window.innerWidth < 900)
const sidebarExpanded = computed(() => isMobile.value ? sidebarOpen.value : !sidebarCollapsed.value)
const confirmLogout = ref(false)
watch(() => route.path, () => (sidebarOpen.value = false))

function readSidebarPreference() {
  try {
    return window.localStorage.getItem('css_sidebar_collapsed') === 'true'
  } catch (error) {
    console.warn('Unable to read the sidebar preference.', error)
    return false
  }
}
function saveSidebarPreference() {
  try {
    window.localStorage.setItem('css_sidebar_collapsed', String(sidebarCollapsed.value))
  } catch (error) {
    console.warn('Unable to save the sidebar preference.', error)
  }
}
function toggleSidebar() {
  if (isMobile.value) {
    sidebarOpen.value = !sidebarOpen.value
    return
  }
  sidebarCollapsed.value = !sidebarCollapsed.value
  saveSidebarPreference()
}
function closeSidebar() {
  sidebarOpen.value = false
}
function handleKeydown(event) {
  if (event.key === 'Escape') closeSidebar()
}
function handleResize() {
  isMobile.value = window.innerWidth < 900
  if (!isMobile.value) closeSidebar()
}

onMounted(() => {
  window.addEventListener('keydown', handleKeydown)
  window.addEventListener('resize', handleResize)
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeydown)
  window.removeEventListener('resize', handleResize)
})

function logout() {
  confirmLogout.value = false
  auth.logout()
  router.push('/login')
  toast.info('You have been logged out.')
}
</script>
<template>
  <div v-if="auth.user" :class="['app-shell min-h-screen text-slate-900', { 'sidebar-collapsed': sidebarCollapsed && !isMobile }]">
    <Sidebar :open="sidebarOpen" :collapsed="sidebarCollapsed && !isMobile" @close="closeSidebar" @logout="confirmLogout = true" />
    <div class="app-main">
      <div class="app-panel">
        <Topbar :sidebar-expanded="sidebarExpanded" @menu="toggleSidebar" @logout="confirmLogout = true" />
        <main class="app-content"><RouterView /></main>
      </div>
    </div>
    <ConfirmModal :open="confirmLogout" title="Log out?" message="You will need to log in again to continue."
                  confirm-text="Log out" @confirm="logout" @cancel="confirmLogout = false" />
  </div>
</template>
