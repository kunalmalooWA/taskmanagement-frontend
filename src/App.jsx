import { Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import ProtectedRoute from "./components/ProtectedRoute";
import RoleRoute from "./components/RoleRoute";
import AcceptInvitePage from "./pages/AcceptInvitePage";
import HomePage from "./pages/HomePage";
import InvitationsPage from "./pages/InvitationsPage";
import LoginPage from "./pages/LoginPage";
import ProjectsPage from "./pages/ProjectsPage";
import ProjectDetailPage from "./pages/ProjectDetailPage";
import TasksPage from "./pages/Tasks/TasksPage";

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/accept-invite" element={<AcceptInvitePage />} />

      <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
        <Route path="/" element={<HomePage />} />
        <Route
          path="/invitations"
          element={
            <RoleRoute roles={["SuperAdmin", "Manager"]}>
              <InvitationsPage />
            </RoleRoute>
          }
        />
        <Route path="/projects" element={<RoleRoute roles={["Manager"]}><ProjectsPage /></RoleRoute>} />
        <Route path="/projects/:id" element={<RoleRoute roles={["Manager"]}><ProjectDetailPage /></RoleRoute>} />
        <Route path="/tasks" element={<TasksPage />} />
      </Route>
    </Routes>
  );
}
