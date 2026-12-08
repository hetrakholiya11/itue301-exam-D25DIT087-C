import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function NavBar() {
  const { role, token, homePath, logout } = useAuth()
  const navigate = useNavigate()

  function signOut() {
    logout()
    navigate('/', { replace: true })
  }

  return (
    <header className="masthead">
      <div className="masthead-inner">
        <Link className="wordmark" to={homePath} aria-label="SwiftParcel home">
          <span className="wordmark-seal" aria-hidden="true">SP</span>
          <span>SwiftParcel</span>
        </Link>
        {token && (
          <nav className="site-nav" aria-label="Main navigation">
            {role === 'customer' && (
              <>
                <NavLink to="/my-parcels">My parcels</NavLink>
                <NavLink to="/book">Book a parcel</NavLink>
              </>
            )}
            {role === 'agent' && <NavLink to="/agent">Agent panel</NavLink>}
            {role === 'admin' && <NavLink to="/admin">Operations overview</NavLink>}
            <button className="text-button" type="button" onClick={signOut}>Sign out</button>
          </nav>
        )}
      </div>
    </header>
  )
}
