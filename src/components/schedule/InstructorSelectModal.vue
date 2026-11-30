<script setup>
import { computed } from 'vue'
import Modal from '../ui/Modal.vue'
import BaseDropdown from '../ui/BaseDropdown.vue'
import { useAuthStore } from '../../stores/auth'
import { useScheduleStore } from '../../stores/schedule'
import { useToast } from '../../composables/useToast'
import { by } from '../../data/mockData'
const props = defineProps({ open: Boolean, ccId: String })
const emit = defineEmits(['close'])
const auth = useAuthStore(), store = useScheduleStore(), toast = useToast()
const cc = computed(() => store.classCourses.find((c) => c.id === props.ccId))
const course = computed(() => cc.value && by.course(cc.value.courseId))
const all = computed(() => (course.value ? store.instructorsForCourse(course.value.id, auth.users.map((u) => u.facultyId)) : []))
const load = (id) => store.classCourses.filter((c) => c.instructorId === id).length
const instructorOptions = computed(() => all.value.map((f) => ({
  value: f.id,
  label: f.name,
  avatar: f.name.split(' ').map((word) => word[0]).slice(0, 2).join(''),
  secondary: `${load(f.id)} class${load(f.id) === 1 ? '' : 'es'} this term`,
  badge: cc.value.instructorId === f.id ? 'Current' : 'Select',
  disabled: cc.value.instructorId === f.id,
})))
function pick(f) {
  const r = store.assignInstructor(props.ccId, f.id)
  if (!r.ok) return toast.error(r.message)
  toast.success(`${f.name} assigned to ${course.value.code}.`); emit('close')
}
function pickInstructor(id) {
  const instructor = all.value.find((f) => f.id === id)
  if (instructor) pick(instructor)
}
</script>
<template>
  <Modal :open="open" :z="60" :title="'Assign Instructor'" :subtitle="course ? `Instructors who selected ${course.code} ${course.title}` : ''" @close="emit('close')">
    <template v-if="all.length">
      <BaseDropdown
        :model-value="cc?.instructorId || ''"
        :options="instructorOptions"
        placeholder="Select an instructor…"
        variant="field"
        aria-label="Instructor"
        @change="pickInstructor"
      />
    </template>
    <p v-else class="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">No instructor has selected this course yet. Ask instructors to add it under My Courses.</p>
  </Modal>
</template>
