import { usePermissionCatalogue } from '@/modules/admin/api/adminQueries'
import PermissionGroups from '@/modules/admin/components/PermissionGroups'
import SectionCard from '@/shared/ui/SectionCard'
import Spinner from '@/shared/ui/Spinner'

/** What the member's organization role allows (read-only). */
function MemberPermissionsTab({ role }) {
  const catalogue = usePermissionCatalogue()
  return (
    <SectionCard
      title="Permissions"
      description="What this member's organization role allows."
    >
      {catalogue.isPending ? (
        <Spinner size="sm" label="Loading permissions" />
      ) : !role ? (
        <p className="text-sm text-fg-muted">
          This member has no organization role.
        </p>
      ) : (
        <PermissionGroups
          codes={role.permissions}
          descriptions={catalogue.descriptions}
        />
      )}
    </SectionCard>
  )
}

export default MemberPermissionsTab
