<script setup>
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'

const props = defineProps({
  modelValue: { default: null },
  options: { type: Array, default: () => [] },
  ariaLabel: { type: String, default: '' },
  placeholder: { type: String, default: '' },
  emptyMessage: { type: String, default: '' },
  disabled: Boolean,
  size: { type: String, default: 'default' },
  variant: { type: String, default: 'pill' },
  error: { type: String, default: '' },
})
const emit = defineEmits(['update:modelValue', 'change'])

const instance = getCurrentInstance()
const listboxId = `base-dropdown-${instance?.uid || 'instance'}`
const root = ref(null), trigger = ref(null), panel = ref(null)
const optionElements = ref([])
const menuOpen = ref(false), activeIndex = ref(-1), panelStyle = ref({})
let typeaheadBuffer = '', typeaheadTimer = null

const optionGroups = computed(() => {
  const groups = []
  for (const entry of props.options) {
    if (Array.isArray(entry.options)) {
      groups.push({ label: entry.label || '', options: entry.options })
      continue
    }
    const label = entry.group || ''
    const last = groups[groups.length - 1]
    if (last && last.label === label) last.options.push(entry)
    else groups.push({ label, options: [entry] })
  }
  return groups
})
const flatOptions = computed(() => optionGroups.value.flatMap((group) => group.options))
const selectedOption = computed(() => flatOptions.value.find((option) => Object.is(option.value, props.modelValue)))
const selectedLabel = computed(() => selectedOption.value?.label ?? props.placeholder)
const placeholderSelected = computed(() => !!props.placeholder && (props.modelValue === '' || props.modelValue === null || props.modelValue === undefined))
const selectedTitle = computed(() => selectedOption.value?.title || selectedLabel.value || undefined)
const estimatedPanelHeight = computed(() => Math.min(280, Math.max(44, flatOptions.value.length * 46 + optionGroups.value.filter((group) => group.label).length * 24 + 12)))

