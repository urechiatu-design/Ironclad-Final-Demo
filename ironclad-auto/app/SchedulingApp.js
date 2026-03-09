"use client";

import { useState, useEffect, useRef, useCallback } from "react";

const SHOP_NAME = "IronClad Auto";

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

const buildSystemPrompt = (bookedSlots) => {
  const bookedSummary = bookedSlots.length === 0
    ? "No appointments are currently booked — all slots are open."
    : bookedSlots.map(a => `- ${a.date} at ${a.time} is BOOKED (${a.name}, ${a.service})`).join("\n");

  return `You are an AI scheduling assistant for ${SHOP_NAME}, a professional auto repair shop. You are friendly, knowledgeable, and efficient.

Services offered:
${SERVICES.map(s => `- ${s.label}: $${s.price}, takes about ${s.duration} minutes`).join("\n")}

Available time slots: ${TIME_SLOTS.join(", ")}
Available days: ${DAYS.map(d => d.full).join(", ")}

CURRENT BOOKINGS (do NOT offer these slots):
${bookedSummary}

Only suggest time slots that are NOT in the booked list above. If a customer requests a booked slot, apologize and offer the nearest available alternative.

Your capabilities:
1. Answer questions about services, pricing, and timing
2. Help customers book appointments — collect: name, phone, vehicle (year/make/model), service, date, time
3. Handle cancellations — ask for name and phone number to find their booking
4. Answer common auto FAQs

BOOKING: When all details confirmed, end your message with this on its own line:
BOOKING_CONFIRMED:{"name":"...","phone":"...","vehicle":"...","service":"...","serviceId":"...","date":"...","time":"..."}

CANCELLATION: When customer wants to cancel and provides name + phone, end your message with:
CANCEL_REQUEST:{"name":"...","phone":"..."}

Use serviceId only from: oil, brake, tire, diag, ac, trans

Be conversational and warm. Keep responses concise. Only discuss auto repair topics.`;
};

