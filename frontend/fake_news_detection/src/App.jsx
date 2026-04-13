import { useState } from "react";
import Login from "./Login";
import Dashboard from "./Dashboard";
import "./App.css";

export default function App() {
  const [user, setUser] = useState(null);

  if (!user) return <Login onLogin={(u) => setUser(u)} />;
  return <Dashboard user={user} onLogout={() => setUser(null)} />;
}
