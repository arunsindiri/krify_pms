/** The status of each node in a run (its last step), for the canvas. */
export function stepStatusByNode(run) {
  const map = new Map()
  for (const step of run?.steps ?? []) map.set(step.nodeId, step.status)
  return map
}
