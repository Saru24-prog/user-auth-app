import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { PAGES, label } from '../config';

const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.max(s % 60, 0)).padStart(2, '0')}`;

export default function Layout() {
  const { user, can, logout, secondsLeft } = useAuth();
  const warn = secondsLeft !== null && secondsLeft <= 60;

  return (
    <div className="app">
      <header className="topbar">
        <strong>Permission System</strong>
        <div className="topbar-right">
          <span>{user.name} <span className="badge">{user.role}</span>{user.group && <span className="badge">{user.group.name}</span>}</span>
          {secondsLeft !== null && (
            <span className={warn ? 'timer warn' : 'timer'}>Session: {fmt(secondsLeft)}</span>
          )}
          <button onClick={() => logout('You have logged out.')}>Log out</button>
        </div>
      </header>
      {warn && <div className="warn-bar">You will be logged out soon due to inactivity. Move the mouse or press a key to stay signed in.</div>}

      <div className="body">
        <nav className="sidebar">
          {PAGES.filter((p) => can(p, 'view')).map((p) => (
            <NavLink key={p} to={`/pages/${p}`}>{label(p)}</NavLink>
          ))}
          {user.role === 'admin' && (
            <>
              <div className="nav-title">Admin</div>
              <NavLink to="/admin/users">User permissions</NavLink>
              <NavLink to="/admin/groups">Permission groups</NavLink>
            </>
          )}
        </nav>
        <main className="content"><Outlet /></main>
      </div>
    </div>
  );
}