<script setup>
import { ref, computed } from 'vue'
import BaseDropdown from '../../components/ui/BaseDropdown.vue'
import StatusBadge from '../../components/ui/StatusBadge.vue'
import EmptyState from '../../components/ui/EmptyState.vue'
import Icon from '../../components/ui/Icon.vue'
import AddClassModal from '../../components/schedule/AddClassModal.vue'
import CourseAssignModal from '../../components/schedule/CourseAssignModal.vue'
import ReviewScheduleModal from '../../components/schedule/ReviewScheduleModal.vue'
import ConfirmModal from '../../components/ui/ConfirmModal.vue'
import { useAuthStore } from '../../stores/auth'
import { useScheduleStore } from '../../stores/schedule'
import { useToast } from '../../composables/useToast'
import { by, classSets } from '../../data/mockData'
import { DAYS, fmtTime } from '../../utils/time'
const auth = useAuthStore(), store = useScheduleStore(), toast = useToast()
const showAdd = ref(false), addClassSetId = ref(''), activeCc = ref(null), reviewSet = ref(null), deleteSet = ref(null), filterYear = ref(null), q = ref('')
const mySets = computed(() => classSets.filter((s) => s.programId === auth.user.programId))
const addedAt = (course) => Date.parse(course.createdAt || '') || 0
const yearOptions = computed(() => [
  { value: null, label: 'All years' },
  ...[...new Set(mySets.value.map((s) => s.year).filter(Number.isInteger))]
    .sort((a, b) => a - b)
    .map((year) => {
      const remainder = year % 100
      const suffix = remainder >= 11 && remainder <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' }[year % 10] || 'th')
      return { value: year, label: `${year}${suffix} Year` }
    }),
])
const selectedYearLabel = computed(() => yearOptions.value.find((option) => option.value === filterYear.value)?.label || 'All years')
const groups = computed(() => mySets.value
  .filter((s) => (filterYear.value === null || s.year === filterYear.value) && s.name.toLowerCase().includes(q.value.trim().toLowerCase()))
  .map((set) => {
    const items = store.classCourses
      .filter((course) => course.classSetId === set.id)
      .sort((a, b) => addedAt(b) - addedAt(a))
    return {
      set,
      items,
      total: items.length,
      latestAddedAt: items.reduce((latest, course) => Math.max(latest, addedAt(course)), 0),
    }
  })
  .filter((group) => group.total)
  .sort((a, b) => b.latestAddedAt - a.latestAddedAt
    || a.set.year - b.set.year
    || a.set.name.localeCompare(b.set.name, undefined, { numeric: true, sensitivity: 'base' })))
const done = (set) => store.classCourses.filter((c) => c.classSetId === set.id && store.ccStatus(c) === 'Complete').length
const roomText = (cc) => store.ccAssignments(cc.id).map((a) => `${by.room(a.roomId).name} (${a.days.map((d) => DAYS[d].slice(0, 3)).join('/')} ${fmtTime(a.start)}–${fmtTime(a.end)})`)
const field = 'rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/25'
const openAddClass = () => { addClassSetId.value = ''; showAdd.value = true }
const editClass = (classSetId) => { addClassSetId.value = classSetId; showAdd.value = true }
const closeAddClass = () => { showAdd.value = false; addClassSetId.value = '' }
const deleteSetName = computed(() => deleteSet.value ? by.classSet(deleteSet.value)?.name : '')
const deleteSetCourses = computed(() => deleteSet.value ? store.classCourses.filter((c) => c.classSetId === deleteSet.value).length : 0)
const deleteSetAssignments = computed(() => deleteSet.value ? store.assignments.filter((a) => store.classCourses.some((c) => c.id === a.ccId && c.classSetId === deleteSet.value)).length : 0)
const confirmDeleteSchedule = () => {
  if (!deleteSet.value) return
  const setName = deleteSetName.value
  const result = store.removeClassSetSchedule(deleteSet.value)
  deleteSet.value = null
  toast.success(`Schedule deleted for ${setName}. ${result.courseCount} course${result.courseCount === 1 ? '' : 's'} and ${result.assignmentCount} room assignment${result.assignmentCount === 1 ? '' : 's'} removed.`)
}

