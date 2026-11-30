import { useEffect, useState } from "react";
import { api } from "../api/client";

export default function HomePage() {
  const [projects, setProjects] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    api("/projects").then(setProjects).catch((e) => setError(e.message));
  }, []);

  return (
    <div className="panel">
      <h1>Your projects</h1>
      {error && <p className="error">{error}</p>}
      <ul>{projects.map((p) => <li key={p.id}>{p.name}{p.isPersonalProject && " (personal)"}</li>)}</ul>
    </div>
  );
}
