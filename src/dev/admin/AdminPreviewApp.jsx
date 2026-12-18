import { Suspense } from 'react'
import { useSearchParams } from 'react-router'
import { AdminPages } from '@/modules/admin'
import { ADMIN_SAMPLES } from '@/dev/admin/AdminSamples'
import { readPreviewScenario } from '@/dev/admin/previewScenario'
import Spinner from '@/shared/ui/Spinner'

// Development-only Admin preview screens: the real screens (AdminPages) on the
// fixture data of AdminPreviewRuntime (mounted by the preview shell in
// src/app/routes), with labelled sample data for the sections that have no
// backend API. Options: see previewScenario.js.
export default function AdminPreviewApp() {
  const [params] = useSearchParams()
  const { samples } = readPreviewScenario(params)
  return (
    <Suspense fallback={<Spinner />}>
      <AdminPages samples={samples ? ADMIN_SAMPLES : undefined} />
    </Suspense>
  )
}
