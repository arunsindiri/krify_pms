// Flat fixture for the generic DataGrid scenario of the preview (development
// only). Hierarchical and grouped scenarios use the work-items TaskGrid.

export const FLAT_COLUMNS = [
  {
    id: 'name',
    header: 'Name',
    accessor: (p) => p.name,
    width: 220,
    sortable: true,
    pinned: true,
  },
  {
    id: 'email',
    header: 'Email',
    accessor: (p) => p.email,
    width: 260,
    sortable: true,
  },
  {
    id: 'role',
    header: 'Role',
    accessor: (p) => p.role,
    width: 160,
    sortable: true,
  },
  {
    id: 'age',
    header: 'Age',
    accessor: (p) => p.age,
    width: 90,
    sortable: true,
    align: 'end',
  },
]

const ROLES = ['Designer', 'Engineer', 'Manager', 'Analyst']

/** Deterministic flat people list. */
export function buildFlatPeople(count = 12) {
  return Array.from({ length: count }, (_, index) => ({
    id: `p-${index + 1}`,
    name: `Person ${index + 1}`,
    email: `person${index + 1}@example.test`,
    role: ROLES[index % ROLES.length],
    age: 20 + ((index * 7) % 40),
  }))
}

export function flatRows(people, sorting) {
  const sorted = sorting
    ? [...people].sort((a, b) => {
        const column = FLAT_COLUMNS.find((c) => c.id === sorting.columnId)
        const x = column.accessor(a)
        const y = column.accessor(b)
        const result =
          typeof x === 'number' ? x - y : String(x).localeCompare(String(y))
        return sorting.direction === 'desc' ? -result : result
      })
    : people
  return sorted.map((person) => ({ id: person.id, data: person }))
}