</script>
<template>
  <div>
    <div class="flex flex-wrap items-start justify-between gap-3">
      <div><h1 class="text-2xl font-semibold">Create Schedule</h1><p class="mt-1 text-sm text-slate-600">Add courses to a class set, then assign an instructor and room to each one.</p></div>
      <button class="rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800" @click="openAddClass">+ Add Class</button>
    </div>
    <div class="mt-5 flex flex-wrap gap-3">
      <BaseDropdown v-model="filterYear" :options="yearOptions" :aria-label="`Filter by year: ${selectedYearLabel}`" />
      <input v-model="q" type="search" placeholder="Search classes" aria-label="Search classes" :class="[field, 'w-full sm:w-72']" />
    </div>

    <div v-if="groups.length" class="mt-6 space-y-6">
      <section v-for="g in groups" :key="g.set.id" class="course-set-card">
        <div class="course-set-header flex flex-wrap items-center gap-3">
          <h2 class="course-set-title text-lg font-semibold">{{ g.set.name }}</h2>
          <span class="course-set-meta text-sm text-slate-500">{{ g.set.size }} students · {{ done(g.set) }}/{{ g.total }} complete</span>
          <div class="course-progress h-1.5 w-32 overflow-hidden rounded-full bg-slate-200"><div class="course-progress-fill h-full bg-emerald-600" :style="{ width: (done(g.set) / g.total) * 100 + '%' }"></div></div>
          <div class="course-set-actions ml-auto flex items-center gap-2">
            <button class="rounded-lg border border-slate-300 px-3.5 py-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-50" @click="editClass(g.set.id)">Add Courses</button>
            <button class="rounded-lg border border-emerald-700 px-3.5 py-1.5 text-sm font-semibold text-emerald-800 hover:bg-emerald-50" @click="reviewSet = g.set.id">Review</button>
            <button type="button" class="course-delete-button grid h-10 w-10 place-items-center rounded-full text-red-600 hover:bg-red-50" aria-label="Delete class set schedule" title="Delete class set schedule" @click="deleteSet = g.set.id"><Icon name="trash" :size="18" /></button>
          </div>
        </div>
        <div class="course-row-list mt-3">
          <button v-for="cc in g.items" :key="cc.id" type="button" class="course-row" @click="activeCc = cc.id">
            <p class="course-row-code">{{ by.course(cc.courseId).code }}</p>
            <div class="course-row-content">
              <p class="course-row-title">{{ by.course(cc.courseId).title }}</p>
              <dl class="course-row-details">
                <div class="course-row-detail"><dt>Instructor</dt><dd class="course-row-value" :class="cc.instructorId ? 'font-medium text-slate-800' : 'text-amber-700'">{{ cc.instructorId ? by.faculty(cc.instructorId).name : 'Not assigned' }}</dd></div>
                <div class="course-row-detail course-room-detail"><dt>Room</dt><dd class="course-row-value"><template v-if="roomText(cc).length"><span v-for="t in roomText(cc)" :key="t" class="course-room-value font-medium text-slate-800">{{ t }}</span></template><span v-else class="text-amber-700">Not assigned</span></dd></div>
              </dl>
            </div>
            <StatusBadge class="course-row-status" :status="store.ccStatus(cc)" />
          </button>
        </div>
      </section>
    </div>
    <div v-else-if="q.trim() || filterYear !== null" class="mt-6"><EmptyState title="No classes match your search" message="Try a different class name." /></div>
    <div v-else class="mt-6"><EmptyState title="No classes yet" message="Click Add Class to pick a class set and its courses."><button class="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white" @click="openAddClass">+ Add Class</button></EmptyState></div>

    <AddClassModal :open="showAdd" :class-set-id="addClassSetId" @close="closeAddClass" />
    <CourseAssignModal :open="!!activeCc" :cc-id="activeCc" @close="activeCc = null" />
    <ReviewScheduleModal :open="!!reviewSet" :class-set-id="reviewSet" @close="reviewSet = null" />
    <ConfirmModal
      :open="!!deleteSet"
      danger
      confirm-text="Delete"
      :title="`Delete schedule for ${deleteSetName}?`"
      :message="`This will remove ${deleteSetCourses} course${deleteSetCourses === 1 ? '' : 's'} and ${deleteSetAssignments} room assignment${deleteSetAssignments === 1 ? '' : 's'} for this class set. The class set will remain available for a new schedule.`"
      @confirm="confirmDeleteSchedule"
      @cancel="deleteSet = null"
    />
  </div>
