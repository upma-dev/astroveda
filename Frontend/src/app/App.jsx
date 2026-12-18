import { Suspense } from 'react'
import { BrowserRouter } from 'react-router-dom'
import { Toaster } from 'sonner'
import AppRoutes from './routes'
import ErrorBoundary from '@/shared/components/ErrorBoundary'
import Splash from '@/shared/components/Splash'
import { PageLoader } from '@/shared/components/Loader'

export default function App() {
  return (
    <BrowserRouter>
      <ErrorBoundary>
        <Suspense fallback={<PageLoader full />}>
          <AppRoutes />
        </Suspense>
      </ErrorBoundary>
      <Splash />
      <Toaster position="top-right" richColors closeButton />
    </BrowserRouter>
  )
}