function isDisabled(option) {
  return props.disabled || !!option.disabled
}
function findEnabledIndex(start, direction = 1) {
  const options = flatOptions.value
  if (!options.length) return -1
  for (let offset = 0; offset < options.length; offset++) {
    const index = (start + direction * offset + options.length * 2) % options.length
    if (!isDisabled(options[index])) return index
  }
  return -1
}
function selectedIndex() {
  return flatOptions.value.findIndex((option) => Object.is(option.value, props.modelValue))
}
function focusOption(index) {
  if (index < 0) return
  activeIndex.value = index
  nextTick(() => {
    const element = optionElements.value[index]
    if (!element) return
    element.focus()
    if (typeof element.scrollIntoView === 'function') element.scrollIntoView({ block: 'nearest' })
  })
}
function updatePanelPosition() {
  if (!menuOpen.value || !trigger.value || typeof window === 'undefined') return
  const rect = trigger.value.getBoundingClientRect()
  const gutter = 8, gap = 6
  const viewportWidth = document.documentElement.clientWidth
  const viewportHeight = window.innerHeight
  const width = Math.min(Math.max(rect.width, Math.min(160, viewportWidth - gutter * 2)), viewportWidth - gutter * 2)
  const below = Math.max(0, viewportHeight - rect.bottom - gap - gutter)
  const above = Math.max(0, rect.top - gap - gutter)
  const openAbove = below < Math.min(estimatedPanelHeight.value, 160) && above > below
  const height = Math.min(estimatedPanelHeight.value, openAbove ? above : below)
  const top = openAbove ? rect.top - height - gap : rect.bottom + gap
  const left = Math.max(gutter, Math.min(rect.left, viewportWidth - width - gutter))
  panelStyle.value = { top: `${top}px`, left: `${left}px`, width: `${width}px`, maxHeight: `${height}px` }
}
function openMenu(startIndex) {
  if (props.disabled) return
  const selected = selectedIndex()
  const start = startIndex ?? (selected >= 0 ? selected : 0)
  activeIndex.value = findEnabledIndex(start)
  menuOpen.value = true
  nextTick(() => {
    updatePanelPosition()
    if (activeIndex.value >= 0) focusOption(activeIndex.value)
  })
}
function closeMenu(restoreFocus = false) {
  menuOpen.value = false
  if (restoreFocus) nextTick(() => trigger.value?.focus())
}
function moveActive(direction) {
  const start = activeIndex.value < 0 ? (direction > 0 ? 0 : flatOptions.value.length - 1) : activeIndex.value + direction
  const index = findEnabledIndex(start, direction)
  if (index >= 0) focusOption(index)
}
function selectOption(option) {
  if (!option || isDisabled(option)) return
  emit('update:modelValue', option.value)
  emit('change', option.value, option)
  closeMenu(true)
}
function optionIndex(option) {
  return flatOptions.value.indexOf(option)
}
function setOptionRef(element, index) {
  optionElements.value[index] = element
}
function optionBadges(option) {
  if (Array.isArray(option.badges)) return option.badges
  return option.badge ? [typeof option.badge === 'string' ? { label: option.badge } : option.badge] : []
}
function badgeClass(badge) {
  return `base-dropdown-badge--${badge.tone || 'muted'}`
}
function setTypeahead(key) {
  typeaheadBuffer += key.toLocaleLowerCase()
  if (typeaheadTimer) clearTimeout(typeaheadTimer)
  typeaheadTimer = setTimeout(() => { typeaheadBuffer = '' }, 700)
  let index = flatOptions.value.findIndex((option, i) => i > activeIndex.value && !isDisabled(option) && String(option.label).toLocaleLowerCase().startsWith(typeaheadBuffer))
  if (index < 0) index = flatOptions.value.findIndex((option) => !isDisabled(option) && String(option.label).toLocaleLowerCase().startsWith(typeaheadBuffer))
  if (index < 0 && typeaheadBuffer.length > 1) {
    typeaheadBuffer = key.toLocaleLowerCase()
    index = flatOptions.value.findIndex((option) => !isDisabled(option) && String(option.label).toLocaleLowerCase().startsWith(typeaheadBuffer))
  }
  if (index < 0) return
  if (!menuOpen.value) {
    openMenu(index)
    return
  }
  focusOption(index)
}
function handleTriggerKeydown(event) {
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault()
    if (menuOpen.value) moveActive(event.key === 'ArrowDown' ? 1 : -1)
    else openMenu(event.key === 'ArrowUp' ? flatOptions.value.length - 1 : undefined)
  } else if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    if (menuOpen.value) selectOption(flatOptions.value[activeIndex.value])
    else openMenu()
  } else if (event.key === 'Escape' && menuOpen.value) {
    event.preventDefault()
    event.stopPropagation()
    closeMenu(true)
  } else if (event.key.length === 1 && !event.altKey && !event.ctrlKey && !event.metaKey) {
    event.preventDefault()
    setTypeahead(event.key)
  }
}
function handleMenuKeydown(event) {
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault()
    moveActive(event.key === 'ArrowDown' ? 1 : -1)
  } else if (event.key === 'Home' || event.key === 'End') {
    event.preventDefault()
    const start = event.key === 'Home' ? 0 : flatOptions.value.length - 1
    const direction = event.key === 'Home' ? 1 : -1
    const index = findEnabledIndex(start, direction)
    if (index >= 0) focusOption(index)
  } else if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    selectOption(flatOptions.value[activeIndex.value])
  } else if (event.key === 'Escape') {
    event.preventDefault()
    event.stopPropagation()
    closeMenu(true)
  } else if (event.key === 'Tab') {
    closeMenu()
    trigger.value?.focus()
  } else if (event.key.length === 1 && !event.altKey && !event.ctrlKey && !event.metaKey) {
    event.preventDefault()
    setTypeahead(event.key)
  }
}
function handleOutsidePointer(event) {
  if (menuOpen.value && !root.value?.contains(event.target) && !panel.value?.contains(event.target)) closeMenu()
}
function handleViewportChange() {
  if (menuOpen.value) updatePanelPosition()
}

onMounted(() => {
  document.addEventListener('pointerdown', handleOutsidePointer)
  window.addEventListener('resize', handleViewportChange)
  window.addEventListener('scroll', handleViewportChange, true)
})
onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', handleOutsidePointer)
  window.removeEventListener('resize', handleViewportChange)
  window.removeEventListener('scroll', handleViewportChange, true)
  if (typeaheadTimer) clearTimeout(typeaheadTimer)
})
</script>

