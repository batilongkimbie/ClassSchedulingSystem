export function getFirstName(name) {
  const trimmed = typeof name === 'string' ? name.trim() : ''
  return trimmed ? trimmed.split(/\s+/)[0] : ''
}
