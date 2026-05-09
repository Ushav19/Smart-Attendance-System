import { useState, createContext, useContext } from "react";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import UsersPage from "./pages/UsersPage";
import AttendancePage from "./pages/AttendancePage";
import ReportsPage from "./pages/ReportsPage";
import FaceCheckin from "./pages/FaceCheckin";

export const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

const API = import.meta.env.VITE_API_URL || "http://localhost:8000";

export default function App() {
  const [user, setUser]   = useState(() => {
    const saved = localStorage.getItem("user");
    return saved ? JSON.parse(saved) : null;
  });
  const [page, setPage]   = useState("dashboard");

  const login = (userData) => {
    setUser(userData);
    localStorage.setItem("user", JSON.stringify(userData));
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem("user");
  };

  if (!user) return <Login onLogin={login} API={API} />;

  const nav = (pg) => setPage(pg);

  return (
    <AuthContext.Provider value={{ user, logout, API }}>
      <div style={{ display: "flex", minHeight: "100vh", fontFamily: "Inter, sans-serif" }}>
        {/* Sidebar */}
        <Sidebar page={page} nav={nav} role={user.role} logout={logout} />

        {/* Content */}
        <main style={{ flex: 1, background: "#f8fafc", padding: "2rem", overflowY: "auto" }}>
          {page === "dashboard"   && <Dashboard />}
          {page === "checkin"     && <FaceCheckin />}
          {page === "attendance"  && <AttendancePage />}
          {page === "users"       && <UsersPage />}
          {page === "reports"     && <ReportsPage />}
        </main>
      </div>
    </AuthContext.Provider>
  );
}

function Sidebar({ page, nav, role, logout }) {
  const items = [
    { id: "dashboard",  label: "📊 Dashboard"  },
    { id: "checkin",    label: "📷 Face Check-In" },
    { id: "attendance", label: "📋 Attendance" },
    ...(role === "admin" ? [{ id: "users", label: "👥 Users" }] : []),
    { id: "reports",    label: "📈 Reports"    },
  ];
  return (
    <aside style={{
      width: 220, background: "#1e293b", color: "#fff",
      display: "flex", flexDirection: "column", padding: "1.5rem 0"
    }}>
      <div style={{ padding: "0 1.5rem 2rem", fontSize: 18, fontWeight: 700 }}>
        🎯 SmartAttend
      </div>
      {items.map(item => (
        <button key={item.id} onClick={() => nav(item.id)} style={{
          background: page === item.id ? "#334155" : "transparent",
          color: "#fff", border: "none", padding: "0.75rem 1.5rem",
          textAlign: "left", cursor: "pointer", fontSize: 14,
          borderLeft: page === item.id ? "3px solid #6366f1" : "3px solid transparent",
        }}>
          {item.label}
        </button>
      ))}
      <button onClick={logout} style={{
        marginTop: "auto", background: "transparent", color: "#94a3b8",
        border: "none", padding: "0.75rem 1.5rem", textAlign: "left",
        cursor: "pointer", fontSize: 14
      }}>
        🚪 Logout
      </button>
    </aside>
  );
}
