<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useAuthStore } from '../../stores/auth'
import { navByRole, rolePrefix } from '../../router/navigation'
import Icon from '../ui/Icon.vue'
import { brand } from '../../config/brand'

defineProps({ open: Boolean, collapsed: Boolean })
const emit = defineEmits(['close', 'logout'])
const auth = useAuthStore()
const route = useRoute()
const role = computed(() => auth.user.role)
const links = computed(() => [
  ...navByRole[role.value].map((i) => ({ ...i, to: `/${rolePrefix[role.value]}/${i.path}` })),
  { label: 'Profile', icon: 'user', to: '/profile' },
])
const active = (to) => route.path === to
</script>
<template>
  <div v-if="open" class="app-sidebar-backdrop fixed inset-0 z-30 bg-slate-900/50" @click="emit('close')"></div>
  <aside :class="['app-sidebar fixed inset-y-0 left-0 z-40 flex w-64   flex-col bg-emerald-950 text-emerald-50', { 'is-open': open, 'is-collapsed': collapsed }]" aria-label="Primary navigation">
    <div class="app-sidebar-brand flex h-16 items-center gap-3 px-5">
      <div class="app-sidebar-logo">
        <img v-if="brand.logoImage" :src="brand.logoImage" alt="" class="h-9 w-9 shrink-0 rounded-full object-contain" />
        <span v-else class="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-amber-500 text-emerald-950"><Icon name="cap" :size="20" /></span>
      </div>
      <div class="app-sidebar-brand-copy leading-tight"><p class="font-semibold">{{ brand.short }}</p><p class="text-xs text-emerald-300">{{ brand.system }}</p></div>
      <button class="app-sidebar-close ml-auto p-1" aria-label="Close menu" @click="emit('close')"><Icon name="x" /></button>
    </div>
    <nav class="app-sidebar-nav flex-1 space-y-1 overflow-y-auto px-3 py-4">
      <RouterLink v-for="l in links" :key="l.to" :to="l.to" @click="emit('close')"
        :aria-current="active(l.to) ? 'page' : undefined"
        :aria-label="collapsed ? l.label : undefined"
        :title="collapsed ? l.label : undefined"
        :class="['app-sidebar-link relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                 active(l.to) ? 'bg-emerald-900 text-white' : 'text-emerald-200 hover:bg-emerald-900/60 hover:text-white']">
        <Icon :name="l.icon" :size="18" /><span class="app-sidebar-label">{{ l.label }}</span><span class="app-sidebar-tooltip" aria-hidden="true">{{ l.label }}</span>
      </RouterLink>
    </nav>
    <div class="app-sidebar-logout border-t border-emerald-900 p-3">
      <button :aria-label="collapsed ? 'Log out' : undefined" :title="collapsed ? 'Log out' : undefined" class="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-emerald-200 hover:bg-emerald-900/60 hover:text-white"
              @click="emit('logout')"><Icon name="logout" :size="18" /><span class="app-sidebar-label">Log out</span><span class="app-sidebar-tooltip" aria-hidden="true">Log out</span></button>
    </div>
  </aside>
</template>