<template>
  <div ref="root" :class="['base-dropdown', `base-dropdown--${variant}`, `base-dropdown--${size}`, { 'is-disabled': disabled, 'has-error': !!error }]">
    <button
      ref="trigger"
      type="button"
      class="base-dropdown-trigger"
      :class="{ 'is-placeholder': placeholderSelected, 'is-disabled': disabled, 'has-error': !!error, 'is-open': menuOpen }"
      :aria-label="ariaLabel || undefined"
      :aria-haspopup="'listbox'"
      :aria-controls="listboxId"
      :aria-expanded="menuOpen"
      :aria-disabled="disabled || undefined"
      :aria-invalid="error ? 'true' : undefined"
      :disabled="disabled"
      :title="selectedTitle"
      @click="menuOpen ? closeMenu(true) : openMenu()"
      @keydown="handleTriggerKeydown"
    >
      <span class="base-dropdown-trigger-label">{{ selectedLabel }}</span>
      <span class="base-dropdown-chevron" aria-hidden="true"></span>
    </button>
    <Teleport to="body">
      <div
        v-if="menuOpen"
        :id="listboxId"
        ref="panel"
        class="base-dropdown-panel"
        role="listbox"
        :aria-label="ariaLabel || undefined"
        :style="panelStyle"
        @keydown="handleMenuKeydown"
      >
        <div v-for="(group, groupIndex) in optionGroups" :key="`${group.label}-${groupIndex}`" class="base-dropdown-group" role="group" :aria-label="group.label || undefined">
          <div v-if="group.label" class="base-dropdown-group-label">{{ group.label }}</div>
          <button
            v-for="option in group.options"
            :key="optionIndex(option)"
            :ref="(element) => setOptionRef(element, optionIndex(option))"
            type="button"
            role="option"
            class="base-dropdown-option"
            :class="{ 'is-selected': Object.is(modelValue, option.value), 'is-active': activeIndex === optionIndex(option), 'is-placeholder': placeholderSelected && Object.is(modelValue, option.value), 'is-disabled': isDisabled(option) }"
            :aria-selected="Object.is(modelValue, option.value)"
            :aria-disabled="isDisabled(option) || undefined"
            :tabindex="activeIndex === optionIndex(option) && !isDisabled(option) ? 0 : -1"
            :disabled="isDisabled(option)"
            :title="option.title || option.label"
            @focus="activeIndex = optionIndex(option)"
            @mouseenter="!isDisabled(option) && (activeIndex = optionIndex(option))"
            @click="selectOption(option)"
          >
            <span v-if="option.avatar" class="base-dropdown-avatar" aria-hidden="true">{{ option.avatar }}</span>
            <span class="base-dropdown-option-copy">
              <span class="base-dropdown-option-label">{{ option.label }}</span>
              <span v-if="option.description" class="base-dropdown-option-description">{{ option.description }}</span>
              <span v-if="option.warning" class="base-dropdown-option-warning">{{ option.warning }}</span>
            </span>
            <span class="base-dropdown-option-meta">
              <span v-if="option.secondary" class="base-dropdown-option-secondary">{{ option.secondary }}</span>
              <span v-for="(badge, badgeIndex) in optionBadges(option)" :key="badgeIndex" :class="['base-dropdown-badge', badgeClass(badge)]">{{ badge.label || badge }}</span>
              <span v-if="Object.is(modelValue, option.value)" class="base-dropdown-check" aria-hidden="true">✓</span>
            </span>
          </button>
        </div>
        <p v-if="!flatOptions.length && emptyMessage" class="base-dropdown-empty">{{ emptyMessage }}</p>
      </div>
    </Teleport>
    <span v-if="error" class="base-dropdown-error" aria-live="polite">{{ error }}</span>
  </div>
</template>

<style scoped>
.base-dropdown {
  position: relative;
  display: inline-block;
  width: max-content;
  min-width: 150px;
  max-width: min(280px, 100%);
  vertical-align: middle;
}

.base-dropdown--field {
  display: block;
  width: 100%;
  min-width: 0;
  max-width: none;
}

.base-dropdown-trigger {
  box-sizing: border-box;
  display: flex;
  width: 100%;
  min-width: 0;
  height: 40px;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  border: 1px solid #cfe3d8;
  border-radius: 999px;
  background-color: #fff;
  padding: 0 16px 0 18px;
  color: var(--green-700);
  font: inherit;
  font-size: 14px;
  font-weight: 500;
  text-align: left;
  transition: background-color 150ms ease, border-color 150ms ease, box-shadow 150ms ease;
}

.base-dropdown--field .base-dropdown-trigger {
  width: 100%;
  max-width: none;
  border-color: var(--border);
  border-radius: 10px;
  background-color: var(--input-bg);
}

.base-dropdown--compact .base-dropdown-trigger {
  height: 34px;
  padding: 0 16px 0 12px;
  font-size: 13px;
}

.base-dropdown-trigger:hover:not(:disabled) {
  background-color: var(--mint-100);
}

.base-dropdown--field .base-dropdown-trigger:hover:not(:disabled) {
  background-color: var(--mint-100);
}

.base-dropdown-trigger:focus-visible {
  border-color: var(--green-700);
  outline: none;
  box-shadow: 0 0 0 3px rgba(20, 83, 45, 0.18);
}

.base-dropdown-trigger.has-error {
  border-color: #dc2626;
}

.base-dropdown-trigger.is-disabled {
  border-color: var(--border);
  background-color: #f2f6f4;
  color: var(--muted);
  cursor: not-allowed;
}

.base-dropdown-trigger-label {
  min-width: 0;
  flex: 1 1 auto;
  overflow: hidden;
  text-overflow: ellipsis;
  text-align: left;
  white-space: nowrap;
}

.base-dropdown-trigger-label.is-placeholder,
.base-dropdown-trigger.is-placeholder {
  color: var(--muted);
}

