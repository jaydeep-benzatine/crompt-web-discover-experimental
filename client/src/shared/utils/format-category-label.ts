export function formatCategoryLabel(value: string) {
  if (value === 'all') return 'All'
  return value
    .split('-')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}
