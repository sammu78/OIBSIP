import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, cart, logout } = useAuth();
  const navigate = useNavigate();
  const totalQty = cart.reduce((sum, item) => sum + item.quantity, 0);

  function handleLogout() {
    logout();
    navigate(user?.role === 'admin' ? '/admin/login' : '/login');
  }

  return (
    <header className="navbar">
      <div className="container nav-inner">
        <Link to={user?.role === 'admin' ? '/admin' : '/'} className="brand-link">
          <span className="brand-dot" aria-hidden="true">P</span>
          <span>PizzaCraft</span>
        </Link>

        <nav className="nav-links" aria-label="Main navigation">
          {user?.role === 'admin' ? (
            <>
              <NavLink to="/admin">Admin Console</NavLink>
              <button type="button" className="btn btn-outline" onClick={handleLogout}>
                Logout ({user.name})
              </button>
            </>
          ) : (
            <>
              <NavLink to="/" end>Menu &amp; Orders</NavLink>
              <NavLink to="/builder">Custom Pizza Builder</NavLink>
              <NavLink to="/summary" className="cart-pill">
                Cart ({totalQty})
              </NavLink>
              {user ? (
                <button type="button" className="btn btn-outline" onClick={handleLogout}>
                  Logout ({user.name})
                </button>
              ) : (
                <>
                  <NavLink to="/login">Login</NavLink>
                  <NavLink to="/register">Register</NavLink>
                  <NavLink to="/admin/login">Admin</NavLink>
                </>
              )}
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
