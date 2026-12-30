const MAX_BASE_LENGTH = 80;

export function slugify(name: string): string {
  const slug = name
    // "ı" has no Unicode decomposition, so NFKD alone would drop it.
    .replace(/ı/g, 'i')
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+/, '')
    .slice(0, MAX_BASE_LENGTH)
    .replace(/-+$/, '');
  return slug || 'firma';
}
