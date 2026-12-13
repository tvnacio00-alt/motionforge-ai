const fs = require("fs");
const path = require("path");

function localScriptProvider({ idea, duration, language }) {
  const normalized = String(idea || "").trim();
  const subject = normalized || "Motor de combustión interna";
  const seconds = Math.max(30, Math.min(300, Number(duration) || 30));
  const sceneDuration = seconds / 5;
  const isEs = language.startsWith("es");
  const narrations = isEs ? [
    `Todo comienza dentro del cilindro: una mezcla de aire y combustible se comprime en un espacio preciso.`,
    `Cuando alcanza el punto adecuado, la chispa enciende la mezcla y la presión empuja el pistón hacia abajo.`,
    `Ese movimiento lineal gira la biela y hace girar el cigüeñal, convirtiendo la fuerza en movimiento continuo.`,
    `Las válvulas controlan el momento exacto de entrada y salida mientras el sistema completa cada ciclo.`,
    `Finalmente, cuatro tiempos coordinados transforman la energía química en potencia útil. Así funciona ${subject}.`
  ] : [
    `Every cycle begins inside the cylinder, where air and fuel are compressed into a precise space.`,
    `At the right moment, ignition creates rapid pressure that drives the piston downward.`,
    `The connecting rod transfers this linear motion into rotation at the crankshaft.`,
    `Valve timing controls exactly when air enters and exhaust leaves the combustion chamber.`,
    `These coordinated strokes transform chemical energy into useful mechanical power.`
  ];
  return {
    title: subject,
    resolution: "1920x1080",
    fps: 30,
    language,
    duration: seconds,
    artDirection: { palette: ["#080B12", "#8B5CF6", "#22D3EE", "#F8FAFC"], typography: "Inter", grain: 0.08 },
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
  const endpoint = process.env.MOTIONFORGE_OPENAI_BASE_URL;
  if (endpoint && process.env.MOTIONFORGE_OPENAI_API_KEY) {
    const response = await fetch(`${endpoint.replace(/\/$/, "")}/chat/completions`, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${process.env.MOTIONFORGE_OPENAI_API_KEY}` },
      body: JSON.stringify({
        model: process.env.MOTIONFORGE_OPENAI_MODEL || "gpt-4o-mini",
        temperature: 0.7,
        response_format: { type: "json_object" },
        messages: [{ role: "system", content: "Return only valid scene JSON for a motion graphics video." }, { role: "user", content: params.idea }]
      })
    });
    if (response.ok) {
      const data = await response.json();
      try { return JSON.parse(data.choices[0].message.content); } catch {}
    }
  }
  return localScriptProvider(params);
}

module.exports = { createScript, localScriptProvider };
