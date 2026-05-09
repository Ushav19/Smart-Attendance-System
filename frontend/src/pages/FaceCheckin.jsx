import { useRef, useState, useCallback } from "react";
import { useAuth } from "../App";

export default function FaceCheckin() {
  const { API } = useAuth();
  const videoRef   = useRef(null);
  const canvasRef  = useRef(null);
  const streamRef  = useRef(null);
  const [status,   setStatus]  = useState("idle");   // idle | streaming | processing | done | error
  const [message,  setMessage] = useState("");

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      videoRef.current.srcObject = stream;
      streamRef.current = stream;
      setStatus("streaming");
    } catch {
      setMessage("Camera access denied.");
      setStatus("error");
    }
  };

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach(t => t.stop());
    setStatus("idle");
  };

  const capture = useCallback(async () => {
    const video  = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width  = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d").drawImage(video, 0, 0);

    canvas.toBlob(async (blob) => {
      setStatus("processing");
      setMessage("Identifying face…");
      try {
        const form = new FormData();
        form.append("photo", blob, "snapshot.jpg");

        const res  = await fetch(`${API}/api/attendance/face-checkin`, { method: "POST", body: form });
        const data = await res.json();

        if (!res.ok) throw new Error(data.detail || "Recognition failed");
        setMessage(`✅ ${data.message}`);
        setStatus("done");
        stopCamera();
      } catch (e) {
        setMessage(`❌ ${e.message}`);
        setStatus("error");
      }
    }, "image/jpeg", 0.92);
  }, [API]);

  return (
    <div style={{ maxWidth: 620 }}>
      <h2>📷 Face Check-In</h2>
      <p style={{ color: "#64748b" }}>
        Position your face clearly in the camera and click <strong>Capture</strong>.
      </p>

      <div style={{ background: "#fff", borderRadius: 16, padding: "1.5rem", boxShadow: "0 1px 4px rgba(0,0,0,0.07)" }}>
        {/* Video preview */}
        <div style={{
          background: "#0f172a", borderRadius: 12, overflow: "hidden",
          marginBottom: 16, position: "relative", height: 340
        }}>
          <video ref={videoRef} autoPlay playsInline muted
            style={{ width: "100%", height: "100%", objectFit: "cover",
                     display: status === "streaming" ? "block" : "none" }} />
          {status !== "streaming" && (
            <div style={{
              display: "flex", alignItems: "center", justifyContent: "center",
              height: "100%", color: "#64748b", fontSize: 48
            }}>📷</div>
          )}
        </div>

        <canvas ref={canvasRef} style={{ display: "none" }} />

        {/* Controls */}
        <div style={{ display: "flex", gap: 12 }}>
          {status === "idle" && (
            <button onClick={startCamera} style={btnStyle("#6366f1")}>
              Start Camera
            </button>
          )}
          {status === "streaming" && (
            <>
              <button onClick={capture}    style={btnStyle("#10b981")}>📸 Capture</button>
              <button onClick={stopCamera} style={btnStyle("#ef4444")}>Stop</button>
            </>
          )}
          {["done", "error"].includes(status) && (
            <button onClick={() => { setStatus("idle"); setMessage(""); }} style={btnStyle("#6366f1")}>
              Try Again
            </button>
          )}
        </div>

        {/* Status message */}
        {message && (
          <div style={{
            marginTop: 16, padding: "0.75rem 1rem", borderRadius: 8, fontSize: 15,
            background: status === "done" ? "#d1fae5" : status === "error" ? "#fee2e2" : "#e0e7ff",
            color:      status === "done" ? "#065f46" : status === "error" ? "#991b1b" : "#3730a3",
          }}>
            {message}
          </div>
        )}
      </div>

      {/* QR fallback */}
      <div style={{ marginTop: 24, background: "#fff", borderRadius: 16, padding: "1.5rem",
                    boxShadow: "0 1px 4px rgba(0,0,0,0.07)" }}>
        <h3 style={{ marginTop: 0 }}>🔲 QR Code Check-In (fallback)</h3>
        <p style={{ color: "#64748b", fontSize: 14 }}>
          If face recognition fails, scan your employee QR code at the terminal
          or enter your Employee ID below.
        </p>
        <QRCheckin API={API} />
      </div>
    </div>
  );
}

function QRCheckin({ API }) {
  const [empId,   setEmpId]   = useState("");
  const [result,  setResult]  = useState("");

  const submit = async () => {
    const res  = await fetch(`${API}/api/attendance/qr-checkin/${empId}`, { method: "POST" });
    const data = await res.json();
    setResult(res.ok ? `✅ ${data.message}` : `❌ ${data.detail}`);
  };

  return (
    <div style={{ display: "flex", gap: 8, alignItems: "flex-start", flexWrap: "wrap" }}>
      <input value={empId} onChange={e => setEmpId(e.target.value)}
             placeholder="Employee ID (e.g. EMP-001)"
             style={{ padding: "0.6rem 0.8rem", borderRadius: 8, border: "1px solid #d1d5db", fontSize: 14, width: 220 }} />
      <button onClick={submit} style={btnStyle("#6366f1", true)}>Check In</button>
      {result && <p style={{ width: "100%", marginTop: 8, color: result.startsWith("✅") ? "#065f46" : "#991b1b" }}>{result}</p>}
    </div>
  );
}

const btnStyle = (color, compact = false) => ({
  background: color, color: "#fff", border: "none",
  padding: compact ? "0.6rem 1.2rem" : "0.75rem 1.5rem",
  borderRadius: 8, fontSize: 14, fontWeight: 600, cursor: "pointer"
});
