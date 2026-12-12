export function readPreferences(raw: string | null) {
  const favorites = new Set<string>();
  try {
    const value = JSON.parse(raw || '{}');
    if (Array.isArray(value?.favorites)) {
      for (const id of value.favorites) if (typeof id === 'string') favorites.add(id);
    }
    return { favorites, pinned: value?.pinned === true };
  } catch { return { favorites, pinned: false }; }
}

const aliases: Record<string, string> = {
  pricing: 'cotizador cotizar precios propuesta roi',
  dashboard: 'reportes pipeline forecast métricas',
  argumentos: 'objeciones', operativa: 'procesos', wiki: 'documentación',
  playbook: 'guía ventas', demos: 'demostraciones', casos: 'casos de uso',
};
const normalize = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
export function matchesTool(query: string, tool: { id: string; name: string; group: string }) {
  const text = normalize([tool.name, tool.group, aliases[tool.id]].join(' '));
  return normalize(query).trim().split(/\s+/).every(word => text.includes(word));
}
