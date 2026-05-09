import { useEffect, useState } from "react";
import { useAuth } from "../App";

export default function AttendancePage() {
  const { API, user } = useAuth();
  const [records, setRecords] = useState([]);
  const token  = user?.access_token;

  useEffect(() => {
    fetch(`${API}/api/attendance/today`, { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.json())
      .then(d => setRecords(Array.isArray(d) ? d : []));
  }, []);

  return (
    <div>
      <h2>📋 Attendance Records</h2>
      <div style={{ background:"#fff", borderRadius:12, padding:"1.5rem", boxShadow:"0 1px 4px rgba(0,0,0,0.07)" }}>
        <h3 style={{ marginTop:0 }}>Today — {new Date().toDateString()}</h3>
        {records.length === 0
          ? <p style={{ color:"#94a3b8" }}>No records found.</p>
          : (
            <table style={{ width:"100%", borderCollapse:"collapse", fontSize:14 }}>
              <thead>
                <tr style={{ background:"#f8fafc" }}>
                  {["Name","Dept","Check In","Check Out","Status","Method"].map(h => (
                    <th key={h} style={{ padding:"8px 12px", textAlign:"left", color:"#475569" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {records.map((r, i) => (
                  <tr key={i} style={{ borderTop:"1px solid #f1f5f9" }}>
                    <td style={td}>{r.name}</td>
                    <td style={td}>{r.department}</td>
                    <td style={td}>{r.check_in ? new Date(r.check_in).toLocaleTimeString() : "—"}</td>
                    <td style={td}>{r.check_out ? new Date(r.check_out).toLocaleTimeString() : "—"}</td>
                    <td style={td}>
                      <span style={{
                        padding:"2px 10px", borderRadius:99, fontSize:12, fontWeight:600,
                        background: r.status === "present" ? "#d1fae5" : r.status === "late" ? "#fef3c7" : "#fee2e2",
                        color:      r.status === "present" ? "#065f46" : r.status === "late" ? "#92400e" : "#991b1b",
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

const td = { padding:"8px 12px", color:"#374151" };
