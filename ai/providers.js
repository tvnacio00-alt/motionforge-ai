const { getTemplate } = require("../templates");

function localScriptProvider({ idea, duration, language, templateId }) {
  const normalized = String(idea || "").trim();
  const subject = normalized || "Motor de combustión interna";
  const seconds = Math.max(30, Math.min(300, Number(duration) || 30));
  const sceneDuration = seconds / 5;
  const isEs = language.startsWith("es");
  const narrations = isEs ? [
    `Para empezar, definamos qué significa ${subject} y por qué merece nuestra atención.`,
    `La clave está en observar sus elementos principales y el papel que cumple cada uno.`,
    `Cuando esos elementos interactúan, se produce el proceso que explica cómo funciona ${subject}.`,
    `El contexto y las condiciones cambian el resultado; por eso conviene mirar el sistema completo.`,
    `Con esta introducción general, podemos entender mejor ${subject} y las preguntas que todavía nos invita a explorar.`
  ] : [
    `First, let's define what ${subject} means and why it matters.`,
    `The key is to look at its main elements and the role each one plays.`,
    `When those elements interact, they create the process behind how ${subject} works.`,
    `Context and conditions can change the outcome, so it helps to look at the whole system.`,
    `This overview gives us a starting point for understanding ${subject} and the questions it raises.`
  ];
  return {
    title: subject,
    resolution: "1920x1080",
    fps: 30,
    language,
    duration: seconds,
    artDirection: { ...getTemplate(templateId), typography: "Inter", grain: 0.08 },
    scenes: narrations.map((narration, i) => ({
      id: i + 1,
      title: ["Compresión", "Ignición", "Movimiento", "Sincronización", "Potencia"][i],
      duration: Number(sceneDuration.toFixed(2)),
      narration,
      visual_type: ["kinetic_infographic", "cinematic_particle", "technical_diagram", "valve_animation", "hero_summary"][i],
      animation: ["camera_dolly_in", "particles_burst", "mechanical_rotation", "mask_reveal", "camera_orbit"][i],
      visual_prompt: `Technical cinematic motion graphics about ${subject}`,
      transition: i === 4 ? "fade" : "crossfade",
      audio: { voice: "es-MX-daniel", music: "ambient-tech", sfx: "impact-soft" }
    }))
  };
}

async function createScript(params) {
  const ollama = process.env.MOTIONFORGE_OLLAMA_URL;
  const endpoint = ollama || process.env.MOTIONFORGE_OPENAI_BASE_URL;
  const model = ollama ? process.env.MOTIONFORGE_OLLAMA_MODEL : process.env.MOTIONFORGE_OPENAI_MODEL;
  if (endpoint && (ollama || process.env.MOTIONFORGE_OPENAI_API_KEY)) {
    const url = ollama
      ? `${endpoint.replace(/\/$/, "")}/api/chat`
      : `${endpoint.replace(/\/$/, "")}/chat/completions`;
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        ...(ollama ? {} : { authorization: `Bearer ${process.env.MOTIONFORGE_OPENAI_API_KEY}` })
      },
      body: JSON.stringify(ollama ? {
        model: model || "llama3.2",
        stream: false,
        format: "json",
        messages: [{ role: "system", content: "Return JSON with title, resolution, fps, language, duration, artDirection and exactly five scenes. Each scene needs id, title, duration, narration, visual_type, animation, visual_prompt and transition. Write accurate, concise narration in the requested language. Total scene durations must equal requested duration." }, { role: "user", content: JSON.stringify(params) }]
      } : {
        model: model || "gpt-4o-mini",
        temperature: 0.7,
        response_format: { type: "json_object" },
        messages: [{ role: "system", content: "Return JSON with title, resolution, fps, language, duration, artDirection and exactly five scenes. Each scene needs id, title, duration, narration, visual_type, animation, visual_prompt and transition. Write accurate, concise narration in the requested language. Total scene durations must equal requested duration." }, { role: "user", content: JSON.stringify(params) }]
      })
    });
    if (!response.ok) throw new Error(`Script provider returned HTTP ${response.status}`);
    const data = await response.json();
    const content = ollama ? data.message?.content : data.choices?.[0]?.message?.content;
    try { return JSON.parse(content); }
    catch { throw new Error("Script provider returned invalid JSON"); }
  }
  return localScriptProvider(params);
}

module.exports = { createScript, localScriptProvider };
