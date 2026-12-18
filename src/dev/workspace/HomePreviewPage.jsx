// DEVELOPMENT-ONLY preview of the Home dashboard (Figma 132:624) on synthetic
// data. Reachable at /__preview/home only under `vite`; it is not part of the
// production build, and nothing here simulates a backend.
//   ?scenario=ready (default) | loading | error | empty
import { Suspense, useState } from 'react'
import { useSearchParams } from 'react-router'
import { WorkspaceHome } from '@/modules/workspace'
import { EMPTY_HOME_DATA, HOME_DATA } from '@/dev/workspace/homeFixtures'

export default function HomePreviewPage() {
  const [params] = useSearchParams()
  const scenario = params.get('scenario') ?? 'ready'
  const [notice, setNotice] = useState('')
  const status =
    scenario === 'loading'
      ? 'loading'
      : scenario === 'error'
        ? 'error'
        : 'ready'
  return (
    <Suspense fallback={null}>
      <WorkspaceHome
        space={{ code: 'BU-1', name: 'BU-1' }}
        user={{ firstName: 'Vinodini' }}
        data={scenario === 'empty' ? EMPTY_HOME_DATA : HOME_DATA}
        status={status}
        onRetry={() => setNotice('Retry is not connected in the preview.')}
        onNotice={setNotice}
        onOpenProject={(p) =>
          setNotice(`Opening “${p.name}” needs the project APIs.`)
        }
      />
      {notice && (
        <p
          role="status"
          className="px-6 pb-6 font-ui text-sm text-fg-secondary"
        >
          {notice} (preview only: nothing is stored)
        </p>
      )}
    </Suspense>
  )
}
