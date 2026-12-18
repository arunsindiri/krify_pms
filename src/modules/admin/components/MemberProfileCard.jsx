import { Globe, Mail } from 'lucide-react'
import RoleBadge from '@/modules/admin/components/RoleBadge'
import StatusBadge from '@/modules/admin/components/StatusBadge'
import { displayName } from '@/modules/admin/lib/format'
import { formatDate } from '@/shared/lib/format/date'
import Avatar from '@/shared/ui/Avatar'

/** The member's identity at a glance: avatar, name, status, contact and dates. */
function MemberProfileCard({ user, roleName }) {
  const name = displayName(user)
  return (
    <section
      aria-label="Member profile"
      className="flex flex-wrap items-center justify-between gap-6 rounded-xl border border-border bg-surface p-5 shadow-sm"
    >
      <div className="flex items-center gap-4">
        <Avatar name={name} size="lg" decorative />
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-bold text-fg">{name}</h2>
            <StatusBadge status={user.status} />
          </div>
          <p className="text-sm text-fg-secondary">
            {user.jobTitle || 'No job title'}
          </p>
          <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-fg-secondary">
            <span className="inline-flex items-center gap-1.5">
              <Mail className="size-4 text-fg-muted" aria-hidden="true" />
              {user.email}
            </span>
            {user.timezone && (
              <span className="inline-flex items-center gap-1.5">
                <Globe className="size-4 text-fg-muted" aria-hidden="true" />
                {user.timezone}
              </span>
            )}
          </p>
        </div>
      </div>
      <dl className="flex flex-wrap gap-x-8 gap-y-3 text-sm">
        <div>
          <dt className="text-fg-muted">Role</dt>
          <dd className="mt-0.5">
            <RoleBadge name={roleName} />
          </dd>
        </div>
        <div>
          <dt className="text-fg-muted">Joined on</dt>
          <dd className="mt-0.5 font-semibold text-fg">
            {formatDate(user.createdAt)}
          </dd>
        </div>
        <div>
          <dt className="text-fg-muted">Last updated</dt>
          <dd className="mt-0.5 font-semibold text-fg">
            {formatDate(user.updatedAt)}
          </dd>
        </div>
      </dl>
    </section>
  )
}

export default MemberProfileCard
