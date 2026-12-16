import { Suspense } from 'react'
import { BrowserRouter } from 'react-router-dom'
import { Toaster } from 'sonner'
import AppRoutes from './routes'
import Splash from '@/shared/components/Splash'
import { PageLoader } from '@/shared/components/Loader'

export default function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<PageLoader full />}>
        <AppRoutes />
      </Suspense>
      <Splash />
      <Toaster position="top-right" richColors closeButton />
    </BrowserRouter>
  )
}
