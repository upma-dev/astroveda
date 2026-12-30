import { Suspense, useEffect } from 'react'
import { BrowserRouter, useLocation } from 'react-router-dom'
import { Toaster } from 'sonner'
import AppRoutes from './routes'
import { rememberPlace } from './freshStart'
import ErrorBoundary from '@/shared/components/ErrorBoundary'
import Splash from '@/shared/components/Splash'
import { PageLoader } from '@/shared/components/Loader'

function RememberPlace() {
  const { pathname, search } = useLocation()
  useEffect(() => { rememberPlace(pathname + search) }, [pathname, search])
  return null
}

export default function App() {
  return (
    <BrowserRouter>
      <RememberPlace />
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
