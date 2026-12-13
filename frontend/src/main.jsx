import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";

function Icon({ name }) {
  const paths = {
    spark: "M12 2l1.8 5.2L19 9l-5.2 1.8L12 16l-1.8-5.2L5 9l5.2-1.8L12 2z",
    grid: "M4 4h6v6H4zm10 0h6v6h-6zM4 14h6v6H4zm10 0h6v6h-6z",
    folder: "M3 6h7l2 2h9v11H3z",
    sliders: "M4 7h16M4 17h16M8 4v6m8 4v6",
    play: "M8 5l11 7-11 7z"
  };
  return <svg viewBox="0 0 24 24" fill={name === "play" ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8"><path d={paths[name]} /></svg>;
}

function App() {
  const [idea, setIdea] = useState("Explica cómo funciona el motor de combustión interna");
  const [duration, setDuration] = useState(30);
  const [voice, setVoice] = useState("es-MX");
  const [style, setStyle] = useState("Motion Graphics técnico");
  const [job, setJob] = useState(null);

  useEffect(() => {
    if (!job || job.status === "completed" || job.status === "failed") return;
    const timer = setInterval(async () => {
      const response = await fetch(`/api/projects/${job.id}`);
      if (response.ok) setJob(await response.json());
    }, 1200);
    return () => clearInterval(timer);
  }, [job?.id, job?.status]);

  async function createVideo() {
    const response = await fetch("/api/projects", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ idea, duration, language: voice, style })
    });
    setJob(await response.json());
  }

  const busy = job && !["completed", "failed"].includes(job.status);

  return (
    <div className="app">
      <aside>
        <div className="brand"><div className="mark">M</div><span>MOTIONFORGE</span></div>
        <nav>
          <button className="active"><Icon name="grid" /><span>Crear</span></button>
          <button><Icon name="folder" /><span>Proyectos</span></button>
          <button><Icon name="spark" /><span>Plantillas</span></button>
          <button><Icon name="sliders" /><span>Configuración</span></button>
        </nav>
        <div className="gpu"><span></span><div><b>Motor local</b><small>CPU activo</small></div></div>
      </aside>

      <main>
        <header><div><span className="eyebrow">ESTUDIO</span><h1>Nuevo video</h1></div><div className="actions"><button className="icon">•••</button><button className="primary" onClick={createVideo} disabled={busy}>Generar video</button></div></header>
        <section className="workspace">
          <div className="composer">
            <label>¿Qué quieres explicar?</label>
            <textarea value={idea} onChange={e => setIdea(e.target.value)} />
            <div className="controls">
              <label>Duración<select value={duration} onChange={e => setDuration(Number(e.target.value))}><option value="30">30 segundos</option><option value="60">60 segundos</option></select></label>
              <label>Idioma y voz<select value={voice} onChange={e => setVoice(e.target.value)}><option value="es-MX">Español · México</option><option value="es">Español · España</option><option value="en">English</option></select></label>
              <label>Estilo<select value={style} onChange={e => setStyle(e.target.value)}><option>Motion Graphics técnico</option><option>Cinematográfico</option><option>Infografía educativa</option></select></label>
            </div>
            {busy && <div className="progress"><div className="progressHead"><span>{job.stage.replaceAll("_", " ")}</span><b>{job.progress}%</b></div><div className="track"><i style={{width: `${job.progress}%`}} /></div></div>}
            {job?.status === "failed" && <div className="error">{job.error}</div>}
          </div>

          <div className="preview">
            {job?.status === "completed" ? (
              <video controls src={job.output.video} poster="" />
            ) : (
              <div className="stage">
                <div className="orb"></div><div className="ring ring1"></div><div className="ring ring2"></div>
                <span className="stageTitle">MOTIONFORGE</span>
                <div className="stagePill">Vista previa</div>
              </div>
            )}
            {job?.status === "completed" && <a className="download" href={job.output.video} download>Descargar MP4</a>}
          </div>
        </section>
      </main>
    </div>
  );
}

createRoot(document.getElementById("root")).render(<App />);
