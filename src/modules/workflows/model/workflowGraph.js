// A workflow is a graph, as in n8n: nodes placed on a canvas and connections
// from a node's output to another node's input. Pure functions that return a
// new workflow and never change the one given.
//
// workflow: { id?, name, active, nodes, connections }
// node: { id, type, name, position: { x, y }, config }
// connection: { id, from, output, to } (output is the id of one of the
//   source node's outputs: 'main', or 'true' / 'false' of an IF, …)
//
// Steps use the data of earlier steps through expressions such as
// {{ $('Task overdue').task.name }}. A node's name is how others refer to it,
// so names are unique and renaming a node updates every reference.
import {
  PROJECT_OWNER,
  dataOf,
  defaultConfig,
  nodeType,
  operatorDef,
  outputsOf,
  visibleFields,
} from '@/modules/workflows/model/nodeCatalog'

export const NAME_MAX = 80
export const NODE_NAME_MAX = 60
export const NODE_WIDTH = 240
const GAP_X = 340 // from one node to the next, left to right
const GAP_Y = 120 // between branches

let counter = 0
/** A short unique id, such as "node_lk2x9a_3". */
export function newId(prefix = 'id') {
  counter += 1
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}_${counter}`
}

/** Height of a node on the canvas: more outputs make it taller. */
export const nodeHeight = (node) =>
  Math.max(72, outputsOf(node).length * 28 + 24)

/** Where a connection meets a node: its input, or one of its outputs. */
export function handlePoint(node, side, outputIndex = 0) {
  const h = nodeHeight(node)
  if (side === 'input')
    return { x: node.position.x, y: node.position.y + h / 2 }
  const n = Math.max(1, outputsOf(node).length)
  return {
    x: node.position.x + NODE_WIDTH,
    y: node.position.y + (h * (outputIndex + 1)) / (n + 1),
  }
}

export const emptyWorkflow = () => ({
  name: '',
  active: false,
  nodes: [],
  connections: [],
})

/** The expression that reads `path` from the node named `nodeName`. */
export const dataToken = (nodeName, path) => `{{ $('${nodeName}').${path} }}`

const REF = /\$\('([^']*)'\)/g
/** The node names a value refers to (strings, arrays and objects). */
export function referencedNames(value, found = new Set()) {
  if (typeof value === 'string') {
    for (const m of value.matchAll(REF)) found.add(m[1])
  } else if (Array.isArray(value)) {
    value.forEach((v) => referencedNames(v, found))
  } else if (value && typeof value === 'object') {
    Object.values(value).forEach((v) => referencedNames(v, found))
  }
  return found
}

function replaceRefs(value, from, to) {
  if (typeof value === 'string')
    return value.split(`$('${from}')`).join(`$('${to}')`)
  if (Array.isArray(value)) return value.map((v) => replaceRefs(v, from, to))
  if (value && typeof value === 'object')
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [k, replaceRefs(v, from, to)]),
    )
  return value
}

const cleanName = (name) =>
  String(name ?? '')
    .replace(/'/g, '’')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, NODE_NAME_MAX)

/** `base`, or "base 2", "base 3"… so no two nodes share a name. */
export function uniqueName(nodes, base, exceptId) {
  const taken = new Set(
    nodes.filter((n) => n.id !== exceptId).map((n) => n.name.toLowerCase()),
  )
  const clean = cleanName(base) || 'Node'
  if (!taken.has(clean.toLowerCase())) return clean
  for (let i = 2; ; i += 1) {
    const name = `${clean} ${i}`
    if (!taken.has(name.toLowerCase())) return name
  }
}

export const nodeById = (workflow, id) =>
  workflow.nodes.find((n) => n.id === id)
export const isTrigger = (node) => Boolean(nodeType(node?.type)?.trigger)
export const incoming = (workflow, id) =>
  workflow.connections.filter((c) => c.to === id)
export const outgoing = (workflow, id) =>
  workflow.connections.filter((c) => c.from === id)

/**
 * The nodes that run before `id` (every node with a path to it), closest
 * first. These are the nodes whose data `id` can use.
 */
export function ancestors(workflow, id) {
  const seen = new Set([id])
  const order = []
  let frontier = [id]
  while (frontier.length) {
    const next = []
    for (const nodeId of frontier) {
      for (const c of incoming(workflow, nodeId)) {
        if (seen.has(c.from)) continue
        seen.add(c.from)
        next.push(c.from)
        const node = nodeById(workflow, c.from)
        if (node) order.push(node)
      }
    }
    frontier = next
  }
  return order
}

/** Every node reachable from `id` (not `id` itself). */
export function descendants(workflow, id) {
  const seen = new Set([id])
  const stack = [id]
  while (stack.length) {
    const nodeId = stack.pop()
    for (const c of outgoing(workflow, nodeId)) {
      if (seen.has(c.to)) continue
      seen.add(c.to)
      stack.push(c.to)
    }
  }
  seen.delete(id)
  return seen
}

/**
 * The data a node can use: for each earlier node that outputs something, its
 * fields. Nodes that only pass data on (IF, Wait…) add nothing of their own.
 */
export function availableData(workflow, id) {
  return ancestors(workflow, id)
    .map((node) => ({ node, fields: dataOf(node) }))
    .filter((group) => group.fields.length)
}

const overlaps = (a, b) =>
  a.x < b.x + NODE_WIDTH + 40 &&
  b.x < a.x + NODE_WIDTH + 40 &&
  a.y < b.y + b.h + 24 &&
  b.y < a.y + a.h + 24

/** `position`, moved down until it does not cover another node. */
export function freeSpot(nodes, position, height = 72, exceptIds = []) {
  const spot = { x: Math.round(position.x), y: Math.round(position.y) }
  const others = nodes
    .filter((n) => !exceptIds.includes(n.id))
    .map((n) => ({ ...n.position, h: nodeHeight(n) }))
  for (let i = 0; i < 50; i += 1) {
    if (!others.some((o) => overlaps({ ...spot, h: height }, o))) break
    spot.y += GAP_Y
  }
  return spot
}

/**
 * A new node of `type`, named uniquely, with its default settings; `preset`
 * may give it another name and settings to start with.
 */
export function createNode(
  workflow,
  type,
  position = { x: 0, y: 0 },
  preset = {},
) {
  const def = nodeType(type)
  const node = {
    id: newId('node'),
    type,
    name: uniqueName(workflow.nodes, preset.name ?? def?.label ?? 'Node'),
    position: { x: 0, y: 0 },
    config: { ...defaultConfig(def), ...preset.config },
  }
  node.position = freeSpot(workflow.nodes, position, nodeHeight(node))
  return node
}

// Fields with `prefill` (the task of a Krify node) start with that data of
// the closest earlier node that has it.
function prefill(workflow, node) {
  const def = nodeType(node.type)
  const config = { ...node.config }
  for (const field of def?.fields ?? []) {
    if (!field.prefill || config[field.key]) continue
    const source = ancestors(workflow, node.id).find((n) =>
      dataOf(n).some((d) => d.path === field.prefill),
    )
    if (source) config[field.key] = dataToken(source.name, field.prefill)
  }
  return { ...node, config }
}

/** Whether `from` (its output `output`) may connect to `to`. */
export function canConnect(workflow, from, output, to) {
  if (!from || !to || from === to) return false
  const target = nodeById(workflow, to)
  const source = nodeById(workflow, from)
  if (!target || !source || isTrigger(target)) return false
  if (!outputsOf(source).some((o) => o.id === output)) return false
  return !workflow.connections.some(
    (c) => c.from === from && c.output === output && c.to === to,
  )
}

export function connect(workflow, from, output, to) {
  if (!canConnect(workflow, from, output, to)) return workflow
  return {
    ...workflow,
    connections: [
      ...workflow.connections,
      { id: newId('conn'), from, output, to },
    ],
  }
}

export const removeConnection = (workflow, id) => ({
  ...workflow,
  connections: workflow.connections.filter((c) => c.id !== id),
})

/**
 * Adds a node of `type`:
 * - `from` + `output`: after that output of a node (to its right)
 * - `edgeId`: in the middle of that connection (the nodes after it move right)
 * - `position`: where it goes when it is not connected (or was dropped)
 * @returns {{ workflow: object, nodeId: string }}
 */
export function addNode(
  workflow,
  type,
  { from, output, edgeId, position, preset } = {},
) {
  const edge = edgeId && workflow.connections.find((c) => c.id === edgeId)
  let next = workflow
  let place = position
  const def = nodeType(type)
  if (edge) {
    const a = nodeById(workflow, edge.from)
    const b = nodeById(workflow, edge.to)
    place = { x: b.position.x, y: b.position.y }
    // make room: the target and everything after it move one step right
    const shift = new Set([b.id, ...descendants(workflow, b.id)])
    shift.delete(a.id)
    for (const ancestor of ancestors(workflow, a.id)) shift.delete(ancestor.id)
    next = {
      ...removeConnection(workflow, edge.id),
      nodes: workflow.nodes.map((n) =>
        shift.has(n.id)
          ? { ...n, position: { ...n.position, x: n.position.x + GAP_X } }
          : n,
      ),
    }
  } else if (from && !place) {
    const source = nodeById(workflow, from)
    const outputs = outputsOf(source)
    const index = Math.max(
      0,
      outputs.findIndex((o) => o.id === output),
    )
    const spread = (index - (outputs.length - 1) / 2) * GAP_Y
    place = {
      x: source.position.x + GAP_X,
      y: source.position.y + spread,
    }
  }
  let node = createNode(next, type, place ?? { x: 0, y: 0 }, preset)
  if (edge) node.position = { ...place } // the gap was made for it
  next = { ...next, nodes: [...next.nodes, node] }
  if (edge) {
    next = connect(next, edge.from, edge.output, node.id)
    const firstOutput = def?.outputs(node.config)[0]?.id
    if (firstOutput) next = connect(next, node.id, firstOutput, edge.to)
  } else if (from) {
    next = connect(next, from, output, node.id)
  }
  node = prefill(next, node)
  next = {
    ...next,
    nodes: next.nodes.map((n) => (n.id === node.id ? node : n)),
  }
  return { workflow: next, nodeId: node.id }
}

/** Removes a node and its connections. */
export const removeNode = (workflow, id) => ({
  ...workflow,
  nodes: workflow.nodes.filter((n) => n.id !== id),
  connections: workflow.connections.filter((c) => c.from !== id && c.to !== id),
})

/** A copy of the node below it, not connected. */
export function duplicateNode(workflow, id) {
  const node = nodeById(workflow, id)
  if (!node) return { workflow, nodeId: null }
  const copy = {
    ...JSON.parse(JSON.stringify(node)),
    id: newId('node'),
    name: uniqueName(workflow.nodes, node.name),
  }
  copy.position = freeSpot(
    workflow.nodes,
    { x: node.position.x + 40, y: node.position.y + GAP_Y },
    nodeHeight(copy),
  )
  return {
    workflow: { ...workflow, nodes: [...workflow.nodes, copy] },
    nodeId: copy.id,
  }
}

export const moveNode = (workflow, id, position) => ({
  ...workflow,
  nodes: workflow.nodes.map((n) =>
    n.id === id
      ? {
          ...n,
          position: { x: Math.round(position.x), y: Math.round(position.y) },
        }
      : n,
  ),
})

/**
 * Changes a node's settings. Connections from outputs the node no longer has
 * (a Switch path that was removed) are dropped.
 */
export function updateConfig(workflow, id, config) {
  const nodes = workflow.nodes.map((n) => (n.id === id ? { ...n, config } : n))
  const node = nodes.find((n) => n.id === id)
  const outputs = new Set(outputsOf(node).map((o) => o.id))
  return {
    ...workflow,
    nodes,
    connections: workflow.connections.filter(
      (c) => c.from !== id || outputs.has(c.output),
    ),
  }
}

/**
 * Renames a node and updates the expressions that refer to it.
 * @returns {{ workflow: object, error?: string }}
 */
export function renameNode(workflow, id, name) {
  const node = nodeById(workflow, id)
  const clean = cleanName(name)
  if (!node) return { workflow }
  if (!clean) return { workflow, error: 'Give the node a name.' }
  if (
    workflow.nodes.some(
      (n) => n.id !== id && n.name.toLowerCase() === clean.toLowerCase(),
    )
  )
    return { workflow, error: 'Another node already has this name.' }
  if (clean === node.name) return { workflow }
  return {
    workflow: {
      ...workflow,
      nodes: workflow.nodes.map((n) => ({
        ...n,
        name: n.id === id ? clean : n.name,
        config: replaceRefs(n.config, node.name, clean),
      })),
    },
  }
}

/**
 * Lines the nodes up from left to right: each node one column after the
 * nodes before it, branches stacked. Triggers (and other nodes with nothing
 * before them) start the columns.
 */
export function tidyUp(workflow) {
  const { nodes } = workflow
  if (!nodes.length) return workflow
  const depth = new Map()
  const roots = nodes.filter((n) => !incoming(workflow, n.id).length)
  const queue = (roots.length ? roots : [nodes[0]]).map((n) => n.id)
  queue.forEach((id) => depth.set(id, 0))
  // breadth first, so a loop back to an earlier node does not push it on
  while (queue.length) {
    const id = queue.shift()
    const outputs = outputsOf(nodeById(workflow, id))
    const order = (c) => outputs.findIndex((o) => o.id === c.output)
    for (const c of [...outgoing(workflow, id)].sort(
      (a, b) => order(a) - order(b),
    )) {
      if (depth.has(c.to)) continue
      depth.set(c.to, depth.get(id) + 1)
      queue.push(c.to)
    }
  }
  // nodes not reachable from a root go in a column after the rest
  const last = Math.max(0, ...depth.values()) + 1
  nodes.forEach((n) => {
    if (!depth.has(n.id)) depth.set(n.id, last)
  })
  const columns = new Map()
  for (const id of depth.keys()) {
    const d = depth.get(id)
    if (!columns.has(d)) columns.set(d, [])
    columns.get(d).push(id)
  }
  const position = new Map()
  for (const d of [...columns.keys()].sort((a, b) => a - b)) {
    const ids = columns.get(d)
    // keep children in the order of their parents' places
    const rank = (id) => {
      const parents = incoming(workflow, id)
        .map((c) => position.get(c.from)?.y)
        .filter((y) => y !== undefined)
      return parents.length ? Math.min(...parents) : 0
    }
    ids.sort((a, b) => rank(a) - rank(b))
    const heights = ids.map((id) => nodeHeight(nodeById(workflow, id)))
    const total =
      heights.reduce((sum, h) => sum + h, 0) + (ids.length - 1) * (GAP_Y - 72)
    let y = -total / 2
    ids.forEach((id, i) => {
      position.set(id, { x: d * GAP_X, y: Math.round(y) })
      y += heights[i] + (GAP_Y - 72)
    })
  }
  return {
    ...workflow,
    nodes: nodes.map((n) => ({ ...n, position: position.get(n.id) })),
  }
}

/** The box around every node, or null for an empty workflow. */
export function bounds(nodes) {
  if (!nodes.length) return null
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  for (const n of nodes) {
    minX = Math.min(minX, n.position.x)
    minY = Math.min(minY, n.position.y)
    maxX = Math.max(maxX, n.position.x + NODE_WIDTH)
    maxY = Math.max(maxY, n.position.y + nodeHeight(n))
  }
  return { x: minX, y: minY, width: maxX - minX, height: maxY - minY }
}

const usesData = (value) => String(value ?? '').includes('{{')

const isBlank = (value) =>
  value === undefined || value === null || String(value).trim() === ''

// The list of a project that a field chooses from.
const PROJECT_LISTS = {
  section: 'sections',
  status: 'statuses',
  member: 'members',
  field: 'fields',
}

/** The custom field whose value a `fieldValue` setting holds. */
export const fieldOf = (field, config, projects) =>
  projects
    .find((p) => p.id === config[field.projectField])
    ?.fields?.find((f) => f.id === config[field.fieldKey])

function fieldIssues(field, value, config, projects) {
  const issues = []
  const label = field.label
  if (field.kind === 'conditions') {
    const rows = value ?? []
    if (!rows.length) issues.push('Add at least one condition.')
    rows.forEach((row, i) => {
      const op = operatorDef(row.op)
      if (isBlank(row.left) || !op || (!op.unary && isBlank(row.right)))
        issues.push(`Condition ${i + 1} is not complete.`)
    })
    return issues
  }
  if (field.kind === 'cases') {
    const rows = value ?? []
    if (!rows.length) issues.push('Add at least one path.')
    if (rows.some(isBlank)) issues.push('Every path needs a value to match.')
    return issues
  }
  if (isBlank(value)) {
    if (field.required) issues.push(`${label} is required.`)
    return issues
  }
  if (field.kind === 'number') {
    const n = Number(value)
    if (
      !Number.isFinite(n) ||
      (field.min !== undefined && n < field.min) ||
      (field.max !== undefined && n > field.max)
    )
      issues.push(
        `${label} must be a number${field.max !== undefined ? ` from ${field.min ?? 0} to ${field.max}` : ''}.`,
      )
  }
  if (field.pattern && !field.pattern.test(String(value).trim()))
    issues.push(field.patternMessage)
  // data of an earlier step is checked when the workflow runs
  if (field.offersData && usesData(value)) return issues
  if (field.kind === 'fieldValue' && !usesData(value)) {
    const custom = fieldOf(field, config, projects)
    if (custom?.type === 'number' && !Number.isFinite(Number(value)))
      issues.push(`${label} must be a number.`)
    if (custom?.type === 'dropdown' && !custom.options.includes(value))
      issues.push(`Choose the ${label.toLowerCase()} again.`)
  }
  if (field.kind === 'project' && !projects.some((p) => p.id === value))
    issues.push('This project no longer exists.')
  const isOwner = field.offersOwner && value === PROJECT_OWNER.id
  const listName = PROJECT_LISTS[field.kind]
  if (listName && !isOwner) {
    const project = projects.find((p) => p.id === config[field.projectField])
    const list = project?.[listName]
    if (!list?.some((x) => x.id === value))
      issues.push(`Choose the ${label.toLowerCase()} again.`)
  }
  return issues
}

/**
 * What stops the workflow from being activated.
 * @returns {{ nodes: Record<string, string[]>, workflow: string[], count: number }}
 */
export function validateWorkflow(workflow, projects = []) {
  const nodes = {}
  const general = []
  const add = (id, message) => {
    nodes[id] = [...(nodes[id] ?? []), message]
  }
  const triggers = workflow.nodes.filter(isTrigger)
  if (!triggers.length) general.push('Add a trigger to start the workflow.')
  else if (workflow.nodes.length === triggers.length)
    general.push('Add a step after the trigger.')
  const reachable = new Set()
  for (const t of triggers) {
    reachable.add(t.id)
    descendants(workflow, t.id).forEach((id) => reachable.add(id))
  }
  for (const node of workflow.nodes) {
    const def = nodeType(node.type)
    if (!def) {
      add(node.id, 'This kind of node is not available.')
      continue
    }
    if (!def.trigger && !reachable.has(node.id) && triggers.length)
      add(node.id, 'Not connected to a trigger, so it never runs.')
    for (const field of visibleFields(def, node.config)) {
      fieldIssues(
        field,
        node.config?.[field.key],
        node.config ?? {},
        projects,
      ).forEach((m) => add(node.id, m))
    }
    const before = new Set(ancestors(workflow, node.id).map((n) => n.name))
    for (const name of referencedNames(node.config)) {
      if (!before.has(name))
        add(node.id, `Uses data from “${name}”, which does not run before it.`)
    }
  }
  const count =
    general.length + Object.values(nodes).reduce((s, l) => s + l.length, 0)
  return { nodes, workflow: general, count }
}

/** The trigger nodes of a workflow. */
export const triggersOf = (workflow) => workflow.nodes.filter(isTrigger)

/** The projects a workflow works in: those its nodes are set to. */
export function projectsOfWorkflow(workflow) {
  const ids = new Set()
  for (const node of workflow.nodes) {
    const id = node.config?.projectId
    if (id && !usesData(id)) ids.add(id)
  }
  return [...ids]
}

// Each sort's natural order; `reverse` flips it (a second click on a column).
const SORTERS = {
  modified: (a, b) =>
    String(b.updatedAt ?? b.createdAt).localeCompare(
      String(a.updatedAt ?? a.createdAt),
    ),
  newest: (a, b) => String(b.createdAt).localeCompare(String(a.createdAt)),
  // most recent run first; workflows that never ran go last
  activity: (a, b) => {
    if (!a.lastRunAt && !b.lastRunAt) return 0
    if (!a.lastRunAt) return 1
    if (!b.lastRunAt) return -1
    return String(b.lastRunAt).localeCompare(String(a.lastRunAt))
  },
  name: (a, b) => a.name.localeCompare(b.name),
}

/**
 * Filters and sorts the list page.
 * @param {object[]} workflows
 * @param {{ search?: string, status?: 'all'|'active'|'inactive', owner?: string, projectId?: string, sort?: 'modified'|'newest'|'activity'|'name', reverse?: boolean }} options
 *   `owner` keeps the workflows created by that name; `projectId` those that
 *   work in that project.
 */
export function filterWorkflows(
  workflows,
  {
    search = '',
    status = 'all',
    owner = '',
    projectId = '',
    sort = 'modified',
    reverse = false,
  } = {},
) {
  const q = search.trim().toLowerCase()
  const list = workflows.filter((w) => {
    if (status === 'active' && !w.active) return false
    if (status === 'inactive' && w.active) return false
    if (owner && w.createdBy !== owner) return false
    if (projectId && !projectsOfWorkflow(w).includes(projectId)) return false
    if (!q) return true
    return (
      w.name.toLowerCase().includes(q) ||
      w.nodes.some((n) => n.name.toLowerCase().includes(q))
    )
  })
  const by = SORTERS[sort] ?? SORTERS.modified
  list.sort((a, b) => by(a, b) || a.name.localeCompare(b.name))
  return reverse ? list.reverse() : list
}
