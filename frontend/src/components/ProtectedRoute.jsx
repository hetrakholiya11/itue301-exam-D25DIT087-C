import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function ProtectedRoute({ requiredRole }) {
  const { token, role, homePath } = useAuth()
  const location = useLocation()

  if (!token) return <Navigate to="/" replace state={{ from: location.pathname }} />
  if (role !== requiredRole) return <Navigate to={homePath} replace />
  return <Outlet />
}
