import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import NavBar from './components/NavBar'
import ProtectedRoute from './components/ProtectedRoute'
import AdminPage from './pages/AdminPage'
import BookParcelPage from './pages/BookParcelPage'
import LoginPage from './pages/LoginPage'
import MyParcelsPage from './pages/MyParcelsPage'

const AgentPanel = lazy(() => import('./pages/AgentPanel'))

export default function App() {
  return (
    <>
      <a className="skip-link" href="#main-content">Skip to content</a>
      <NavBar />
      <main id="main-content">
        <Routes>
          <Route path="/" element={<LoginPage />} />
          <Route element={<ProtectedRoute requiredRole="customer" />}>
            <Route path="/book" element={<BookParcelPage />} />
            <Route path="/my-parcels" element={<MyParcelsPage />} />
          </Route>
          <Route element={<ProtectedRoute requiredRole="admin" />}>
            <Route path="/admin" element={<AdminPage />} />
          </Route>
          <Route element={<ProtectedRoute requiredRole="agent" />}>
            <Route path="/agent" element={
              <Suspense fallback={<p className="page-shell main-loading" role="status">Loading agent tools…</p>}>
                <AgentPanel />
              </Suspense>
            } />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </>
  )
}
