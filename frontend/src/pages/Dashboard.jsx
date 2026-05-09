import { useEffect, useState } from "react";
import { useAuth } from "../App";

export default function Dashboard() {
  const { API, user } = useAuth();
  const [stats,    setStats]    = useState(null);
  const [today,    setToday]    = useState([]);
  const [loading,  setLoading]  = useState(true);

  const token = user?.access_token;

  useEffect(() => {
    Promise.all([
      fetch(`${API}/api/reports/stats`,     { headers: { Authorization: `Bearer ${token}` } }).then(r => r.json()),
      fetch(`${API}/api/attendance/today`,  { headers: { Authorization: `Bearer ${token}` } }).then(r => r.json()),
    ]).then(([s, t]) => {
      setStats(s);
      setToday(Array.isArray(t) ? t : []);
    }).finally(() => setLoading(false));
  }, []);

  if (loading) return <p>Loading dashboard…</p>;

  const cards = [
    { label: "Total Employees", value: stats?.total_users   ?? 0, color: "#6366f1", icon: "👥" },
    { label: "Present Today",   value: stats?.present_today ?? 0, color: "#10b981", icon: "✅" },
    { label: "Late Today",      value: stats?.late_today    ?? 0, color: "#f59e0b", icon: "⏰" },
    { label: "Absent Today",    value: stats?.absent_today  ?? 0, color: "#ef4444", icon: "❌" },
  ];

  return (
    <div>
      <h2 style={{ marginBottom: 24 }}>Dashboard — {new Date().toDateString()}</h2>

      {/* Stat cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 16, marginBottom: 32 }}>
        {cards.map(c => (
          <div key={c.label} style={{
            background: "#fff", borderRadius: 12, padding: "1.25rem",
            borderLeft: `4px solid ${c.color}`, boxShadow: "0 1px 4px rgba(0,0,0,0.07)"
          }}>
            <div style={{ fontSize: 28, marginBottom: 4 }}>{c.icon}</div>
            <div style={{ fontSize: 28, fontWeight: 700, color: c.color }}>{c.value}</div>
            <div style={{ fontSize: 13, color: "#64748b" }}>{c.label}</div>
          </div>
        ))}
      </div>

      {/* Today's table */}
      <div style={{ background: "#fff", borderRadius: 12, padding: "1.5rem", boxShadow: "0 1px 4px rgba(0,0,0,0.07)" }}>
        <h3 style={{ marginTop: 0, marginBottom: 16 }}>Today's Attendance</h3>
        {today.length === 0 ? (
          <p style={{ color: "#94a3b8" }}>No records yet for today.</p>
        ) : (
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
            <thead>
              <tr style={{ background: "#f8fafc" }}>
                {["Name", "Dept", "Check In", "Check Out", "Status", "Method"].map(h => (
                  <th key={h} style={{ padding: "8px 12px", textAlign: "left", color: "#475569" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {today.map((r, i) => (
                <tr key={i} style={{ borderTop: "1px solid #f1f5f9" }}>
                  <td style={td}>{r.name}</td>
                  <td style={td}>{r.department}</td>
                  <td style={td}>{r.check_in ? new Date(r.check_in).toLocaleTimeString() : "—"}</td>
                  <td style={td}>{r.check_out ? new Date(r.check_out).toLocaleTimeString() : "—"}</td>
                  <td style={td}>
                    <span style={{
                      padding: "2px 10px", borderRadius: 99, fontSize: 12, fontWeight: 600,
                      background: r.status === "present" ? "#d1fae5"
                                : r.status === "late"    ? "#fef3c7"
                                : "#fee2e2",
                      color:      r.status === "present" ? "#065f46"
                                : r.status === "late"    ? "#92400e"
                                : "#991b1b",
                    }}>{r.status}</span>
                  </td>
                  <td style={td}>{r.method}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

const td = { padding: "8px 12px", color: "#374151" };