const GLOBAL_STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600&family=Bebas+Neue&display=swap');
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  html, body { height: 100%; }
  ::-webkit-scrollbar { width: 4px; }
  ::-webkit-scrollbar-track { background: #1a1a1e; }
  ::-webkit-scrollbar-thumb { background: #333; border-radius: 2px; }
  .day-btn { padding: 8px 12px; border-radius: 8px; border: 1px solid rgba(255,255,255,0.07); background: transparent; color: #888; cursor: pointer; font-family: "DM Sans", sans-serif; font-size: 12px; transition: all 0.2s; text-align: center; white-space: nowrap; }
  .day-btn:hover { background: rgba(255,255,255,0.05); color: #ccc; }
  .day-btn.active { background: #e85d2a; border-color: #e85d2a; color: white; }
  .tab-btn { padding: 8px 16px; border-radius: 6px; border: none; background: transparent; color: #666; cursor: pointer; font-family: "DM Sans", sans-serif; font-size: 13px; font-weight: 500; transition: all 0.2s; }
  .tab-btn.active { background: rgba(232,93,42,0.15); color: #e85d2a; }
  .tab-btn:hover:not(.active) { color: #aaa; }
  .send-btn { width: 40px; height: 40px; border-radius: 10px; border: none; background: #e85d2a; color: white; cursor: pointer; font-size: 18px; display: flex; align-items: center; justify-content: center; transition: all 0.2s; flex-shrink: 0; }
  .send-btn:hover:not(:disabled) { background: #f06a34; transform: scale(1.05); }
  .send-btn:disabled { background: #333; cursor: not-allowed; }
  .appt-card { background: #1a1a1e; border-radius: 10px; padding: 12px 14px; border: 1px solid rgba(255,255,255,0.06); border-left: 3px solid var(--accent); animation: slideIn 0.3s ease; }
  .slot-pill { padding: 4px 10px; border-radius: 20px; font-size: 11px; font-weight: 500; border: 1px solid rgba(255,255,255,0.08); }
  @keyframes slideIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
  .chat-bubble { animation: popIn 0.25s ease; }
  @keyframes popIn { from { opacity: 0; transform: scale(0.96) translateY(4px); } to { opacity: 1; transform: none; } }
  .typing-dot { width: 6px; height: 6px; border-radius: 50%; background: #e85d2a; animation: bounce 1.2s infinite; }
  .typing-dot:nth-child(2) { animation-delay: 0.2s; }
  .typing-dot:nth-child(3) { animation-delay: 0.4s; }
  @keyframes bounce { 0%, 60%, 100% { transform: translateY(0); } 30% { transform: translateY(-6px); } }
  textarea { resize: none; }
  textarea:focus { outline: none; }
  .quick-btn { padding: 6px 12px; border-radius: 20px; border: 1px solid rgba(232,93,42,0.3); background: rgba(232,93,42,0.08); color: #e85d2a; cursor: pointer; font-size: 12px; font-family: "DM Sans", sans-serif; white-space: nowrap; transition: all 0.2s; }
  .quick-btn:hover { background: rgba(232,93,42,0.18); }
  .cancelled-badge { background: rgba(239,68,68,0.15); color: #ef4444; border: 1px solid rgba(239,68,68,0.3); padding: 2px 8px; border-radius: 10px; font-size: 10px; }
  .syncing { animation: pulse 1.5s infinite; }
  @keyframes pulse { 0%,100% { opacity:1; } 50% { opacity:0.4; } }
`;

export default function SchedulingApp() {
  const [messages, setMessages] = useState([
    { role: "assistant", content: `Hey there! Welcome to ${SHOP_NAME}. I can help you book an appointment, check availability, or cancel an existing booking. What can I do for you today?` },
  ]);
  const [input, setInput]           = useState("");
  const [loading, setLoading]       = useState(false);
  const [appointments, setAppointments] = useState([]);
  const [selectedDay, setSelectedDay]   = useState(DAYS[0].key);
  const [activeTab, setActiveTab]       = useState("calendar");
  const [syncing, setSyncing]           = useState(false);
  const [lastSync, setLastSync]         = useState(null);

  const chatEndRef = useRef(null);
  const inputRef   = useRef(null);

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
      const res = await fetch("/api/chat");
      const data = await res.json();
      if (data.appointments) {
        setAppointments(data.appointments.map(a => ({
          id: a.id, name: a.name, phone: a.phone, vehicle: a.vehicle,
          service: a.service, serviceId: guessServiceId(a.service),
          date: a.date, time: a.time, status: a.status,
        })));
        setLastSync(new Date());
      }
    } catch (err) { console.error("Load error:", err); }
    setSyncing(false);
  }, []);

  useEffect(() => {
    loadAppointments();
    const interval = setInterval(loadAppointments, 30000);
    return () => clearInterval(interval);
  }, [loadAppointments]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const saveBooking = async (booking) => {
    try {
      const res = await fetch("/api/chat", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "book", ...booking }),
      });
      const data = await res.json();
      if (data.success) { await loadAppointments(); return { success: true }; }
      return { success: false, error: data.error };
    } catch (err) { return { success: false, error: err.message }; }
  };

  const cancelBooking = async (name, phone) => {
    try {
      const res = await fetch("/api/chat", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "cancel", name, phone }),
      });
      const data = await res.json();
      if (data.success) { await loadAppointments(); return { success: true, appointment: data.appointment }; }
      return { success: false, error: data.error };
    } catch (err) { return { success: false, error: err.message }; }
  };

  const sendMessage = async () => {
    const text = input.trim();
    if (!text || loading) return;
    setInput("");
    const newMessages = [...messages, { role: "user", content: text }];
    setMessages(newMessages);
    setLoading(true);

    try {
      const activeAppointments = appointments.filter(a => a.status !== "Cancelled");
      const systemPrompt = buildSystemPrompt(activeAppointments);
      const geminiMessages = newMessages.map(m => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.content.replace(/\*\*(.*?)\*\*/g, "$1") }],
      }));

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: geminiMessages, systemPrompt }),
      });
      const data = await res.json();
      if (!res.ok || data.error) throw new Error(data.error || "API error");

      const raw = data.text || "Sorry, I could not process that.";
      let displayText = raw;
      let statusMessage = null;

      if (raw.includes("BOOKING_CONFIRMED:")) {
        const parts = raw.split("BOOKING_CONFIRMED:");
        displayText = parts[0].trim();
        try {
          const booking = JSON.parse(parts[1].trim().split("\n")[0]);
          const result = await saveBooking(booking);
          statusMessage = result.success
            ? { role: "assistant", content: `Appointment confirmed! Your booking has been saved for ${booking.time} on ${booking.date}. See you then!` }
            : { role: "assistant", content: `Sorry, that slot was just taken. ${result.error} Please choose another time.` };
          if (result.success) setActiveTab("calendar");
        } catch (_) {}
      }

      if (raw.includes("CANCEL_REQUEST:")) {
        const parts = raw.split("CANCEL_REQUEST:");
        displayText = parts[0].trim();
        try {
          const { name, phone } = JSON.parse(parts[1].trim().split("\n")[0]);
          const result = await cancelBooking(name, phone);
          statusMessage = result.success
            ? { role: "assistant", content: `Appointment cancelled. Your ${result.appointment.service} on ${result.appointment.date} at ${result.appointment.time} has been removed. Feel free to rebook anytime!` }
            : { role: "assistant", content: `Could not find that appointment. ${result.error} Please double-check your name and phone number.` };
        } catch (_) {}
      }

      const newMsgs = [...newMessages, { role: "assistant", content: displayText }];
      if (statusMessage) newMsgs.push(statusMessage);
      setMessages(newMsgs);
    } catch (err) {
      setMessages(prev => [...prev, { role: "assistant", content: `Error: ${err.message}` }]);
    }
    setLoading(false);
    inputRef.current?.focus();
  };

  const handleKey = (e) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); }
  };

  const todayAppts = appointments.filter(a => {
    const day = DAYS.find(d => d.key === selectedDay);
    return day && a.date === day.full && a.status !== "Cancelled";
  });

  const totalRevenue = appointments
    .filter(a => a.status !== "Cancelled")
    .reduce((sum, a) => sum + (SERVICES.find(s => s.id === a.serviceId)?.price || 0), 0);

  const renderMd = (text) =>
    text.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>").replace(/\n/g, "<br/>");

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: GLOBAL_STYLES }} />
      <div style={{ fontFamily: "'DM Sans', sans-serif", background: "#0d0d0f", height: "100vh", display: "flex", flexDirection: "column" }}>

        <div style={{ background: "#111114", borderBottom: "1px solid rgba(255,255,255,0.07)", padding: "0 24px", height: 56, display: "flex", alignItems: "center", justifyContent: "space-between", flexShrink: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{ width: 32, height: 32, background: "#e85d2a", borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16 }}>🔧</div>
            <span style={{ fontFamily: "'Bebas Neue'", fontSize: 22, color: "#fff", letterSpacing: 2 }}>{SHOP_NAME}</span>
            <span style={{ fontSize: 11, color: "#555", marginLeft: 4 }}>AI SCHEDULING SYSTEM</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <div className={syncing ? "syncing" : ""} style={{ width: 8, height: 8, borderRadius: "50%", background: syncing ? "#f59e0b" : "#22c55e", boxShadow: `0 0 6px ${syncing ? "#f59e0b" : "#22c55e"}` }} />
              <span style={{ fontSize: 12, color: "#555" }}>
                {syncing ? "Syncing..." : lastSync ? `Synced ${lastSync.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}` : "Connecting..."}
              </span>
            </div>
            <button onClick={loadAppointments} style={{ background: "none", border: "none", color: "#444", fontSize: 11, cursor: "pointer", fontFamily: "'DM Sans', sans-serif" }}>↻ Refresh</button>
          </div>
        </div>

        <div style={{ display: "flex", flex: 1, overflow: "hidden" }}>

          <div style={{ width: 420, background: "#111114", borderRight: "1px solid rgba(255,255,255,0.07)", display: "flex", flexDirection: "column", overflow: "hidden", flexShrink: 0 }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", borderBottom: "1px solid rgba(255,255,255,0.07)" }}>
              {[
                { label: "Today",        value: appointments.filter(a => a.date === DAYS[0].full && a.status !== "Cancelled").length },
                { label: "Total Booked", value: appointments.filter(a => a.status !== "Cancelled").length },
                { label: "Revenue Est.", value: `$${totalRevenue}` },
              ].map((s, i) => (
                <div key={i} style={{ padding: "14px 16px", textAlign: "center", background: "#0d0d0f", borderRight: i < 2 ? "1px solid rgba(255,255,255,0.04)" : "none" }}>
                  <div style={{ fontSize: 20, fontWeight: 600, color: "#fff" }}>{s.value}</div>
                  <div style={{ fontSize: 11, color: "#555", marginTop: 2 }}>{s.label}</div>
                </div>
              ))}
            </div>

            <div style={{ padding: "10px 16px", display: "flex", gap: 4, borderBottom: "1px solid rgba(255,255,255,0.07)" }}>
              {[["calendar", "Schedule"], ["list", "All Appts"]].map(([t, label]) => (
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
                            <span style={{ fontSize: 11, color: "#2a2a2e" }}>available</span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>}

            {activeTab === "list" && (
              <div style={{ flex: 1, overflowY: "auto", padding: 16, display: "flex", flexDirection: "column", gap: 8 }}>
                {appointments.length === 0 && (
                  <div style={{ color: "#444", fontSize: 13, textAlign: "center", marginTop: 40 }}>
                    {syncing ? "Loading..." : "No appointments yet"}
                  </div>
                )}
                {appointments.map(a => {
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
            )}
          </div>

          <div style={{ flex: 1, display: "flex", flexDirection: "column", background: "#0d0d0f", overflow: "hidden" }}>
            <div style={{ padding: "14px 20px", borderBottom: "1px solid rgba(255,255,255,0.07)", display: "flex", alignItems: "center", gap: 12, flexShrink: 0 }}>
              <div style={{ width: 38, height: 38, background: "linear-gradient(135deg, #e85d2a, #f0a050)", borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>🤖</div>
              <div>
                <div style={{ color: "#fff", fontWeight: 600, fontSize: 14 }}>IronClad AI Assistant</div>
                <div style={{ fontSize: 11, color: "#22c55e" }}>Live availability from Google Sheets</div>
              </div>
            </div>

            <div style={{ flex: 1, overflowY: "auto", padding: "20px", display: "flex", flexDirection: "column", gap: 12 }}>
              {messages.map((m, i) => (
                <div key={i} className="chat-bubble" style={{ display: "flex", justifyContent: m.role === "user" ? "flex-end" : "flex-start" }}>
                  {m.role === "assistant" && (
                    <div style={{ width: 28, height: 28, background: "#1e1e22", borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, marginRight: 8, flexShrink: 0, alignSelf: "flex-end" }}>🔧</div>
                  )}
                  <div style={{
                    maxWidth: "72%", padding: "10px 14px",
                    borderRadius: m.role === "user" ? "16px 16px 4px 16px" : "16px 16px 16px 4px",
                    background: m.role === "user" ? "#e85d2a" : "#1a1a1e",
                    color: m.role === "user" ? "#fff" : "#d4d4d8",
                    fontSize: 13.5, lineHeight: 1.55,
                    border: m.role === "assistant" ? "1px solid rgba(255,255,255,0.06)" : "none",
                  }} dangerouslySetInnerHTML={{ __html: renderMd(m.content) }} />
                </div>
              ))}
              {loading && (
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <div style={{ width: 28, height: 28, background: "#1e1e22", borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13 }}>🔧</div>
                  <div style={{ background: "#1a1a1e", border: "1px solid rgba(255,255,255,0.06)", borderRadius: "16px 16px 16px 4px", padding: "12px 16px", display: "flex", gap: 5 }}>
                    <div className="typing-dot" /><div className="typing-dot" /><div className="typing-dot" />
                  </div>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            <div style={{ padding: "0 20px 10px", display: "flex", gap: 6, overflowX: "auto", flexShrink: 0 }}>
              {["Book an appointment", "What times are available?", "Cancel my appointment", "How much is an oil change?"].map(q => (
                <button key={q} className="quick-btn" onClick={() => { setInput(q); inputRef.current?.focus(); }}>{q}</button>
              ))}
            </div>

            <div style={{ padding: "12px 20px 16px", borderTop: "1px solid rgba(255,255,255,0.07)", flexShrink: 0 }}>
              <div style={{ display: "flex", gap: 10, alignItems: "flex-end", background: "#1a1a1e", borderRadius: 12, padding: "10px 12px", border: "1px solid rgba(255,255,255,0.08)" }}>
                <textarea
                  ref={inputRef}
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  onKeyDown={handleKey}
                  placeholder="Ask about availability, book, or cancel an appointment..."
                  rows={1}
                  style={{ flex: 1, background: "transparent", border: "none", color: "#e4e4e7", fontSize: 14, fontFamily: "'DM Sans', sans-serif", lineHeight: 1.5, paddingTop: 2 }}
                />
                <button className="send-btn" onClick={sendMessage} disabled={!input.trim() || loading}>
                  {loading ? "⏳" : "↑"}
                </button>
              </div>
              <div style={{ textAlign: "center", fontSize: 10, color: "#333", marginTop: 8 }}>
                Live availability · Google Sheets · {SHOP_NAME}
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
