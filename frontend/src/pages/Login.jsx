import { useState } from "react";

export default function Login({ onLogin, API }) {
  const [email,    setEmail]    = useState("");
  const [password, setPassword] = useState("");
  const [error,    setError]    = useState("");
  const [loading,  setLoading]  = useState(false);

  const submit = async () => {
    setLoading(true); setError("");
    try {
      const form = new FormData();
      form.append("username", email);
      form.append("password", password);

      const res  = await fetch(`${API}/api/auth/login`, { method: "POST", body: form });
      const data = await res.json();

      if (!res.ok) throw new Error(data.detail || "Login failed");
      onLogin({ ...data, email });
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: "100vh", display: "flex", alignItems: "center",
      justifyContent: "center", background: "linear-gradient(135deg,#1e293b,#334155)"
    }}>
      <div style={{
        background: "#fff", borderRadius: 16, padding: "2.5rem",
        width: 360, boxShadow: "0 20px 60px rgba(0,0,0,0.3)"
      }}>
        <h1 style={{ textAlign: "center", marginBottom: 8 }}>🎯 SmartAttend</h1>
        <p style={{ textAlign: "center", color: "#64748b", marginBottom: 24 }}>
          Smart Attendance System
        </p>

        {error && (
          <div style={{ background: "#fee2e2", color: "#dc2626", padding: 10, borderRadius: 8, marginBottom: 16 }}>
            {error}
          </div>
        )}

        <label style={labelStyle}>Email</label>
        <input type="email" value={email} onChange={e => setEmail(e.target.value)}
               style={inputStyle} placeholder="admin@company.com" />

        <label style={labelStyle}>Password</label>
        <input type="password" value={password} onChange={e => setPassword(e.target.value)}
               onKeyDown={e => e.key === "Enter" && submit()}
               style={inputStyle} placeholder="••••••••" />

        <button onClick={submit} disabled={loading} style={btnStyle}>
          {loading ? "Signing in…" : "Sign In"}
        </button>
      </div>
    </div>
  );
}

const labelStyle = { display: "block", fontSize: 13, fontWeight: 600, marginBottom: 4, color: "#374151" };
const inputStyle = {
  width: "100%", padding: "0.6rem 0.8rem", borderRadius: 8, marginBottom: 14,
  border: "1px solid #d1d5db", fontSize: 14, boxSizing: "border-box"
};
const btnStyle = {
  width: "100%", padding: "0.75rem", background: "#6366f1", color: "#fff",
  border: "none", borderRadius: 8, fontSize: 15, fontWeight: 600, cursor: "pointer",
  marginTop: 4
};
