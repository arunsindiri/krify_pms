// DEVELOPMENT-ONLY preview of the Project List screen (Figma node 139:48).
// The state and callbacks are the sample project hook the real /projects routes
// use under `vite` (src/dev/workspace/useMockProject), so there is one
// implementation. Reachable at /__preview/project-list only under `vite`.
//   ?scenario=ready (default) | loading | error | empty
//   ?columns=demo adds one column of every type, with example values
//   ?task=<id> opens that task's details (for example ?task=t2)
//   ?view=overview|list (default)|board opens that view tab
import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { ProjectListScreen } from '@/modules/work-items'
import useMockProject from '@/dev/workspace/useMockProject'

const PROJECT = { code: 'BU-1', name: 'Subzillo' }

export default function ProjectListPreviewPage() {
  const [params] = useSearchParams()
  const { gone, props } = useMockProject({
    project: PROJECT,
    scenario: params.get('scenario') ?? 'ready',
    demo: params.get('columns') === 'demo',
  })
  const [activeView, setActiveView] = useState(params.get('view') ?? 'list')

  if (gone) {
    return (
      <p role="status" className="p-6 font-ui text-fg-secondary">
        {gone} (preview only: nothing is stored).
      </p>
    )
  }
  return (
    <ProjectListScreen
      {...props}
      activeView={activeView}
      onActiveViewChange={setActiveView}
      defaultOpenItemId={params.get('task')}
    />
  )
}
