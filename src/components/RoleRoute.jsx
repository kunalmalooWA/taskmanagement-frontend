import { Navigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";

// Coarse UI guard only. The real check is [Authorize(Roles=...)] on the server.
export default function RoleRoute({ roles, children }) {
  const { auth } = useAuth();
  if (!roles.includes(auth.role)) return <Navigate to="/" replace />;
  return children;
}
