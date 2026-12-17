export const LATEST_LIMIT = 5;

export function getVisibleLatest(items = []) {
  const safe = Array.isArray(items) ? items : [];
  return {
    visible: safe,
    total: safe.length,
    hiddenCount: 0
  };
}
