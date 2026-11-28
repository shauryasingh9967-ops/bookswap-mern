import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useAlerts } from '../context/AlertContext';
import { useToast } from '../context/ToastContext';
import BrandMark from './BrandMark';
import { BellIcon, SunIcon, MoonIcon, MenuIcon, CloseIcon, PlusIcon, DashIcon, UserIcon, LogoutIcon, ShieldIcon } from './Icons';
import { initials, timeAgo } from '../constants';

// Closes a popover when the user clicks outside or presses Escape.
function usePopover() {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDown); document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, [open]);
  return { open, setOpen, ref };
}

function AlertBell() {
  const { alerts, unread, markRead, markAllRead } = useAlerts();
  const navigate = useNavigate();
  const { open, setOpen, ref } = usePopover();
  return (
    <div className="rel" ref={ref}>
      <button className="icon-btn" onClick={() => setOpen((o) => !o)} aria-label={`Notifications, ${unread} unread`} aria-expanded={open}>
        <BellIcon />
        {unread > 0 && <span className="badge-dot">{unread > 9 ? '9+' : unread}</span>}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div className="dropdown" style={{ width: 340 }} initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
            <div className="dd-head row" style={{ justifyContent: 'space-between' }}>
              <strong>Notifications</strong>
              {unread > 0 && <button className="link-btn" onClick={markAllRead}>Mark all read</button>}
            </div>
            <div className="bell-list">
              {alerts.length === 0 && <p className="muted" style={{ padding: '1rem', margin: 0 }}>You are all caught up. Add books to your wishlist to get alerts.</p>}
              {alerts.slice(0, 8).map((a) => (
                <button key={a._id} className={`bell-item ${a.isRead ? 'read' : 'unread'}`}
                  onClick={() => { markRead(a._id); setOpen(false); if (a.book?._id) navigate(`/books/${a.book._id}`); }}>
                  <span className="dot" />
                  <span><p>{a.message}</p><small>{timeAgo(a.createdAt)}</small></span>
                </button>
              ))}
            </div>
            <Link to="/dashboard?tab=alerts" className="btn btn-ghost btn-sm btn-block" style={{ marginTop: '.4rem' }} onClick={() => setOpen(false)}>View all alerts</Link>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function UserMenu() {
  const { user, logout, isAdmin } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const { open, setOpen, ref } = usePopover();
  const onLogout = async () => {
    setOpen(false);
    try { await logout(); toast.info('You have been logged out'); navigate('/'); } catch (e) { toast.error(e.message); }
  };
  return (
    <div className="rel" ref={ref}>
      <button className="avatar" onClick={() => setOpen((o) => !o)} aria-label="Open account menu" aria-expanded={open}>{initials(user.name)}</button>
      <AnimatePresence>
        {open && (
          <motion.div className="dropdown" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
            <div className="dd-head"><strong>{user.name}</strong><span>{user.email}</span></div>
            {isAdmin && <Link to="/admin" onClick={() => setOpen(false)}><ShieldIcon width={18} /> Admin panel</Link>}
            <Link to="/dashboard" onClick={() => setOpen(false)}><DashIcon width={18} /> My dashboard</Link>
            <Link to="/profile" onClick={() => setOpen(false)}><UserIcon width={18} /> Profile</Link>
            <button className="dd-item" onClick={onLogout}><LogoutIcon width={18} /> Log out</button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function Navbar() {
  const { user, isAdmin } = useAuth();
  const { theme, toggle } = useTheme();
  const [scrolled, setScrolled] = useState(false);
  const [menu, setMenu] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  useEffect(() => setMenu(false), [location.pathname]);

  return (
    <>
      <header className="navbar">
        <div className="container">
          <Link to="/" className="brand" aria-label="BookSwap home">
            <BrandMark />BookSwap
          </Link>
          <nav className="nav-links" aria-label="Main">
            <NavLink to="/" end>Home</NavLink>
            <NavLink to="/browse">Browse</NavLink>
            {user && <NavLink to="/dashboard">Dashboard</NavLink>}
            {isAdmin && <NavLink to="/admin">Admin</NavLink>}
          </nav>
          <div className="nav-spacer" />
          <div className="nav-actions">
            <button className="icon-btn" onClick={toggle} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}>
              {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
            </button>
            {user ? (
              <>
                <Link to="/sell" className="btn btn-accent btn-sm hide-mobile"><PlusIcon width={16} /> Sell a book</Link>
                <AlertBell />
                <UserMenu />
              </>
            ) : (
              <>
                <Link to="/login" className="btn btn-ghost btn-sm hide-mobile">Log in</Link>
                <Link to="/register" className="btn btn-primary btn-sm">Sign up</Link>
              </>
            )}
            <button className="icon-btn nav-burger" onClick={() => setMenu((m) => !m)} aria-label="Toggle menu" aria-expanded={menu}>
              {menu ? <CloseIcon /> : <MenuIcon />}
            </button>
          </div>
        </div>
      </header>
      <AnimatePresence>
        {menu && (
          <motion.nav className="mobile-menu" initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} aria-label="Mobile">
            <NavLink to="/" end>Home</NavLink>
            <NavLink to="/browse">Browse books</NavLink>
            {user && <NavLink to="/sell">Sell a book</NavLink>}
            {user && <NavLink to="/dashboard">Dashboard</NavLink>}
            {isAdmin && <NavLink to="/admin">Admin panel</NavLink>}
            {!user && <NavLink to="/login">Log in</NavLink>}
          </motion.nav>
        )}
      </AnimatePresence>
    </>
  );
}
