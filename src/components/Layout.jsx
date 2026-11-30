import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";

export default function Layout() {
  const { auth, logout } = useAuth();
  const canInvite = auth.role === "SuperAdmin" || auth.role === "Manager";

  return (
    <div className="shell">
      <header className="nav">
        <strong>Task Management</strong>
        <nav>
          <NavLink to="/" end>Home</NavLink>
          {canInvite && <NavLink to="/invitations">Invitations</NavLink>}
          {auth.role === "Manager" && <NavLink to="/projects">Projects</NavLink>}
          <NavLink to="/tasks">Tasks</NavLink>
        </nav>
        <span className="spacer" />
        <span>{auth.fullName} ({auth.role})</span>
        <button className="secondary small" onClick={logout}>Log out</button>
      </header>
      <main className="content"><Outlet /></main>
    </div>
  );
}
