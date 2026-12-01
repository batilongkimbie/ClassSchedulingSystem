import assert from 'node:assert/strict'
import { createPinia, setActivePinia } from 'pinia'
import { useScheduleStore } from '../src/stores/schedule.js'
import * as seed from '../src/data/mockData.js'

const roomName = (id) => seed.rooms.find((room) => room.id === id).name
const facultyName = (id) => seed.faculty.find((person) => person.id === id).name
const reservationById = (id) => seed.reservations.find((reservation) => reservation.id === id)

for (const reservation of seed.reservations.filter((item) => item.status === 'Approved')) {
  assert.ok(seed.notifications.some((notification) =>
    notification.facultyId === reservation.instructorId
    && notification.text === `Your reservation for ${roomName(reservation.roomId)} was approved.`
  ), `Missing approval notice for ${reservation.id}`)
}

const pending = reservationById('res4')
assert.ok(seed.notifications.some((notification) =>
  notification.facultyId === pending.deanId
  && notification.text === `${facultyName(pending.instructorId)} requested ${roomName(pending.roomId)}.`
))

const cancellation = reservationById('res3')
assert.ok(seed.notifications.some((notification) =>
  notification.facultyId === cancellation.deanId
  && notification.text === `${facultyName(cancellation.instructorId)} asked to cancel the approved reservation of ${roomName(cancellation.roomId)} on ${cancellation.date}.`
))

const storage = {}
globalThis.localStorage = {
  getItem: (key) => storage[key] ?? null,
  setItem: (key, value) => { storage[key] = value },
  removeItem: (key) => { delete storage[key] },
}
storage.css_schedule_v3 = JSON.stringify({
  classCourses: seed.classCourses,
  assignments: seed.assignments,
  reservations: seed.reservations,
  facultyCourses: seed.facultyCourses,
  courseSelectionSeedVersion: 2,
  notificationSeedVersion: 0,
  notifications: [
    { id: 'n1', facultyId: 'f13', text: 'FIt Instructor requested the Network Lab.', at: new Date().toISOString(), read: false },
    { id: 'n2', facultyId: 'f14', text: 'SIt Instructor requested Comlab 2.', at: new Date().toISOString(), read: false },
    { id: 'n3', facultyId: 'f13', text: 'SFt Instructor asked to cancel her approved reservation of AB 3-3.', at: new Date().toISOString(), read: true },
    { id: 'n4', facultyId: 'f14', text: 'Your reservation for Room 103 was approved.', at: new Date().toISOString(), read: true },
    { id: 'custom', facultyId: 'f1', text: 'Keep this existing notification.', at: new Date().toISOString(), read: false },
  ],
})
setActivePinia(createPinia())
const store = useScheduleStore()
const refreshedCancellation = store.notifications.find((notification) => notification.id === 'n3')
assert.equal(refreshedCancellation.text, seed.notifications.find((notification) => notification.id === 'n3').text)
assert.equal(refreshedCancellation.facultyId, cancellation.deanId)
assert.equal(refreshedCancellation.read, true)
assert.ok(store.notifications.some((notification) => notification.id === 'custom'))
assert.ok(store.notifications.some((notification) => notification.id === 'n5'))
assert.equal(JSON.parse(storage.css_schedule_v3).notificationSeedVersion, 1)

console.log('PASS seeded reservation notifications and existing-data migration')
