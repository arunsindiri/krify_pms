// Entry for an isolated, optimized benchmark build of the DataGrid preview.
// Built only by a scratch script (never by `npm run build`), so the grid is
// measured in production mode without touching the application bundle.
import { createRoot } from 'react-dom/client'
import '@/shared/styles/index.css'
import DataGridPreviewPage from '../DataGridPreviewPage'

createRoot(document.getElementById('root')).render(<DataGridPreviewPage />)
