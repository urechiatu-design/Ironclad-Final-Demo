const APPS_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbzc1BmcBy1vDqlAc9OKKoc_MZG3wR-iSmcj-48APth9MHJovcTscuSzvc7YjQauqlWOmg/exec";

// Normalize date strings so "March 9" and "March 09" both match
function normalizeDate(dateStr) {
  if (!dateStr) return "";
  return dateStr
    .toString()
    .trim()
    // Remove leading zero from day: "March 09" -> "March 9"
    .replace(/(\w+)\s+0(\d),/, "$1 $2,")
    // Normalize extra spaces
    .replace(/\s+/g, " ");
}

export async function POST(request) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return Response.json({ error: "GEMINI_API_KEY is not set." }, { status: 500 });
  }
  try {
    const { messages, systemPrompt } = await request.json();
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: systemPrompt }] },
          contents: messages,
          generationConfig: { maxOutputTokens: 600, temperature: 0.7 },
        }),
      }
    );
    const data = await res.json();
    if (!res.ok || data.error) {
      return Response.json({ error: data.error?.message || "Gemini API error" }, { status: res.status });
    }
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text || "";
    return Response.json({ text });
  } catch (err) {
    return Response.json({ error: err.message }, { status: 500 });
  }
}

export async function GET() {
  try {
    const res  = await fetch(`${APPS_SCRIPT_URL}?action=getAppointments`);
    const data = await res.json();

    // Normalize all dates coming from the sheet
    if (data.appointments) {
      data.appointments = data.appointments.map(a => ({
        ...a,
        date: normalizeDate(a.date),
        time: (a.time || "").toString().trim(),
      }));
    }

    return Response.json(data);
  } catch (err) {
    return Response.json({ error: err.message }, { status: 500 });
  }
}

export async function PUT(request) {
  try {
    const body = await request.json();

    // Normalize date before saving to sheet
    if (body.date) body.date = normalizeDate(body.date);
    if (body.time) body.time = body.time.toString().trim();

    const res  = await fetch(APPS_SCRIPT_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    return Response.json(data);
  } catch (err) {
    return Response.json({ error: err.message }, { status: 500 });
  }
}