</template>

<style scoped>
.course-set-card {
  --course-row-border: #d8e5dd;
  --course-row-shadow: 0 1px 2px rgba(16, 24, 40, 0.05);
  --course-row-shadow-hover: 0 2px 6px rgba(16, 24, 40, 0.08);
  box-sizing: border-box;
  min-width: 0;
  border: 1px solid var(--border);
  border-radius: 20px;
  background: #fff;
  padding: 24px;
}

.course-set-header {
  gap: 8px 12px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--border);
}

.course-set-title {
  color: var(--green-900);
}

.course-set-meta {
  color: var(--muted);
}

.course-progress {
  flex: 0 0 128px;
  background: #e9f0ec;
}

.course-progress-fill {
  border-radius: inherit;
}

.course-set-actions button:last-child {
  min-height: 40px;
  border-color: var(--green-700);
  border-radius: 999px;
  background: #fff;
  color: var(--green-700);
  padding: 8px 14px;
}

.course-set-actions button:last-child:hover {
  background: var(--mint-50);
}

.course-set-actions .course-delete-button {
  min-height: 40px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: #dc2626;
  padding: 0;
}

.course-set-actions .course-delete-button:hover {
  background: #fef2f2;
  color: #b91c1c;
}

.course-row-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.course-row {
  display: grid;
  width: 100%;
  min-height: 80px;
  grid-template-columns: 100px minmax(0, 1fr) auto;
  align-items: center;
  gap: 16px;
  border: 1px solid var(--course-row-border);
  border-radius: 12px;
  background: #fff;
  padding: 14px 18px;
  color: var(--text);
  text-align: left;
  cursor: pointer;
  box-shadow: var(--course-row-shadow);
  transition: border-color 150ms ease, background-color 150ms ease, box-shadow 150ms ease;
}

.course-row:hover {
  border-color: #b7d8c5;
  background: #fff;
  box-shadow: var(--course-row-shadow-hover);
}

.course-row:focus-visible {
  border-color: var(--green-700);
  outline: none;
  box-shadow: 0 0 0 3px rgba(20, 83, 45, 0.18);
}

.course-row-code {
  margin: 0;
  color: var(--green-700);
  font-size: 14px;
  font-weight: 700;
}

.course-row-content {
  min-width: 0;
}

.course-row-title {
  margin: 0;
  color: var(--text);
  font-size: 16px;
  font-weight: 700;
  line-height: 1.4;
}

.course-row-details {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 4px 12px;
  margin: 4px 0 0;
  color: var(--muted);
  font-size: 13px;
  line-height: 1.5;
}

.course-row-detail {
  display: flex;
  min-width: 0;
  flex-wrap: wrap;
  gap: 0 5px;
}

.course-row-detail dt {
  color: var(--muted);
  font-size: 12px;
  font-weight: 600;
}

.course-row-value {
  min-width: 0;
  margin: 0;
  overflow-wrap: anywhere;
}

.course-room-detail::before {
  content: '·';
  margin-right: 12px;
  color: #9ca3af;
}

.course-room-detail dd {
  display: flex;
  min-width: 0;
  flex-wrap: wrap;
  gap: 0 8px;
}

.course-room-value {
  overflow-wrap: anywhere;
}

.course-room-value + .course-room-value::before {
  content: '·';
  margin-right: 8px;
  color: #9ca3af;
}

.course-row-status {
  justify-self: end;
  border: 1px solid transparent;
  box-shadow: none;
}

.course-row-status.bg-emerald-50 {
  border-color: #b7d8c5;
  background: var(--mint-100);
  color: var(--green-700);
}

.course-row-status.bg-amber-50 {
  border-color: #f3d49a;
  background: #fff7e8;
  color: #92400e;
}

@media (max-width: 640px) {
  .course-set-card {
    padding: 16px;
    border-radius: 18px;
  }

  .course-set-actions {
    width: 100%;
    margin-left: 0;
  }

  .course-progress {
    flex-basis: 100px;
  }

  .course-row {
    grid-template-columns: minmax(0, 1fr);
    align-items: start;
    gap: 6px;
    padding: 14px 16px;
  }

  .course-row-status {
    justify-self: start;
  }

  .course-room-detail::before {
    margin-right: 8px;
  }
}
</style>
