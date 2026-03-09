"use client";

import { useState, useEffect, useRef, useCallback } from "react";

const SHOP_NAME = "IronClad Auto";
const DEFAULT_PASSWORD = "ironclad2024";
const PW_KEY = "ironclad_admin_pw";
const SQ_KEY = "ironclad_security";

const SERVICES = [
  { id: "oil",   label: "Oil Change",                duration: 45,  price: 59  },
  { id: "brake", label: "Brake Inspection / Repair", duration: 90,  price: 149 },
  { id: "tire",  label: "Tire Rotation & Balance",   duration: 60,  price: 79  },
  { id: "diag",  label: "Engine Diagnostics",        duration: 60,  price: 99  },
  { id: "ac",    label: "A/C Service",               duration: 75,  price: 129 },
  { id: "trans", label: "Transmission Service",      duration: 120, price: 199 },
];

const TIME_SLOTS = [
  "8:00 AM","9:00 AM","10:00 AM","11:00 AM",
  "1:00 PM","2:00 PM","3:00 PM","4:00 PM",
];

const SERVICE_COLORS = {
  oil: "#f59e0b", brake: "#ef4444", tire: "#3b82f6",
  diag: "#8b5cf6", ac: "#06b6d4", trans: "#10b981",
};

const SECURITY_QUESTIONS = [
  "What was the name of your first pet?",
  "What street did you grow up on?",
  "What is your mother's maiden name?",
  "What was the make of your first car?",
  "What city were you born in?",
];

const getDaysOfWeek = () => {
  const today = new Date();
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    return {
      label: d.toLocaleDateString("en-US", { weekday: "short" }),
      date:  d.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      full:  d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" }),
      key:   d.toDateString(),
    };
  });
};

const DAYS = getDaysOfWeek();

const STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600&family=Bebas+Neue&display=swap');
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  html, body { height: 100%; background: #0d0d0f; }
  ::-webkit-scrollbar { width: 4px; }
  ::-webkit-scrollbar-track { background: #1a1a1e; }
  ::-webkit-scrollbar-thumb { background: #333; border-radius: 2px; }
  .day-btn { padding: 8px 12px; border-radius: 8px; border: 1px solid rgba(255,255,255,0.07); background: transparent; color: #888; cursor: pointer; font-family: 'DM Sans', sans-serif; font-size: 12px; transition: all 0.2s; text-align: center; white-space: nowrap; }
  .day-btn:hover { background: rgba(255,255,255,0.05); color: #ccc; }
  .day-btn.active { background: #e85d2a; border-color: #e85d2a; color: white; }
  .tab-btn { padding: 8px 16px; border-radius: 6px; border: none; background: transparent; color: #666; cursor: pointer; font-family: 'DM Sans', sans-serif; font-size: 13px; font-weight: 500; transition: all 0.2s; }
  .tab-btn.active { background: rgba(232,93,42,0.15); color: #e85d2a; }
  .tab-btn:hover:not(.active) { color: #aaa; }
  .appt-card { background: #1a1a1e; border-radius: 10px; padding: 12px 14px; border: 1px solid rgba(255,255,255,0.06); border-left: 3px solid var(--accent); animation: slideIn 0.3s ease; }
  .slot-pill { padding: 4px 10px; border-radius: 20px; font-size: 11px; font-weight: 500; border: 1px solid rgba(255,255,255,0.08); }
  @keyframes slideIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
  .cancelled-badge { background: rgba(239,68,68,0.15); color: #ef4444; border: 1px solid rgba(239,68,68,0.3); padding: 2px 8px; border-radius: 10px; font-size: 10px; }
  .syncing { animation: pulse 1.5s infinite; }
  @keyframes pulse { 0%,100% { opacity:1; } 50% { opacity:0.4; } }
  input:focus, select:focus, textarea:focus { outline: none; }
  .modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.7); display: flex; align-items: center; justify-content: center; z-index: 100; padding: 24px; animation: fadeIn 0.2s ease; }
  @keyframes fadeIn { from { opacity:0; } to { opacity:1; } }
  .modal-box { background: #111114; border: 1px solid rgba(255,255,255,0.1); border-radius: 16px; padding: 28px; width: 100%; max-width: 420px; animation: slideUp 0.2s ease; }
  @keyframes slideUp { from { opacity:0; transform: translateY(16px); } to { opacity:1; transform:none; } }
  .field-label { font-size: 11px; color: #666; display: block; margin-bottom: 6px; letter-spacing: 0.5px; }
  .field-input { width: 100%; padding: 10px 14px; background: #1a1a1e; border: 1px solid rgba(255,255,255,0.1); border-radius: 8px; color: #e4e4e7; font-size: 13px; font-family: 'DM Sans', sans-serif; margin-bottom: 14px; }
  .field-input.error { border-color: #ef4444; }
  .primary-btn { width: 100%; padding: 11px; background: #e85d2a; border: none; border-radius: 8px; color: #fff; font-size: 13px; font-weight: 600; cursor: pointer; font-family: 'DM Sans', sans-serif; transition: all 0.2s; }
  .primary-btn:hover { background: #f06a34; }
  .primary-btn:disabled { background: #1e1e22; color: #444; cursor: not-allowed; }
  .ghost-btn { background: none; border: 1px solid rgba(255,255,255,0.1); color: #666; padding: 8px 14px; border-radius: 8px; cursor: pointer; font-size: 12px; font-family: 'DM Sans', sans-serif; transition: all 0.2s; }
  .ghost-btn:hover { border-color: rgba(255,255,255,0.2); color: #aaa; }
  .success-msg { background: rgba(34,197,94,0.1); border: 1px solid rgba(34,197,94,0.3); color: #22c55e; padding: 10px 14px; border-radius: 8px; font-size: 12px; margin-bottom: 14px; }
  .error-msg { background: rgba(239,68,68,0.1); border: 1px solid rgba(239,68,68,0.3); color: #ef4444; padding: 10px 14px; border-radius: 8px; font-size: 12px; margin-bottom: 14px; }
`;

// ── Helpers ──────────────────────────────────────────────────────────────────
const getStoredPassword = () => {
  try { return localStorage.getItem(PW_KEY) || DEFAULT_PASSWORD; } catch { return DEFAULT_PASSWORD; }
};
const setStoredPassword = (pw) => {
  try { localStorage.setItem(PW_KEY, pw); } catch {}
};
const getSecurityData = () => {
  try {
    const raw = localStorage.getItem(SQ_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
};
const setSecurityData = (data) => {
  try { localStorage.setItem(SQ_KEY, JSON.stringify(data)); } catch {}
};

// ── Password Input Field ──────────────────────────────────────────────────────
function PwField({ label, value, onChange, placeholder, error, mb = true }) {
  const [show, setShow] = useState(false);
  return (
    <div style={{ marginBottom: mb ? 0 : 0 }}>
      {label && <label className="field-label">{label}</label>}
      <div style={{ position: "relative" }}>
        <input
          type={show ? "text" : "password"}
          value={value}
          onChange={e => onChange(e.target.value)}
          placeholder={placeholder}
          className={`field-input${error ? " error" : ""}`}
          style={{ paddingRight: 40 }}
        />
        <button onClick={() => setShow(s => !s)} style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", fontSize: 14, opacity: 0.4 }}>
          {show ? "🙈" : "👁️"}
        </button>
      </div>
    </div>
  );
}

// ── Login Screen ─────────────────────────────────────────────────────────────
function LoginScreen({ onLogin }) {
  const [view, setView]   = useState("login"); // login | forgot | reset
  const [pw, setPw]       = useState("");
  const [error, setError] = useState("");
  const [sqAnswer, setSqAnswer] = useState("");
  const [newPw, setNewPw]       = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [success, setSuccess]   = useState("");

  const secData = getSecurityData();

  const handleLogin = () => {
    if (pw === getStoredPassword()) {
      onLogin();
    } else {
      setError("Incorrect password.");
      setPw("");
    }
  };

  const handleVerifyAnswer = () => {
    if (!secData) { setError("No security question set up. Contact your administrator."); return; }
    if (sqAnswer.trim().toLowerCase() === secData.answer.toLowerCase()) {
      setView("reset");
      setError("");
    } else {
      setError("Incorrect answer. Try again.");
      setSqAnswer("");
    }
  };

  const handleResetPassword = () => {
    if (!newPw) { setError("Please enter a new password."); return; }
    if (newPw.length < 6) { setError("Password must be at least 6 characters."); return; }
    if (newPw !== confirmPw) { setError("Passwords don't match."); return; }
    setStoredPassword(newPw);
    setSuccess("Password reset! You can now log in.");
    setView("login");
    setNewPw(""); setConfirmPw(""); setSqAnswer(""); setError("");
  };

  return (
    <div style={{ minHeight: "100vh", background: "#0d0d0f", display: "flex", alignItems: "center", justifyContent: "center", padding: 24, fontFamily: "'DM Sans', sans-serif" }}>
      <div style={{ width: "100%", maxWidth: 380 }}>
        <div style={{ textAlign: "center", marginBottom: 32 }}>
          <div style={{ width: 52, height: 52, background: "#e85d2a", borderRadius: 14, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 24, margin: "0 auto 12px" }}>🔧</div>
          <div style={{ fontFamily: "'Bebas Neue'", fontSize: 26, color: "#fff", letterSpacing: 3 }}>{SHOP_NAME}</div>
          <div style={{ fontSize: 12, color: "#555", marginTop: 4, letterSpacing: 1 }}>ADMIN DASHBOARD</div>
        </div>

        <div style={{ background: "#111114", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 16, padding: 28 }}>

          {/* ── Login view ── */}
          {view === "login" && <>
            <div style={{ fontSize: 14, color: "#777", marginBottom: 20, textAlign: "center" }}>Staff access only</div>
            {success && <div className="success-msg">✅ {success}</div>}
            {error   && <div className="error-msg">⚠️ {error}</div>}
            <label className="field-label">PASSWORD</label>
            <PwField value={pw} onChange={v => { setPw(v); setError(""); }} placeholder="Enter admin password" error={!!error} />
            <div style={{ marginBottom: 16 }} />
            <button className="primary-btn" onClick={handleLogin} disabled={!pw}>Sign In →</button>
            <button
              onClick={() => { setView("forgot"); setError(""); }}
              style={{ background: "none", border: "none", color: "#555", fontSize: 12, cursor: "pointer", width: "100%", marginTop: 12, fontFamily: "'DM Sans', sans-serif" }}
            >
              Forgot password?
            </button>
          </>}

          {/* ── Forgot password view ── */}
          {view === "forgot" && <>
            <div style={{ fontSize: 15, fontWeight: 600, color: "#fff", marginBottom: 6 }}>Forgot Password</div>
            <div style={{ fontSize: 13, color: "#666", marginBottom: 20 }}>Answer your security question to reset your password.</div>
            {error && <div className="error-msg">⚠️ {error}</div>}
            {!secData ? (
              <div className="error-msg">⚠️ No security question has been set up yet. Contact your administrator to reset the password manually.</div>
            ) : <>
              <label className="field-label">SECURITY QUESTION</label>
              <div style={{ padding: "10px 14px", background: "#1a1a1e", borderRadius: 8, fontSize: 13, color: "#aaa", marginBottom: 14, border: "1px solid rgba(255,255,255,0.06)" }}>
                {secData.question}
              </div>
              <label className="field-label">YOUR ANSWER</label>
              <input
                type="text"
                value={sqAnswer}
                onChange={e => { setSqAnswer(e.target.value); setError(""); }}
                onKeyDown={e => e.key === "Enter" && handleVerifyAnswer()}
                placeholder="Type your answer..."
                className="field-input"
              />
              <button className="primary-btn" onClick={handleVerifyAnswer} disabled={!sqAnswer}>Verify Answer →</button>
            </>}
            <button onClick={() => { setView("login"); setError(""); }} className="ghost-btn" style={{ width: "100%", marginTop: 10 }}>← Back to Login</button>
          </>}

          {/* ── Reset password view ── */}
          {view === "reset" && <>
            <div style={{ fontSize: 15, fontWeight: 600, color: "#fff", marginBottom: 6 }}>Reset Password</div>
            <div style={{ fontSize: 13, color: "#666", marginBottom: 20 }}>Identity verified. Enter your new password below.</div>
            {error && <div className="error-msg">⚠️ {error}</div>}
            <label className="field-label">NEW PASSWORD</label>
            <PwField value={newPw} onChange={setNewPw} placeholder="Min. 6 characters" error={!!error} />
            <div style={{ marginBottom: 14 }} />
            <label className="field-label">CONFIRM NEW PASSWORD</label>
            <PwField value={confirmPw} onChange={setConfirmPw} placeholder="Repeat new password" error={!!error} />
            <div style={{ marginBottom: 16 }} />
            <button className="primary-btn" onClick={handleResetPassword} disabled={!newPw || !confirmPw}>Set New Password →</button>
          </>}
        </div>
      </div>
    </div>
  );
}

// ── Change Password Modal ─────────────────────────────────────────────────────
function ChangePasswordModal({ onClose }) {
  const [current, setCurrent]   = useState("");
  const [newPw, setNewPw]       = useState("");
  const [confirm, setConfirm]   = useState("");
  const [error, setError]       = useState("");
  const [success, setSuccess]   = useState("");

  const handleSave = () => {
    setError("");
    if (current !== getStoredPassword()) { setError("Current password is incorrect."); return; }
    if (!newPw || newPw.length < 6)      { setError("New password must be at least 6 characters."); return; }
    if (newPw !== confirm)               { setError("New passwords don't match."); return; }
    if (newPw === current)               { setError("New password must be different from the current one."); return; }
    setStoredPassword(newPw);
    setSuccess("Password changed successfully!");
    setCurrent(""); setNewPw(""); setConfirm("");
    setTimeout(onClose, 1500);
  };

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal-box">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
          <div style={{ fontSize: 16, fontWeight: 600, color: "#fff" }}>Change Password</div>
          <button onClick={onClose} style={{ background: "none", border: "none", color: "#555", cursor: "pointer", fontSize: 20 }}>×</button>
        </div>
        {error   && <div className="error-msg">⚠️ {error}</div>}
        {success && <div className="success-msg">✅ {success}</div>}
        <label className="field-label">CURRENT PASSWORD</label>
        <PwField value={current} onChange={v => { setCurrent(v); setError(""); }} placeholder="Enter current password" error={!!error} />
        <div style={{ marginBottom: 14 }} />
        <label className="field-label">NEW PASSWORD</label>
        <PwField value={newPw} onChange={v => { setNewPw(v); setError(""); }} placeholder="Min. 6 characters" />
        <div style={{ marginBottom: 14 }} />
        <label className="field-label">CONFIRM NEW PASSWORD</label>
        <PwField value={confirm} onChange={v => { setConfirm(v); setError(""); }} placeholder="Repeat new password" />
        <div style={{ marginBottom: 16 }} />
        <div style={{ display: "flex", gap: 8 }}>
          <button className="ghost-btn" onClick={onClose} style={{ flex: 1 }}>Cancel</button>
          <button className="primary-btn" onClick={handleSave} disabled={!current || !newPw || !confirm} style={{ flex: 2 }}>Save New Password</button>
        </div>
      </div>
    </div>
  );
}

// ── Security Question Modal ───────────────────────────────────────────────────
function SecurityQuestionModal({ onClose }) {
  const existing = getSecurityData();
  const [question, setQuestion] = useState(existing?.question || SECURITY_QUESTIONS[0]);
  const [answer, setAnswer]     = useState("");
  const [currentPw, setCurrentPw] = useState("");
  const [error, setError]       = useState("");
  const [success, setSuccess]   = useState("");

  const handleSave = () => {
    setError("");
    if (currentPw !== getStoredPassword()) { setError("Current password is incorrect."); return; }
    if (!answer.trim()) { setError("Please enter an answer."); return; }
    if (answer.trim().length < 2) { setError("Answer is too short."); return; }
    setSecurityData({ question, answer: answer.trim().toLowerCase() });
    setSuccess("Security question saved!");
    setTimeout(onClose, 1500);
  };

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal-box">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
          <div style={{ fontSize: 16, fontWeight: 600, color: "#fff" }}>Security Question</div>
          <button onClick={onClose} style={{ background: "none", border: "none", color: "#555", cursor: "pointer", fontSize: 20 }}>×</button>
        </div>
        <div style={{ fontSize: 12, color: "#666", marginBottom: 20 }}>
          This is used to verify your identity if you forget your password.
          {existing && <span style={{ color: "#22c55e" }}> ✓ Already set up</span>}
        </div>
        {error   && <div className="error-msg">⚠️ {error}</div>}
        {success && <div className="success-msg">✅ {success}</div>}

        <label className="field-label">SECURITY QUESTION</label>
        <select
          value={question}
          onChange={e => setQuestion(e.target.value)}
          className="field-input"
          style={{ cursor: "pointer" }}
        >
          {SECURITY_QUESTIONS.map(q => <option key={q} value={q}>{q}</option>)}
        </select>

        <label className="field-label">YOUR ANSWER</label>
        <input
          type="text"
          value={answer}
          onChange={e => { setAnswer(e.target.value); setError(""); }}
          placeholder="Type your answer (not case-sensitive)"
          className="field-input"
        />

        <label className="field-label">CONFIRM WITH CURRENT PASSWORD</label>
        <PwField value={currentPw} onChange={v => { setCurrentPw(v); setError(""); }} placeholder="Enter current password" error={!!error} />
        <div style={{ marginBottom: 16 }} />

        <div style={{ display: "flex", gap: 8 }}>
          <button className="ghost-btn" onClick={onClose} style={{ flex: 1 }}>Cancel</button>
          <button className="primary-btn" onClick={handleSave} disabled={!answer || !currentPw} style={{ flex: 2 }}>Save Security Question</button>
        </div>
      </div>
    </div>
  );
}

// ── Main Admin Dashboard ──────────────────────────────────────────────────────
export default function AdminPanel() {
  const [authed, setAuthed]     = useState(false);
  const [appointments, setAppointments] = useState([]);
  const [selectedDay, setSelectedDay]   = useState(DAYS[0].key);
  const [activeTab, setActiveTab]       = useState("calendar");
  const [syncing, setSyncing]           = useState(false);
  const [lastSync, setLastSync]         = useState(null);
  const [search, setSearch]             = useState("");
  const [showChangePw, setShowChangePw] = useState(false);
  const [showSecurityQ, setShowSecurityQ] = useState(false);
  const [showSettings, setShowSettings]   = useState(false);
  const [toast, setToast]               = useState(null);

  const showToast = (msg, type = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const guessServiceId = (label = "") => {
    const l = label.toLowerCase();
    if (l.includes("oil"))   return "oil";
    if (l.includes("brake")) return "brake";
    if (l.includes("tire"))  return "tire";
    if (l.includes("diag"))  return "diag";
    if (l.includes("a/c") || l.includes("ac")) return "ac";
    if (l.includes("trans")) return "trans";
    return "oil";
  };

  const loadAppointments = useCallback(async () => {
    setSyncing(true);
    try {
      const res  = await fetch("/api/chat");
      const data = await res.json();
      if (data.appointments) {
        setAppointments(data.appointments.map(a => ({
          id: a.id, name: a.name, phone: a.phone, vehicle: a.vehicle,
          service: a.service, serviceId: guessServiceId(a.service),
          date: a.date, time: a.time, status: a.status,
        })));
        setLastSync(new Date());
      }
    } catch (err) { console.error(err); }
    setSyncing(false);
  }, []);

  useEffect(() => {
    if (!authed) return;
    loadAppointments();
    const interval = setInterval(loadAppointments, 30000);
    return () => clearInterval(interval);
  }, [authed, loadAppointments]);

  if (!authed) return <LoginScreen onLogin={() => setAuthed(true)} />;

  const todayAppts = appointments.filter(a => {
    const day = DAYS.find(d => d.key === selectedDay);
    return day && a.date === day.full && a.status !== "Cancelled";
  });

  const totalRevenue = appointments
    .filter(a => a.status !== "Cancelled")
    .reduce((sum, a) => sum + (SERVICES.find(s => s.id === a.serviceId)?.price || 0), 0);

  const filteredList = appointments.filter(a => {
    if (!search) return true;
    const q = search.toLowerCase();
    return a.name?.toLowerCase().includes(q) || a.phone?.includes(q) ||
           a.vehicle?.toLowerCase().includes(q) || a.service?.toLowerCase().includes(q);
  });

  const secData = getSecurityData();

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: STYLES }} />

      {/* Modals */}
      {showChangePw  && <ChangePasswordModal  onClose={() => { setShowChangePw(false);  showToast("Password updated!"); }} />}
      {showSecurityQ && <SecurityQuestionModal onClose={() => { setShowSecurityQ(false); showToast("Security question saved!"); }} />}

      {/* Toast */}
      {toast && (
        <div style={{ position: "fixed", bottom: 24, right: 24, background: toast.type === "success" ? "#22c55e" : "#ef4444", color: "#fff", padding: "10px 18px", borderRadius: 10, fontSize: 13, fontWeight: 500, zIndex: 200, fontFamily: "'DM Sans', sans-serif", boxShadow: "0 4px 20px rgba(0,0,0,0.4)", animation: "slideIn 0.3s ease" }}>
          {toast.type === "success" ? "✅" : "⚠️"} {toast.msg}
        </div>
      )}

      <div style={{ fontFamily: "'DM Sans', sans-serif", background: "#0d0d0f", height: "100vh", display: "flex", flexDirection: "column" }}>

        {/* Header */}
        <div style={{ background: "#111114", borderBottom: "1px solid rgba(255,255,255,0.07)", padding: "0 20px", height: 56, display: "flex", alignItems: "center", justifyContent: "space-between", flexShrink: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ width: 30, height: 30, background: "#e85d2a", borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 15 }}>🔧</div>
            <span style={{ fontFamily: "'Bebas Neue'", fontSize: 20, color: "#fff", letterSpacing: 2 }}>{SHOP_NAME}</span>
            <span style={{ fontSize: 10, color: "#e85d2a", fontWeight: 600 }}>ADMIN</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
              <div className={syncing ? "syncing" : ""} style={{ width: 7, height: 7, borderRadius: "50%", background: syncing ? "#f59e0b" : "#22c55e", boxShadow: `0 0 5px ${syncing ? "#f59e0b" : "#22c55e"}` }} />
              <span style={{ fontSize: 11, color: "#444" }}>{syncing ? "Syncing..." : lastSync ? `${lastSync.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}` : "—"}</span>
            </div>
            <button onClick={loadAppointments} style={{ background: "none", border: "none", color: "#444", fontSize: 11, cursor: "pointer", fontFamily: "'DM Sans', sans-serif" }}>↻</button>

            {/* Settings dropdown */}
            <div style={{ position: "relative" }}>
              <button
                onClick={() => setShowSettings(s => !s)}
                style={{ background: showSettings ? "rgba(255,255,255,0.08)" : "none", border: "1px solid rgba(255,255,255,0.08)", color: "#888", fontSize: 11, cursor: "pointer", fontFamily: "'DM Sans', sans-serif", padding: "5px 10px", borderRadius: 6, display: "flex", alignItems: "center", gap: 5 }}
              >
                ⚙️ Settings
              </button>
              {showSettings && (
                <div style={{ position: "absolute", right: 0, top: "calc(100% + 6px)", background: "#1a1a1e", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 10, padding: 6, minWidth: 200, zIndex: 50, boxShadow: "0 8px 30px rgba(0,0,0,0.4)" }}>
                  <button
                    onClick={() => { setShowChangePw(true); setShowSettings(false); }}
                    style={{ display: "block", width: "100%", padding: "9px 12px", background: "none", border: "none", color: "#bbb", fontSize: 13, cursor: "pointer", textAlign: "left", borderRadius: 6, fontFamily: "'DM Sans', sans-serif" }}
                    onMouseEnter={e => e.target.style.background = "rgba(255,255,255,0.05)"}
                    onMouseLeave={e => e.target.style.background = "none"}
                  >
                    🔑 Change Password
                  </button>
                  <button
                    onClick={() => { setShowSecurityQ(true); setShowSettings(false); }}
                    style={{ display: "block", width: "100%", padding: "9px 12px", background: "none", border: "none", color: "#bbb", fontSize: 13, cursor: "pointer", textAlign: "left", borderRadius: 6, fontFamily: "'DM Sans', sans-serif" }}
                    onMouseEnter={e => e.target.style.background = "rgba(255,255,255,0.05)"}
                    onMouseLeave={e => e.target.style.background = "none"}
                  >
                    🛡️ {secData ? "Update" : "Set Up"} Security Question
                    {!secData && <span style={{ fontSize: 10, color: "#ef4444", marginLeft: 6 }}>⚠️ Not set</span>}
                  </button>
                  <div style={{ borderTop: "1px solid rgba(255,255,255,0.06)", margin: "4px 0" }} />
                  <button
                    onClick={() => { setAuthed(false); setShowSettings(false); }}
                    style={{ display: "block", width: "100%", padding: "9px 12px", background: "none", border: "none", color: "#ef4444", fontSize: 13, cursor: "pointer", textAlign: "left", borderRadius: 6, fontFamily: "'DM Sans', sans-serif" }}
                    onMouseEnter={e => e.target.style.background = "rgba(239,68,68,0.08)"}
                    onMouseLeave={e => e.target.style.background = "none"}
                  >
                    🚪 Sign Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Security question warning banner */}
        {!secData && (
          <div style={{ background: "rgba(239,68,68,0.08)", borderBottom: "1px solid rgba(239,68,68,0.2)", padding: "8px 20px", display: "flex", alignItems: "center", justifyContent: "space-between", flexShrink: 0 }}>
            <span style={{ fontSize: 12, color: "#ef4444" }}>⚠️ No security question set — you won't be able to recover your password if forgotten.</span>
            <button onClick={() => setShowSecurityQ(true)} style={{ background: "none", border: "1px solid rgba(239,68,68,0.4)", color: "#ef4444", fontSize: 11, cursor: "pointer", padding: "3px 10px", borderRadius: 5, fontFamily: "'DM Sans', sans-serif" }}>
              Set Up Now
            </button>
          </div>
        )}

        {/* Stats */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", borderBottom: "1px solid rgba(255,255,255,0.07)", flexShrink: 0 }}>
          {[
            { label: "Today",     value: appointments.filter(a => a.date === DAYS[0].full && a.status !== "Cancelled").length },
            { label: "This Week", value: appointments.filter(a => a.status !== "Cancelled").length },
            { label: "Cancelled", value: appointments.filter(a => a.status === "Cancelled").length },
            { label: "Revenue",   value: `$${totalRevenue}` },
          ].map((s, i) => (
            <div key={i} style={{ padding: "12px 20px", textAlign: "center", background: "#0d0d0f", borderRight: i < 3 ? "1px solid rgba(255,255,255,0.04)" : "none" }}>
              <div style={{ fontSize: 20, fontWeight: 600, color: "#fff" }}>{s.value}</div>
              <div style={{ fontSize: 11, color: "#555", marginTop: 2 }}>{s.label}</div>
            </div>
          ))}
        </div>

        {/* Main */}
        <div style={{ display: "flex", flex: 1, overflow: "hidden" }}>

          {/* Calendar/List */}
          <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden", borderRight: "1px solid rgba(255,255,255,0.07)" }}>
            <div style={{ padding: "10px 16px", display: "flex", gap: 4, borderBottom: "1px solid rgba(255,255,255,0.07)", flexShrink: 0 }}>
              {[["calendar", "📅 Schedule"], ["list", "📋 All Appointments"]].map(([t, label]) => (
                <button key={t} className={`tab-btn ${activeTab === t ? "active" : ""}`} onClick={() => setActiveTab(t)}>{label}</button>
              ))}
            </div>

            {activeTab === "calendar" && <>
              <div style={{ padding: "12px 16px", display: "flex", gap: 6, overflowX: "auto", flexShrink: 0 }}>
                {DAYS.map(d => (
                  <button key={d.key} className={`day-btn ${selectedDay === d.key ? "active" : ""}`} onClick={() => setSelectedDay(d.key)}>
                    <div style={{ fontSize: 10, opacity: 0.8 }}>{d.label}</div>
                    <div style={{ fontWeight: 600 }}>{d.date.split(" ")[1]}</div>
                  </button>
                ))}
              </div>
              <div style={{ flex: 1, overflowY: "auto", padding: "0 16px 16px" }}>
                {TIME_SLOTS.map(slot => {
                  const appt  = todayAppts.find(a => a.time === slot);
                  const color = appt ? (SERVICE_COLORS[appt.serviceId] || "#888") : null;
                  return (
                    <div key={slot} style={{ display: "flex", gap: 10, marginBottom: 4, alignItems: "flex-start" }}>
                      <span style={{ fontSize: 11, color: "#444", width: 54, paddingTop: 10, flexShrink: 0 }}>{slot}</span>
                      <div style={{ flex: 1, minHeight: 36 }}>
                        {appt ? (
                          <div className="appt-card" style={{ "--accent": color }}>
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                              <span style={{ fontWeight: 600, fontSize: 13, color: "#fff" }}>{appt.name}</span>
                              <span className="slot-pill" style={{ background: `${color}22`, borderColor: `${color}44`, color }}>{appt.service}</span>
                            </div>
                            <div style={{ fontSize: 11, color: "#666", marginTop: 3 }}>{appt.vehicle} · {appt.phone}</div>
                          </div>
                        ) : (
                          <div style={{ height: 36, borderTop: "1px dashed rgba(255,255,255,0.04)", display: "flex", alignItems: "center" }}>
                            <span style={{ fontSize: 11, color: "#2a2a2e" }}>— available —</span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>}

            {activeTab === "list" && (
              <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
                <div style={{ padding: "12px 16px", flexShrink: 0 }}>
                  <input
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    placeholder="Search by name, phone, vehicle, service..."
                    style={{ width: "100%", padding: "8px 12px", background: "#1a1a1e", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 8, color: "#e4e4e7", fontSize: 13, fontFamily: "'DM Sans', sans-serif" }}
                  />
                </div>
                <div style={{ flex: 1, overflowY: "auto", padding: "0 16px 16px", display: "flex", flexDirection: "column", gap: 8 }}>
                  {filteredList.length === 0 && (
                    <div style={{ color: "#444", fontSize: 13, textAlign: "center", marginTop: 40 }}>
                      {syncing ? "Loading..." : "No appointments found"}
                    </div>
                  )}
                  {filteredList.map(a => {
                    const color     = SERVICE_COLORS[a.serviceId] || "#888";
                    const cancelled = a.status === "Cancelled";
                    return (
                      <div key={a.id} className="appt-card" style={{ "--accent": cancelled ? "#555" : color, opacity: cancelled ? 0.5 : 1 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                          <span style={{ fontWeight: 600, color: "#fff", fontSize: 13 }}>{a.name}</span>
                          <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                            {cancelled && <span className="cancelled-badge">Cancelled</span>}
                            <span style={{ fontSize: 11, color: "#555" }}>{a.time}</span>
                          </div>
                        </div>
                        <div style={{ fontSize: 11, color: "#777", marginTop: 2 }}>{a.vehicle} · {a.phone}</div>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 6 }}>
                          <span className="slot-pill" style={{ background: `${color}22`, borderColor: `${color}44`, color }}>{a.service}</span>
                          <span style={{ fontSize: 10, color: "#444" }}>{a.date}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Right sidebar */}
          <div style={{ width: 260, background: "#111114", padding: 16, display: "flex", flexDirection: "column", gap: 16, overflowY: "auto" }}>
            <div>
              <div style={{ fontSize: 10, color: "#444", marginBottom: 8, letterSpacing: 0.5 }}>QUICK LINKS</div>
              <a href="/" target="_blank" rel="noreferrer" style={{ display: "block", padding: "9px 12px", background: "#1a1a1e", borderRadius: 8, color: "#888", fontSize: 12, textDecoration: "none", border: "1px solid rgba(255,255,255,0.06)", marginBottom: 6 }}>
                💬 Customer Chat ↗
              </a>
              <a href="https://docs.google.com/spreadsheets/d/1lnDf1ik8DVnqTaHx9rdRR8YCEc-E2Akcvm8q6w-AiOM" target="_blank" rel="noreferrer" style={{ display: "block", padding: "9px 12px", background: "#1a1a1e", borderRadius: 8, color: "#888", fontSize: 12, textDecoration: "none", border: "1px solid rgba(255,255,255,0.06)" }}>
                📊 Google Sheet ↗
              </a>
            </div>

            <div>
              <div style={{ fontSize: 10, color: "#444", marginBottom: 8, letterSpacing: 0.5 }}>TODAY — {DAYS[0].full}</div>
              {TIME_SLOTS.map(slot => {
                const appt  = appointments.find(a => a.date === DAYS[0].full && a.time === slot && a.status !== "Cancelled");
                const color = appt ? (SERVICE_COLORS[appt.serviceId] || "#888") : null;
                return (
                  <div key={slot} style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 5 }}>
                    <span style={{ fontSize: 10, color: "#333", width: 50, flexShrink: 0 }}>{slot}</span>
                    <div style={{ flex: 1, height: 22, borderRadius: 4, background: appt ? `${color}18` : "rgba(255,255,255,0.02)", border: `1px solid ${appt ? `${color}33` : "rgba(255,255,255,0.04)"}`, display: "flex", alignItems: "center", paddingLeft: 7 }}>
                      <span style={{ fontSize: 10, color: appt ? color : "#2a2a2e" }}>{appt ? appt.name : "—"}</span>
                    </div>
                  </div>
                );
              })}
            </div>

            <div style={{ marginTop: "auto", padding: "12px", background: "#1a1a1e", borderRadius: 8, border: "1px solid rgba(255,255,255,0.05)" }}>
              <div style={{ fontSize: 10, color: "#444", marginBottom: 8, letterSpacing: 0.5 }}>ACCOUNT SECURITY</div>
              <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 6 }}>
                <span style={{ fontSize: 11, color: secData ? "#22c55e" : "#ef4444" }}>{secData ? "✓" : "✗"}</span>
                <span style={{ fontSize: 11, color: "#666" }}>Security question</span>
              </div>
              <button onClick={() => setShowChangePw(true)} style={{ display: "block", width: "100%", padding: "7px", background: "none", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 6, color: "#666", fontSize: 11, cursor: "pointer", fontFamily: "'DM Sans', sans-serif", marginBottom: 5 }}>
                🔑 Change Password
              </button>
              <button onClick={() => setShowSecurityQ(true)} style={{ display: "block", width: "100%", padding: "7px", background: "none", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 6, color: "#666", fontSize: 11, cursor: "pointer", fontFamily: "'DM Sans', sans-serif" }}>
                🛡️ {secData ? "Update" : "Set Up"} Recovery
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