.base-dropdown-chevron {
  width: 14px;
  height: 14px;
  flex: 0 0 14px;
  margin-left: auto;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='14' viewBox='0 0 14 14'%3E%3Cpath d='m2 5 5 5 5-5' fill='none' stroke='%2314532d' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5'/%3E%3C/svg%3E");
  background-position: center;
  background-repeat: no-repeat;
  background-size: 14px 14px;
  transition: transform 150ms ease;
  transform-origin: center;
}

.base-dropdown-trigger.is-open .base-dropdown-chevron {
  transform: rotate(180deg);
}

.base-dropdown-trigger.is-disabled .base-dropdown-chevron {
  opacity: 0.5;
}

.base-dropdown-panel {
  position: fixed;
  z-index: 10000;
  box-sizing: border-box;
  display: grid;
  align-content: start;
  gap: 6px;
  overflow-x: hidden;
  overflow-y: auto;
  border: 1px solid var(--border);
  border-radius: 14px;
  background: #fff;
  padding: 6px;
  box-shadow: 0 8px 24px rgba(16, 24, 40, 0.12);
  min-width: min(160px, calc(100vw - 16px));
  scrollbar-color: #cfe3d8 #f4f7f5;
  scrollbar-width: thin;
}

.base-dropdown-panel::-webkit-scrollbar {
  width: 7px;
}

.base-dropdown-panel::-webkit-scrollbar-track {
  background: #f4f7f5;
  border-radius: 999px;
}

.base-dropdown-panel::-webkit-scrollbar-thumb {
  border-radius: 999px;
  background: #cfe3d8;
}

.base-dropdown-group {
  display: grid;
  gap: 6px;
}

.base-dropdown-group-label {
  padding: 6px 10px 2px;
  color: var(--muted);
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.base-dropdown-option {
  box-sizing: border-box;
  display: flex;
  min-height: 40px;
  width: 100%;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  border: 0;
  border-radius: 9px;
  background: #fff;
  padding: 8px 10px;
  color: #374151;
  font: inherit;
  font-size: 14px;
  text-align: left;
  cursor: pointer;
  transition: background-color 150ms ease, color 150ms ease;
}

.base-dropdown-option:hover,
.base-dropdown-option.is-active {
  background: var(--mint-100);
  color: var(--green-700);
}

.base-dropdown-option.is-selected {
  background: var(--mint-100);
  color: var(--green-700);
  font-weight: 700;
}

.base-dropdown-option:focus-visible {
  outline: 2px solid rgba(20, 83, 45, 0.35);
  outline-offset: -2px;
}

.base-dropdown-option.is-disabled {
  background: #f2f6f4;
  color: var(--muted);
  cursor: not-allowed;
}

.base-dropdown-option-copy,
.base-dropdown-option-meta {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 8px;
}

.base-dropdown-avatar {
  display: grid;
  width: 30px;
  height: 30px;
  flex: 0 0 30px;
  place-items: center;
  border-radius: 50%;
  background: var(--green-700);
  color: #fff;
  font-size: 10px;
  font-weight: 600;
}

.base-dropdown-option-copy {
  flex: 1 1 auto;
  flex-direction: column;
  align-items: flex-start;
}

.base-dropdown-option-label,
.base-dropdown-option-description,
.base-dropdown-option-secondary {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.base-dropdown-option-warning {
  max-width: 100%;
  overflow: hidden;
  color: #b45309;
  font-size: 11px;
  font-weight: 400;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.base-dropdown-option-label {
  max-width: 100%;
}

.base-dropdown-option-description,
.base-dropdown-option-secondary {
  color: var(--muted);
  font-size: 11px;
  font-weight: 400;
}

.base-dropdown-option-meta {
  flex: 0 1 auto;
}

.base-dropdown-option-secondary {
  max-width: 180px;
}

.base-dropdown-badge {
  flex: 0 0 auto;
  border-radius: 999px;
  background: #f3f4f6;
  padding: 2px 7px;
  color: #4b5563;
  font-size: 10px;
  font-weight: 600;
  white-space: nowrap;
}

.base-dropdown-badge--green {
  background: #dcfce7;
  color: #166534;
}

.base-dropdown-badge--amber {
  background: #fef3c7;
  color: #92400e;
}

.base-dropdown-badge--muted {
  background: #f3f4f6;
  color: #4b5563;
}

.base-dropdown-check {
  flex: 0 0 auto;
  color: var(--green-700);
  font-size: 14px;
  font-weight: 700;
}

.base-dropdown-empty {
  margin: 0;
  padding: 10px;
  color: var(--muted);
  font-size: 13px;
}

.base-dropdown-error {
  display: block;
  margin-top: 4px;
  color: #dc2626;
  font-size: 12px;
}
</style>
