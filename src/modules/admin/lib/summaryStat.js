/**
 * Adapts the workspace summary (useWorkspaceSummary) to the query-like object
 * StatCard shows: `{ isPending, isError, refetch, data: { count, capped } }`.
 */
export function summaryStat(query, pick) {
  return {
    isPending: query.isPending,
    isError: query.isError,
    refetch: query.refetch,
    data: query.summary
      ? { count: pick(query.summary), capped: query.summary.capped }
      : undefined,
  }
}
