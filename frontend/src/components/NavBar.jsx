import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function NavBar() {
  const { user, token, role, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const isActive = (path) => (location.pathname === path ? 'nav-link active' : 'nav-link');

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to={token ? (role === 'doctor' ? '/doctor' : '/my-appointments') : '/'} className="brand">
          <span className="brand-mark" aria-hidden="true">+</span>
          <div>
            <span className="brand-name">MediSlot</span>
            <span className="brand-tag">Clinic Scheduling</span>
          </div>
        </Link>

        <nav className="nav-links" aria-label="Primary Navigation">
          {!token && (
            <Link to="/" className={isActive('/')}>
              Login
            </Link>
          )}

          {token && role !== 'doctor' && (
            <>
              <Link to="/book" className={isActive('/book')}>
                Book Appointment
              </Link>
              <Link to="/my-appointments" className={isActive('/my-appointments')}>
                My Appointments
              </Link>
            </>
          )}

          {token && role === 'doctor' && (
            <Link to="/doctor" className={isActive('/doctor')}>
              Doctor Panel
            </Link>
          )}

          {token && (
            <div className="nav-user">
              <span className="user-pill">
                {user?.name} · <strong>{role}</strong>
              </span>
              <button type="button" onClick={handleLogout} className="btn-outline-sm">
                Logout
              </button>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}

export default NavBar;
