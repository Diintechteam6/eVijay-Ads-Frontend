export const LATEST_LIMIT = 5;

export function getVisibleLatest(items = [], showAll = false, limit = LATEST_LIMIT) {
  const safe = Array.isArray(items) ? items : [];
  const visible = showAll ? safe : safe.slice(0, limit);
  return {
    visible,
    total: safe.length,
    hiddenCount: Math.max(0, safe.length - limit)
  };
}
