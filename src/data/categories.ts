export const categories = [
  { id: 'pizza', label: 'البيتزا', emoji: '🍕' },
  { id: 'western', label: 'الغربي', emoji: '🍔' },
  { id: 'desserts', label: 'الحلويات', emoji: '🍰' },
  { id: 'drinks', label: 'المشروبات', emoji: '🥤' },
] as const;
export type CategoryId = (typeof categories)[number]['id'];
