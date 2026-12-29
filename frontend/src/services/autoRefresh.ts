export const AUTO_REFRESH_INTERVAL_MS = 30_000;

export function startAutoRefresh(
  refresh: () => void
): () => void {
  const timer = setInterval(
    refresh,
    AUTO_REFRESH_INTERVAL_MS
  );

  return () => {
    clearInterval(timer);
  };
}
