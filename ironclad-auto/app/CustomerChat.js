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

const getDaysOfWeek = () => {
  const today = new Date();
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    return {
      full: d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" }),
      key:  d.toDateString(),
    };
  });
};

const DAYS = getDaysOfWeek();

const buildSystemPrompt = (bookedSlots) => {
  const bookedSummary = bookedSlots.length === 0
    ? "No appointments are currently booked — all slots are open."
    : bookedSlots.map(a => `- ${a.date} at ${a.time} is BOOKED`).join("\n");

  return `You are an AI scheduling assistant for ${SHOP_NAME}, a professional auto repair shop. You are friendly, knowledgeable, and efficient.

Services offered:
${SERVICES.map(s => `- ${s.label}: $${s.price}, takes about ${s.duration} minutes`).join("\n")}

Available time slots: ${TIME_SLOTS.join(", ")}
Available days: ${DAYS.map(d => d.full).join(", ")}

CURRENT BOOKINGS (do NOT offer these slots — just say the slot is unavailable, do not reveal customer details):
${bookedSummary}

Only suggest time slots that are NOT in the booked list above. If a customer requests a booked slot, apologize and offer the nearest available alternative.

Your capabilities:
1. Answer questions about services, pricing, and timing
2. Help customers book appointments — collect: name, phone, vehicle (year/make/model), service, date, time
3. Handle cancellations — ask for name and phone number to find their booking
4. Answer common auto FAQs (oil changes, brakes, tires, check engine light, etc.)

BOOKING: When all details confirmed, end your message with this on its own line:
BOOKING_CONFIRMED:{"name":"...","phone":"...","vehicle":"...","service":"...","serviceId":"...","date":"...","time":"..."}

CANCELLATION: When customer wants to cancel and provides name + phone, end your message with:
CANCEL_REQUEST:{"name":"...","phone":"..."}

Use serviceId only from: oil, brake, tire, diag, ac, trans
Be conversational and warm. Keep responses concise. Only discuss auto repair topics.`;
};

const STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600&family=Bebas+Neue&display=swap');
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  html, body { height: 100%; background: #0d0d0f; }
  ::-webkit-scrollbar { width: 4px; }
  ::-webkit-scrollbar-track { background: #1a1a1e; }
  ::-webkit-scrollbar-thumb { background: #333; border-radius: 2px; }
  .send-btn { width: 40px; height: 40px; border-radius: 10px; border: none; background: #e85d2a; color: white; cursor: pointer; font-size: 18px; display: flex; align-items: center; justify-content: center; transition: all 0.2s; flex-shrink: 0; }
  .send-btn:hover:not(:disabled) { background: #f06a34; transform: scale(1.05); }
  .send-btn:disabled { background: #333; cursor: not-allowed; }
  .chat-bubble { animation: popIn 0.25s ease; }
  @keyframes popIn { from { opacity: 0; transform: scale(0.96) translateY(4px); } to { opacity: 1; transform: none; } }
  .typing-dot { width: 6px; height: 6px; border-radius: 50%; background: #e85d2a; animation: bounce 1.2s infinite; }
  .typing-dot:nth-child(2) { animation-delay: 0.2s; }
  .typing-dot:nth-child(3) { animation-delay: 0.4s; }
  @keyframes bounce { 0%,60%,100% { transform: translateY(0); } 30% { transform: translateY(-6px); } }
  textarea { resize: none; }
  textarea:focus { outline: none; }
  .quick-btn { padding: 6px 12px; border-radius: 20px; border: 1px solid rgba(232,93,42,0.3); background: rgba(232,93,42,0.08); color: #e85d2a; cursor: pointer; font-size: 12px; font-family: 'DM Sans', sans-serif; white-space: nowrap; transition: all 0.2s; }
  .quick-btn:hover { background: rgba(232,93,42,0.18); }
`;

export default function CustomerChat() {
  const [messages, setMessages] = useState([
    { role: "assistant", content: `Hey there! 👋 Welcome to **${SHOP_NAME}**. I can help you book an appointment, check availability, or cancel an existing booking. What can I do for you today?` },
  ]);
  const [input, setInput]     = useState("");
  const [loading, setLoading] = useState(false);
  const [bookedSlots, setBookedSlots] = useState([]);

  const chatEndRef = useRef(null);
  const inputRef   = useRef(null);

  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, loading]);

  // Load only booked slot times — no customer details exposed
  const loadSlots = useCallback(async () => {
    try {
      const res  = await fetch("/api/chat");
      const data = await res.json();
      if (data.appointments) {
        setBookedSlots(
          data.appointments
            .filter(a => a.status !== "Cancelled")
            .map(a => ({ date: a.date, time: a.time }))
        );
      }
    } catch (_) {}
  }, []);

  useEffect(() => {
    loadSlots();
    const interval = setInterval(loadSlots, 30000);
    return () => clearInterval(interval);
  }, [loadSlots]);

  const saveBooking = async (booking) => {
    try {
      const res  = await fetch("/api/chat", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "book", ...booking }),
      });
      const data = await res.json();
      if (data.success) { await loadSlots(); return { success: true }; }
      return { success: false, error: data.error };
    } catch (err) { return { success: false, error: err.message }; }
  };

  const cancelBooking = async (name, phone) => {
    try {
      const res  = await fetch("/api/chat", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "cancel", name, phone }),
      });
      const data = await res.json();
      if (data.success) { await loadSlots(); return { success: true, appointment: data.appointment }; }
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
      const systemPrompt   = buildSystemPrompt(bookedSlots);
      const geminiMessages = newMessages.map(m => ({
        role:  m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.content.replace(/\*\*(.*?)\*\*/g, "$1") }],
      }));

      const res  = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: geminiMessages, systemPrompt }),
      });
      const data = await res.json();
      if (!res.ok || data.error) throw new Error(data.error || "API error");

      const raw = data.text || "Sorry, I could not process that.";
      let displayText  = raw;
      let statusMessage = null;

      if (raw.includes("BOOKING_CONFIRMED:")) {
        const parts = raw.split("BOOKING_CONFIRMED:");
        displayText = parts[0].trim();
        try {
          const booking = JSON.parse(parts[1].trim().split("\n")[0]);
          const result  = await saveBooking(booking);
          statusMessage = result.success
            ? { role: "assistant", content: `✅ **You're booked!** Your appointment is confirmed for **${booking.time} on ${booking.date}**. We'll see you then! If you need to cancel, just come back here and let me know.` }
            : { role: "assistant", content: `⚠️ Sorry, that slot was just taken. ${result.error} Please choose another time.` };
        } catch (_) {}
      }

      if (raw.includes("CANCEL_REQUEST:")) {
        const parts = raw.split("CANCEL_REQUEST:");
        displayText = parts[0].trim();
        try {
          const { name, phone } = JSON.parse(parts[1].trim().split("\n")[0]);
          const result = await cancelBooking(name, phone);
          statusMessage = result.success
            ? { role: "assistant", content: `✅ **Appointment cancelled.** Your **${result.appointment.service}** on **${result.appointment.date} at ${result.appointment.time}** has been removed. Hope to see you again soon!` }
            : { role: "assistant", content: `⚠️ ${result.error} Could you double-check your name and phone number?` };
        } catch (_) {}
      }

      const newMsgs = [...newMessages, { role: "assistant", content: displayText }];
      if (statusMessage) newMsgs.push(statusMessage);
      setMessages(newMsgs);
    } catch (err) {
      setMessages(prev => [...prev, { role: "assistant", content: `⚠️ ${err.message}` }]);
    }
    setLoading(false);
    inputRef.current?.focus();
  };

  const handleKey = (e) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); }
  };

  const renderMd = (text) =>
    text.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>").replace(/\n/g, "<br/>");

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: STYLES }} />
      <div style={{ fontFamily: "'DM Sans', sans-serif", background: "#0d0d0f", height: "100vh", display: "flex", flexDirection: "column", maxWidth: 720, margin: "0 auto" }}>

        {/* Header */}
        <div style={{ background: "#111114", borderBottom: "1px solid rgba(255,255,255,0.07)", padding: "0 24px", height: 60, display: "flex", alignItems: "center", gap: 12, flexShrink: 0 }}>
          <div style={{ width: 36, height: 36, background: "#e85d2a", borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>🔧</div>
          <div>
            <div style={{ fontFamily: "'Bebas Neue'", fontSize: 20, color: "#fff", letterSpacing: 2 }}>{SHOP_NAME}</div>
            <div style={{ fontSize: 11, color: "#22c55e" }}>● AI Assistant — Online</div>
          </div>
        </div>

        {/* Messages */}
        <div style={{ flex: 1, overflowY: "auto", padding: "24px 20px", display: "flex", flexDirection: "column", gap: 12 }}>
          {messages.map((m, i) => (
            <div key={i} className="chat-bubble" style={{ display: "flex", justifyContent: m.role === "user" ? "flex-end" : "flex-start" }}>
              {m.role === "assistant" && (
                <div style={{ width: 30, height: 30, background: "#1e1e22", borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14, marginRight: 8, flexShrink: 0, alignSelf: "flex-end" }}>🔧</div>
              )}
              <div style={{
                maxWidth: "78%", padding: "11px 15px",
                borderRadius: m.role === "user" ? "18px 18px 4px 18px" : "18px 18px 18px 4px",
                background: m.role === "user" ? "#e85d2a" : "#1a1a1e",
                color: m.role === "user" ? "#fff" : "#d4d4d8",
                fontSize: 14, lineHeight: 1.6,
                border: m.role === "assistant" ? "1px solid rgba(255,255,255,0.06)" : "none",
              }} dangerouslySetInnerHTML={{ __html: renderMd(m.content) }} />
            </div>
          ))}
          {loading && (
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <div style={{ width: 30, height: 30, background: "#1e1e22", borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14 }}>🔧</div>
              <div style={{ background: "#1a1a1e", border: "1px solid rgba(255,255,255,0.06)", borderRadius: "18px 18px 18px 4px", padding: "12px 16px", display: "flex", gap: 5 }}>
                <div className="typing-dot" /><div className="typing-dot" /><div className="typing-dot" />
              </div>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>

        {/* Quick prompts */}
        <div style={{ padding: "0 20px 10px", display: "flex", gap: 6, overflowX: "auto", flexShrink: 0 }}>
          {["Book an appointment", "What times are available?", "Cancel my appointment", "How much is an oil change?"].map(q => (
            <button key={q} className="quick-btn" onClick={() => { setInput(q); inputRef.current?.focus(); }}>{q}</button>
          ))}
        </div>

        {/* Input */}
        <div style={{ padding: "12px 20px 20px", borderTop: "1px solid rgba(255,255,255,0.07)", flexShrink: 0 }}>
          <div style={{ display: "flex", gap: 10, alignItems: "flex-end", background: "#1a1a1e", borderRadius: 14, padding: "10px 12px", border: "1px solid rgba(255,255,255,0.08)" }}>
            <textarea
              ref={inputRef}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKey}
              placeholder="Ask about availability, book or cancel an appointment..."
              rows={1}
              style={{ flex: 1, background: "transparent", border: "none", color: "#e4e4e7", fontSize: 14, fontFamily: "'DM Sans', sans-serif", lineHeight: 1.5, paddingTop: 2 }}
            />
            <button className="send-btn" onClick={sendMessage} disabled={!input.trim() || loading}>
              {loading ? "⏳" : "↑"}
            </button>
          </div>
          <div style={{ textAlign: "center", fontSize: 10, color: "#2a2a2e", marginTop: 8 }}>
            {SHOP_NAME} · AI Scheduling
          </div>
        </div>
      </div>
    </>
  );
}
