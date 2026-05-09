import { useEffect, useState, useRef } from "react";
import { useAuth } from "../App";

export default function UsersPage() {
  const { API, user } = useAuth();
  const [users,   setUsers]   = useState([]);
  const [msg,     setMsg]     = useState("");
  const [enrollId, setEnrollId] = useState(null);
  const fileRef = useRef(null);
  const token   = user?.access_token;
  const headers = { Authorization: `Bearer ${token}` };

  const load = () =>
    fetch(`${API}/api/users/`, { headers })
      .then(r => r.json()).then(setUsers);

  useEffect(() => { load(); }, []);

  const enrollFace = async (uid) => {
    const file = fileRef.current?.files[0];
    if (!file) return alert("Select a photo first");
    const form = new FormData();
    form.append("photo", file);
    const res  = await fetch(`${API}/api/users/${uid}/enroll-face`, { method:"POST", headers, body:form });
    const data = await res.json();
    setMsg(data.message || data.detail);
    setEnrollId(null);
    load();
  };

  return (
    <div>
      <h2>👥 User Management</h2>
      {msg && <div style={{ background:"#d1fae5", color:"#065f46", padding:"0.75rem 1rem", borderRadius:8, marginBottom:16 }}>{msg}</div>}

      <div style={{ background:"#fff", borderRadius:12, boxShadow:"0 1px 4px rgba(0,0,0,0.07)", overflow:"hidden" }}>
        <table style={{ width:"100%", borderCollapse:"collapse", fontSize:14 }}>
          <thead>
            <tr style={{ background:"#f8fafc" }}>
              {["ID","Name","Email","Dept","Role","Face","Actions"].map(h => (
                <th key={h} style={{ padding:"10px 14px", textAlign:"left", color:"#475569" }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} style={{ borderTop:"1px solid #f1f5f9" }}>
                <td style={td}>{u.employee_id || u.id}</td>
                <td style={{ ...td, fontWeight:600 }}>{u.name}</td>
                <td style={td}>{u.email}</td>
                <td style={td}>{u.department || "—"}</td>
                <td style={td}>{u.role}</td>
                <td style={td}>
                  {u.face_enrolled
                    ? <span style={{ color:"#10b981", fontWeight:600 }}>✅ Enrolled</span>
                    : <span style={{ color:"#94a3b8" }}>Not enrolled</span>}
                </td>
                <td style={td}>
                  {enrollId === u.id ? (
                    <span style={{ display:"flex", gap:6, alignItems:"center" }}>
                      <input type="file" accept="image/*" ref={fileRef} style={{ fontSize:12, maxWidth:160 }} />
                      <button onClick={() => enrollFace(u.id)} style={smallBtn("#10b981")}>Upload</button>
                      <button onClick={() => setEnrollId(null)} style={smallBtn("#94a3b8")}>Cancel</button>
                    </span>
                  ) : (
                    <button onClick={() => setEnrollId(u.id)} style={smallBtn("#6366f1")}>
                      {u.face_enrolled ? "Re-enroll" : "Enroll Face"}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

const td = { padding:"10px 14px", color:"#374151" };
const smallBtn = (color) => ({
  padding:"4px 10px", background:color, color:"#fff",
  border:"none", borderRadius:6, fontSize:12, cursor:"pointer"
});
