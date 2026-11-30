<script setup>
import { ref, computed, watch } from 'vue'
import Modal from '../ui/Modal.vue'
import BaseDropdown from '../ui/BaseDropdown.vue'
import { useAuthStore } from '../../stores/auth'
import { useScheduleStore } from '../../stores/schedule'
import { by } from '../../data/mockData'
const props = defineProps({ open: Boolean, ccId: String })
const emit = defineEmits(['close', 'pick'])
const auth = useAuthStore(), store = useScheduleStore()
const classType = ref(''), selectedRoomId = ref('')
watch(() => props.open, (v) => { if (v) { classType.value = ''; selectedRoomId.value = '' } })
const cc = computed(() => store.classCourses.find((c) => c.id === props.ccId))
const set = computed(() => cc.value && by.classSet(cc.value.classSetId))
const eligible = computed(() => (classType.value ? store.roomsForProgram(auth.user.programId, classType.value) : []))
// Recommend the eligible room that fits the class size with the least spare seats.
const recommended = computed(() => [...eligible.value].filter((r) => r.capacity >= set.value.size).sort((a, b) => a.capacity - b.capacity || (a.category === 'exclusive' ? -1 : 1))[0]?.id)
const booked = (id) => store.assignments.filter((a) => a.roomId === id).length
const roomOptions = computed(() => eligible.value.map((r) => ({
  value: r.id,
  label: r.name,
  description: `${r.type} · ${r.category}${r.category === 'exclusive' ? ' available to your program' : ''}`,
  secondary: `Capacity ${r.capacity} · ${booked(r.id)} weekly class${booked(r.id) === 1 ? '' : 'es'}`,
  badges: [
    ...(r.id === recommended.value ? [{ label: 'Recommended', tone: 'amber' }] : []),
    { label: 'Eligible', tone: 'green' },
  ],
  ...(r.capacity < set.value.size ? { warning: `Seats fewer than the ${set.value.size} students in this class set.` } : {}),
})))
</script>
<template>
  <Modal :open="open" :z="60" size="lg" title="Assign Room" :subtitle="set ? `${by.course(cc.courseId).code} for ${set.name} (${set.size} students)` : ''" @close="emit('close')">
    <p class="text-sm font-medium text-slate-700">1. Class type</p>
    <div class="mt-2 grid gap-2 sm:grid-cols-2">
      <label v-for="t in ['discussion', 'laboratory']" :key="t" :class="['flex cursor-pointer items-start gap-3 rounded-lg border p-3 text-sm', classType === t ? 'border-emerald-600 bg-emerald-50' : 'border-slate-300 hover:bg-slate-50']">
        <input v-model="classType" type="radio" :value="t" class="mt-0.5 accent-emerald-700" />
        <span><span class="block font-medium capitalize">{{ t }}</span><span class="text-xs text-slate-500">{{ t === 'discussion' ? 'Your program’s classrooms and public classrooms' : 'Your program’s laboratories only' }}</span></span>
      </label>
    </div>

    <template v-if="classType">
      <p class="mt-5 text-sm font-medium text-slate-700">2. Choose a room</p>
      <BaseDropdown
        v-model="selectedRoomId"
        :options="roomOptions"
        placeholder="2. Choose a room"
        variant="field"
        class="mt-2"
        aria-label="Choose a room"
        @change="emit('pick', { roomId: $event, classType })"
      />
      <p class="mt-1.5 text-xs text-slate-500">Schedule conflicts are checked when you set the class days and times.</p>
    </template>
    <p v-else class="mt-5 rounded-lg border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">Choose a class type to see the rooms you can use.</p>
    <template #footer><button class="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50" @click="emit('close')">Cancel</button></template>
  </Modal>
</template>
