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
  const [style, setStyle] = useState("cinematic");
  const [templates, setTemplates] = useState([]);
  const [job, setJob] = useState(null);
  const [projects, setProjects] = useState([]);
  const [selectedView, setSelectedView] = useState("create");

  useEffect(() => {
    fetch("/api/templates").then(response => response.json()).then(setTemplates).catch(() => setTemplates([]));
  }, []);
  useEffect(() => {
    if (selectedView !== "projects") return;
    fetch("/api/projects").then(response => response.json()).then(setProjects).catch(() => setProjects([]));
  }, [selectedView, job?.status]);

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
      body: JSON.stringify({ idea, duration, language: voice, templateId: style })
    });
    setJob(await response.json());
  }

  const busy = job && !["completed", "failed"].includes(job.status);

  return (
    <div className="app">
      <aside>
        <div className="brand"><div className="mark">M</div><span>MOTIONFORGE</span></div>
        <nav>
          <button className={selectedView === "create" ? "active" : ""} onClick={() => setSelectedView("create")}><Icon name="grid" /><span>Crear</span></button>
          <button className={selectedView === "projects" ? "active" : ""} onClick={() => setSelectedView("projects")}><Icon name="folder" /><span>Proyectos</span></button>
          <button className={selectedView === "examples" ? "active" : ""} onClick={() => setSelectedView("examples")}><Icon name="play" /><span>Ejemplos</span></button>
          <button className={selectedView === "templates" ? "active" : ""} onClick={() => setSelectedView("templates")}><Icon name="spark" /><span>Plantillas</span></button>
          <button className={selectedView === "settings" ? "active" : ""} onClick={() => setSelectedView("settings")}><Icon name="sliders" /><span>Modelos</span></button>
        </nav>
        <div className="gpu"><span></span><div><b>Render local</b><small>FFmpeg requerido</small></div></div>
      </aside>

      <main>
        <header><div><span className="eyebrow">ESTUDIO</span><h1>{selectedView === "settings" ? "Modelos y proveedores" : selectedView === "templates" ? "Plantillas visuales" : selectedView === "projects" ? "Tus proyectos" : selectedView === "examples" ? "Ejemplos MotionForge" : "Nuevo video"}</h1></div><div className="actions">{selectedView === "create" && <button className="primary" onClick={createVideo} disabled={busy}>Generar video</button>}</div></header>
        {selectedView === "settings" ? <Settings /> : selectedView === "templates" ? <section className="templateGrid">{templates.map(template => <button key={template.id} className={`templateCard ${style === template.id ? "chosen" : ""}`} onClick={() => { setStyle(template.id); setSelectedView("create"); }}><div className="swatches">{template.palette?.slice(1, 4).map(color => <i key={color} style={{background: color}} />)}</div><b>{template.name}</b><span>{template.description}</span></button>)}</section> : selectedView === "projects" ? <section className="projectGrid">{projects.length ? projects.map(project => <article className="projectCard" key={project.id}>{project.video ? <video controls preload="metadata" src={project.video} /> : <div className="projectPlaceholder">MOTIONFORGE<br/><small>{project.status}</small></div>}<div><b>{project.title}</b><small>{new Date(project.createdAt).toLocaleString()}</small>{project.video && <a href={project.video} download>Descargar MP4</a>}</div></article>) : <div className="emptyState">Aún no hay proyectos generados. Crea tu primer video desde la pestaña Crear.</div>}</section> : selectedView === "examples" ? <Examples /> :
        <section className="workspace">
          <div className="composer">
            <label>¿Qué quieres explicar?</label>
            <textarea value={idea} onChange={e => setIdea(e.target.value)} />
            <div className="controls">
              <label>Duración<select value={duration} onChange={e => setDuration(Number(e.target.value))}><option value="30">30 segundos</option><option value="60">60 segundos</option></select></label>
              <label>Idioma y voz<select value={voice} onChange={e => setVoice(e.target.value)}><option value="es-MX">Español · México</option><option value="es">Español · España</option><option value="en">English</option></select></label>
              <label>Plantilla<select value={style} onChange={e => setStyle(e.target.value)}>{templates.map(template => <option key={template.id} value={template.id}>{template.name}</option>)}</select></label>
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
        </section>}
      </main>
    </div>
  );
}

function Settings() {
  const [providers, setProviders] = useState(null);
  const [health, setHealth] = useState(null);
  useEffect(() => {
    fetch("/api/providers").then(response => response.json()).then(setProviders).catch(() => setProviders(null));
    fetch("/api/health").then(response => response.json()).then(setHealth).catch(() => setHealth(null));
  }, []);
  return <section className="settings">
    <h2>Disponibles en esta instalación</h2>
    <div className="providerRow"><b>Render FFmpeg</b><span>{health?.tools?.ffmpeg || "Comprobando…"}</span></div>
    <div className="providerRow"><b>Voz local</b><span>{health?.tools?.tts || "Comprobando…"} · eSpeak NG o Windows SAPI</span></div>
    <div className="providerRow"><b>Plantillas</b><span>Cinemático, ciencia, editorial y neón</span></div>
    <h2>Proveedores opcionales</h2>
    <p>Configúralos con variables de entorno y reinicia el servidor. No se descargan modelos automáticamente.</p>
    <pre>MOTIONFORGE_OLLAMA_URL=http://localhost:11434{`\n`}MOTIONFORGE_OLLAMA_MODEL=llama3.2{`\n`}MOTIONFORGE_OPENAI_BASE_URL=https://api.openai.com/v1{`\n`}MOTIONFORGE_OPENAI_API_KEY=tu-clave</pre>
    <div className="providerRow"><b>Guion local</b><span>{providers?.reasoning?.local || "Sin conexión"} · esquema genérico</span></div>
    <div className="providerRow"><b>Ollama</b><span>{providers?.reasoning?.ollama || "Sin conexión"}</span></div>
    <div className="providerRow"><b>API compatible con OpenAI</b><span>{providers?.reasoning?.openaiCompatible || "Sin conexión"}</span></div>
    <div className="providerRow"><b>ComfyUI · imagen/video</b><span>{providers?.visual?.comfyui || "not configured"} · workflow API local</span></div>
    <div className="providerRow"><b>Wan / LTX</b><span>Disponibles mediante workflows de ComfyUI; pesos aparte</span></div>
    <div className="providerRow"><b>Modelos .pth</b><span>Coqui: {providers?.tts?.coqui || "sin conexión"} · requiere ruta y config</span></div>
    <p><a href="/MODEL_CATALOG.md" target="_blank" rel="noreferrer">Catálogo de modelos, enlaces y licencias</a></p>
  </section>;
}

function Examples() {
  const examples = [
    { title: "El pulpo tiene tres corazones", slug: "tres-corazones-del-pulpo" },
    { title: "¿Puede llover diamantes en Neptuno?", slug: "diamantes-en-neptuno" },
    { title: "¿Por qué Venus es el planeta más caliente?", slug: "venus-planeta-mas-caliente" },
    { title: "¿Por qué vemos el relámpago antes del trueno?", slug: "por-que-suena-el-trueno" }
  ];
  return <section className="projectGrid">{examples.map(example => {
    const video = `/examples/${example.slug}/motionforge-output.mp4`;
    return <article className="projectCard" key={example.slug}><video controls preload="metadata" src={video} /><div><b>{example.title}</b><a href={video} download>Descargar MP4</a><a href={`/examples/${example.slug}/captions.srt`} download>Subtítulos SRT</a></div></article>;
  })}</section>;
}

createRoot(document.getElementById("root")).render(<App />);
