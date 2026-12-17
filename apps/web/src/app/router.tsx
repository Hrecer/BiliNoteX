import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Routes, Route, Outlet } from 'react-router-dom'
import { HomePage } from '@/routes/home'

// 非首屏页面按需加载
const SettingPage = lazy(() => import('@/routes/settings'))
const ModelProviders = lazy(() => import('@/routes/settings/pages/model-providers'))
const Monitor = lazy(() => import('@/routes/settings/pages/monitor'))
const StorageMaintenance = lazy(() => import('@/routes/settings/pages/storage'))
const Downloader = lazy(() => import('@/routes/settings/pages/downloaders'))
const DownloaderForm = lazy(() => import('@/routes/settings/pages/downloaders/DownloaderForm'))
const TranscriberPage = lazy(() => import('@/routes/settings/pages/transcription'))
const NotFoundPage = lazy(() => import('@/routes/not-found'))

export function AppRouter() {
  return (
    <BrowserRouter>
      <Suspense fallback={<div className="flex h-screen items-center justify-center">加载中…</div>}>
        <Routes>
          <Route path="/" element={<Outlet />}>
            <Route index element={<HomePage />} />
            <Route path="settings" element={<SettingPage />}>
              <Route index element={<Navigate to="model" replace />} />
              <Route path="model" element={<ModelProviders />} />
              <Route path="download" element={<Downloader />}>
                <Route index element={<Navigate to="bilibili" replace />} />
                <Route path=":id" element={<DownloaderForm />} />
              </Route>
              <Route path="transcriber" element={<TranscriberPage />} />
              <Route path="monitor" element={<Monitor />} />
              <Route path="storage" element={<StorageMaintenance />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  )
}
