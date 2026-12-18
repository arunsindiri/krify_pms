import { Activity, AlertTriangle, Briefcase, CheckCircle2 } from 'lucide-react'
import ActivityList from '@/dev/admin/ActivityList'
import {
  MemberProjectsSampleTable,
  MemberSpacesSampleTable,
  ProjectsSampleTable,
} from '@/dev/admin/SampleTables'
import { VISUAL_FIXTURES as F } from '@/dev/admin/visualFixtures'
import SectionCard from '@/shared/ui/SectionCard'
import StatCard from '@/shared/ui/StatCard'

// Development-only sample sections for the Admin screens whose backend API does
// not exist yet. Production never imports this; the preview passes it to
// AdminPages as `samples`. Illustrative data, always labelled "Sample data".
const stats = 'grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4'
const projectCount = (fn) => F.projects.filter(fn).length

export const ADMIN_SAMPLES = {
  dashboard: (
    <>
      <div className="grid gap-4">
        <SectionCard title="Projects overview" sample>
          <ProjectsSampleTable projects={F.projects} />
        </SectionCard>
      </div>
      <SectionCard title="Recent activity" sample>
        <ActivityList items={F.activity} />
      </SectionCard>
    </>
  ),
  projects: (
    <>
      <div className={stats}>
        <StatCard
          label="Total projects"
          icon={Briefcase}
          tone="brand"
          value={F.projects.length}
        />
        <StatCard
          label="In progress"
          icon={Activity}
          tone="success"
          value={projectCount((p) => p.status === 'In progress')}
        />
        <StatCard
          label="Completed"
          icon={CheckCircle2}
          tone="brand"
          value={projectCount((p) => p.status === 'Completed')}
        />
        <StatCard
          label="At risk or off track"
          icon={AlertTriangle}
          tone="danger"
          value={projectCount((p) => p.health !== 'On track')}
        />
      </div>
      <SectionCard title="All projects" sample>
        <ProjectsSampleTable projects={F.projects} label="Projects" />
      </SectionCard>
    </>
  ),
  member: {
    spaces: (
      <SectionCard
        title="Assigned spaces"
        description="Spaces the member has access to and their roles."
        sample
      >
        <MemberSpacesSampleTable items={F.memberSpaces} />
      </SectionCard>
    ),
    projects: (
      <SectionCard title="Assigned projects" sample>
        <MemberProjectsSampleTable items={F.memberProjects} />
      </SectionCard>
    ),
    activity: (
      <SectionCard title="Activity" sample>
        <ActivityList items={F.activity} />
      </SectionCard>
    ),
  },
}
