import { Check, Minus } from 'lucide-react'

const GROUP_LABELS = {
  org: 'Organization access',
  space: 'Space access',
  project: 'Project access',
}

/**
 * The permission codes of a role, grouped by scope prefix, with the catalogue
 * descriptions. Read-only: permissions come from the role, not from the user.
 */
function PermissionGroups({ codes, descriptions }) {
  if (codes.length === 0) {
    return (
      <p className="text-sm text-fg-muted">
        This role grants no organization permissions.
      </p>
    )
  }
  const groups = new Map()
  for (const code of codes) {
    const prefix = code.split('.')[0]
    const key = GROUP_LABELS[prefix] ? prefix : 'other'
    groups.set(key, [...(groups.get(key) ?? []), code])
  }
  return (
    <div className="space-y-4">
      {[...groups].map(([key, list]) => (
        <section key={key} aria-label={GROUP_LABELS[key] ?? 'Other access'}>
          <h3 className="mb-2 flex items-center justify-between rounded-lg bg-page px-3 py-2 text-sm font-semibold text-fg">
            {GROUP_LABELS[key] ?? 'Other access'}
            <span className="rounded-full bg-success-subtle px-2 py-0.5 text-xs font-medium text-success">
              {list.length} enabled
            </span>
          </h3>
          <ul className="grid gap-x-6 gap-y-2 px-1 sm:grid-cols-2">
            {list.map((code) => (
              <li key={code} className="flex items-start gap-2 text-sm text-fg">
                <span
                  className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded bg-success text-fg-inverse"
                  aria-hidden="true"
                >
                  <Check className="size-3" />
                </span>
                <span>
                  {descriptions.get(code) ?? code}
                  <span className="block font-mono text-xs text-fg-muted">
                    {code}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <p className="flex items-center gap-2 text-xs text-fg-muted">
        <Minus className="size-3" aria-hidden="true" /> Permissions not listed
        are not granted by this role.
      </p>
    </div>
  )
}

export default PermissionGroups
