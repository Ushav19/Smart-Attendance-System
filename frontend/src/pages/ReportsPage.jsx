import { useState } from "react";
import { useAuth } from "../App";

export default function ReportsPage() {
  const { API, user } = useAuth();
  const now = new Date();
  const [month,  setMonth]   = useState(now.getMonth() + 1);
  const [year,   setYear]    = useState(now.getFullYear());
  const [data,   setData]    = useState([]);
  const [loaded, setLoaded]  = useState(false);

  const token = user?.access_token;
  const headers = { Authorization: `Bearer ${token}` };

  const load = async () => {
    const res = await fetch(`${API}/api/reports/summary?month=${month}&year=${year}`, { headers });
    setData(await res.json());
    setLoaded(true);
  };

  const download = (fmt) => {
    window.open(`${API}/api/reports/export/${fmt}?month=${month}&year=${year}&token=${token}`);
  };

  const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

  return (
    <div>
      <h2>📈 Reports</h2>

      {/* Filters */}
      <div style={{ background:"#fff", borderRadius:12, padding:"1.5rem",
                    boxShadow:"0 1px 4px rgba(0,0,0,0.07)", marginBottom:24,
                    display:"flex", gap:16, alignItems:"flex-end", flexWrap:"wrap" }}>
        <div>
          <label style={lbl}>Month</label>
          <select value={month} onChange={e => setMonth(+e.target.value)} style={sel}>
            {months.map((m, i) => <option key={i} value={i+1}>{m}</option>)}
          </select>
        </div>
        <div>
          <label style={lbl}>Year</label>
          <select value={year} onChange={e => setYear(+e.target.value)} style={sel}>
            {[2024,2025,2026].map(y => <option key={y}>{y}</option>)}
          </select>
        </div>
        <button onClick={load} style={btn("#6366f1")}>Generate Report</button>
        {loaded && (
          <>
            <button onClick={() => download("csv")}   style={btn("#10b981")}>⬇ CSV</button>
            <button onClick={() => download("excel")} style={btn("#f59e0b")}>⬇ Excel</button>
          </>
        )}
      </div>

      {/* Table */}
      {loaded && (
        <div style={{ background:"#fff", borderRadius:12, padding:"1.5rem", boxShadow:"0 1px 4px rgba(0,0,0,0.07)" }}>
          <h3 style={{ marginTop:0 }}>
            Summary — {months[month-1]} {year}
            <span style={{ fontWeight:400, fontSize:14, color:"#64748b", marginLeft:12 }}>
              {data.length} employee(s)
            </span>
          </h3>
          <table style={{ width:"100%", borderCollapse:"collapse", fontSize:14 }}>
            <thead>
              <tr style={{ background:"#f8fafc" }}>
                {["Name","Department","Present","Late","Absent","Half-day","Total"].map(h => (
                  <th key={h} style={{ padding:"8px 12px", textAlign:"left", color:"#475569" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.map((r, i) => (
                <tr key={i} style={{ borderTop:"1px solid #f1f5f9" }}>
                  <td style={td}>{r.name}</td>
                  <td style={td}>{r.department || "—"}</td>
                  <td style={{ ...td, color:"#10b981", fontWeight:600 }}>{r.present}</td>
                  <td style={{ ...td, color:"#f59e0b", fontWeight:600 }}>{r.late}</td>
                  <td style={{ ...td, color:"#ef4444", fontWeight:600 }}>{r.absent}</td>
                  <td style={td}>{r.half_day}</td>
                  <td style={{ ...td, fontWeight:700 }}>{r.total_days}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

const lbl = { display:"block", fontSize:13, fontWeight:600, marginBottom:4, color:"#374151" };
const sel = { padding:"0.6rem 0.8rem", borderRadius:8, border:"1px solid #d1d5db", fontSize:14 };
const btn = (color) => ({
  padding:"0.6rem 1.2rem", background:color, color:"#fff",
  border:"none", borderRadius:8, fontSize:14, fontWeight:600, cursor:"pointer"
});
const td = { padding:"8px 12px", color:"#374151" };
