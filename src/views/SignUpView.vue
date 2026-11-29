<script setup>
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { useToast } from '../composables/useToast'
import AuthLayout from '../components/AuthLayout.vue'
import BaseInput from '../components/ui/BaseInput.vue'

const auth = useAuthStore(), router = useRouter(), toast = useToast()
const form = reactive({ name: '', email: '', password: '', confirm: '' })
const errors = reactive({ name: '', email: '', password: '', confirm: '' })
const loading = ref(false)

function validate() {
  errors.name = form.name.trim().length < 2 ? 'Enter your full name as it appears in faculty records.' : ''
  errors.email = !/^\S+@\S+\.\S+$/.test(form.email.trim()) ? 'Enter a valid email address.' : ''
  errors.password = form.password.length < 8 ? 'Use at least 8 characters.' : !/\d/.test(form.password) || !/[a-zA-Z]/.test(form.password) ? 'Include both letters and numbers.' : ''
  errors.confirm = form.confirm !== form.password ? 'Passwords do not match.' : ''
  return Object.values(errors).every((e) => !e)
}
async function submit() {
  if (!validate()) return
  loading.value = true
  await new Promise((r) => setTimeout(r, 600))
  const res = auth.register(form) // role comes from the faculty record, not this form
  loading.value = false
  if (!res.ok) { errors[res.field] = res.message; toast.error(res.message); return }
  toast.success('Account created. Log in to continue.')
  router.push('/login')
}
</script>
<template>
  <AuthLayout>
    <h1 class="text-center text-xl font-semibold text-slate-900">Sign up</h1>
    <p class="mt-1 text-center text-xs text-slate-500">Only DNSC faculty can create an account.</p>
    <form class="mt-4 space-y-3" novalidate @submit.prevent="submit">
      <BaseInput v-model="form.name" label="Full name" autocomplete="name" :error="errors.name" placeholder="" compact />
      <BaseInput v-model="form.email" label="Email address" type="email" autocomplete="email" :error="errors.email" placeholder="" compact />
      <BaseInput v-model="form.password" label="Password" type="password" autocomplete="new-password" :error="errors.password" hint="At least 8 characters with letters and numbers." compact />
      <BaseInput v-model="form.confirm" label="Confirm password" type="password" autocomplete="new-password" :error="errors.confirm" compact />
      <button :disabled="loading" class="w-full rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-60">
        {{ loading ? 'Checking faculty records…' : 'Create account' }}
      </button>
    </form>
    <p class="mt-4 text-center text-xs text-slate-600">Already registered? <RouterLink to="/login" class="font-medium text-emerald-700 hover:underline">Log in</RouterLink></p>
  </AuthLayout>
</template>
