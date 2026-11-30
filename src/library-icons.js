export const libraryIcons = [
  { key: 'book', label: 'كتاب', color: '#8b7cf6' },
  { key: 'layers', label: 'طبقات', color: '#6f87ed' },
  { key: 'study', label: 'دراسة', color: '#8b63d2' },
  { key: 'target', label: 'هدف', color: '#e76d80' },
  { key: 'calculator', label: 'آلة حاسبة', color: '#677de5' },
  { key: 'globe', label: 'العالم', color: '#31a58b' },
  { key: 'science', label: 'علوم', color: '#2899a8' },
  { key: 'language', label: 'لغة', color: '#c765ab' },
  { key: 'star', label: 'نجمة', color: '#ca872c' },
  { key: 'puzzle', label: 'أحجية', color: '#b16ee2' },
  { key: 'history', label: 'تاريخ', color: '#bd7952' },
  { key: 'trophy', label: 'كأس', color: '#d58a2d' }
]

export function findLibraryIcon(name) {
  return libraryIcons.find(icon => icon.key === name) || libraryIcons[0]
}
