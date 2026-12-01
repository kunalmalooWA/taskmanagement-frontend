import { useAuth } from "../../auth/AuthContext";
import EmployeeTasks from "./EmployeeTasks";
import ReadOnlyTasks from "./ReadOnlyTasks";

export default function TasksPage() {
  const { auth } = useAuth();
  return auth.role === "Employee" ? <EmployeeTasks /> : <ReadOnlyTasks role={auth.role} />;
}
