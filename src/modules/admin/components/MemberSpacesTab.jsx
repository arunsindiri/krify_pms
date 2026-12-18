import { useState } from 'react'
import { Link } from 'react-router'
import {
  useChangeSpaceMemberRole,
  useSpaceRoles,
  useUserSpaces,
} from '@/modules/admin/api/workspaceQueries'
import ChangeRoleDialog from '@/modules/admin/components/ChangeRoleDialog'
import RoleBadge from '@/modules/admin/components/RoleBadge'
import SpaceStatusBadge from '@/modules/admin/components/spaces/SpaceStatusBadge'
import { describeAdminError } from '@/modules/admin/lib/adminErrors'
import Button from '@/shared/ui/Button'
import ErrorState from '@/shared/ui/ErrorState'
import SectionCard from '@/shared/ui/SectionCard'
import Spinner from '@/shared/ui/Spinner'

/**
 * Member details > Spaces: the spaces the user belongs to and their role in
 * each (from the Roles API, space scope). A user who may manage space members
 * can change a role here; adding someone to a space is done on the space.
 *
 * @param {object} props
 * @param {{ id: string, email: string, displayName?: string }} props.user
 * @param {boolean} props.canManage space.members.manage
 */
function MemberSpacesTab({ user, canManage }) {
  const spaces = useUserSpaces(user.id)
  const { roles } = useSpaceRoles()
  const change = useChangeSpaceMemberRole()
  const [target, setTarget] = useState(null)
  const [notice, setNotice] = useState('')
  const roleName = (roleId) => roles.find((r) => r.id === roleId)?.name ?? ''

  if (spaces.isPending) return <Spinner label="Loading spaces" />
  if (spaces.isError) {
    return (
      <ErrorState
        title="Could not load this member's spaces"
        message={describeAdminError(spaces.error).message}
        onRetry={() => spaces.refetch()}
      />
    )
  }
  const { memberships, failed, truncated, checked, complete } = spaces.data
  return (
    <SectionCard title="Assigned spaces">
      {memberships.length === 0 ? (
        <p className="text-sm text-fg-muted">
          {complete
            ? 'This member is not in any space yet.'
            : `No spaces found among the ${checked - failed.length} checked.`}
        </p>
      ) : (
        <ul className="divide-y divide-border">
          {memberships.map(({ space, membership }) => (
            <li
              key={membership.id}
              className="flex flex-wrap items-center gap-3 py-3"
            >
              <Link
                to={`../../spaces/${space.id}`}
                relative="path"
                className="min-w-0 flex-1 truncate font-medium text-fg hover:text-brand hover:underline"
              >
                {space.name}
              </Link>
              {space.status === 'archived' && (
                <SpaceStatusBadge status={space.status} />
              )}
              <RoleBadge name={roleName(membership.roleId)} />
              {canManage && space.status !== 'archived' && (
                <Button
                  size="sm"
                  variant="secondary"
                  aria-label={`Change role in ${space.name}`}
                  onClick={() => setTarget({ user, membership, space })}
                >
                  Change role
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
      {!complete && (
        <div
          role="alert"
          className="mt-3 flex flex-wrap items-center gap-3 rounded-lg border border-warning bg-warning-subtle p-3 text-sm text-fg"
        >
          <p className="min-w-0 flex-1">
            <strong>This list may be incomplete.</strong>{' '}
            {failed.length > 0 &&
              `${failed.length} space(s) could not be checked: ${failed
                .slice(0, 5)
                .map((space) => space.name)
                .join(', ')}${failed.length > 5 ? ', …' : ''}. `}
            {truncated &&
              `Only the first ${checked} spaces were checked; more exist.`}
          </p>
          <Button
            size="sm"
            variant="secondary"
            isLoading={spaces.isFetching}
            onClick={() => spaces.refetch()}
          >
            Check again
          </Button>
        </div>
      )}
      {notice && (
        <p role="status" className="mt-3 text-sm text-fg-secondary">
          {notice}
        </p>
      )}
      <ChangeRoleDialog
        key={`space-role-${target?.membership.id ?? 'closed'}`}
        member={target}
        roles={roles}
        scopeLabel={target ? `${target.space.name} space` : 'Space'}
        isSaving={change.isPending}
        onClose={() => setTarget(null)}
        onSubmit={async (values) => {
          await change.mutateAsync(values)
          setNotice('Role updated.')
        }}
      />
    </SectionCard>
  )
}

export default MemberSpacesTab
