const express = require("express");
const cors = require("cors");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");
const { createScript } = require("../ai/providers");
const { validateProject } = require("../scene_builder/schema");
const { renderProject, probeCommand } = require("../rendering/pipeline");
const { templates, getTemplate } = require("../templates");

const app = express();
app.use(cors());
app.use(express.json({ limit: "2mb" }));

const root = path.resolve(__dirname, "..");
const projectsDir = path.join(root, "storage", "projects");
const distDir = path.join(root, "frontend", "dist");
fs.mkdirSync(projectsDir, { recursive: true });

const jobs = new Map();

app.get("/api/health", async (req, res) => {
  const ffmpeg = await probeCommand("ffmpeg");
  const tts = process.platform === "win32" || await probeCommand("espeak-ng");
  res.json({ status: "ok", tools: { ffmpeg: ffmpeg ? "available" : "missing", tts: tts ? "available" : "missing" } });
});

app.post("/api/projects", async (req, res) => {
  const id = crypto.randomUUID();
  const projectDir = path.join(projectsDir, id);
  fs.mkdirSync(projectDir, { recursive: true });
  const job = { id, status: "queued", progress: 0, stage: "idea", projectDir, error: null };
  jobs.set(id, job);

  res.status(202).json(job);
  (async () => {
    try {
      job.status = "running";
      job.stage = "analysis";
      job.progress = 8;
      fs.writeFileSync(path.join(projectDir, "request.json"), JSON.stringify(req.body, null, 2));
      job.stage = "script";
      job.progress = 18;
      const project = await createScript({
        idea: req.body.idea,
        duration: req.body.duration || 30,
        language: req.body.language || "es-MX",
        templateId: req.body.templateId
      });
      const errors = validateProject(project);
      if (errors.length) throw new Error(errors.join("; "));
      if (req.body.templateId) project.artDirection = { ...getTemplate(req.body.templateId), typography: "Inter" };
      fs.writeFileSync(path.join(projectDir, "project.json"), JSON.stringify(project, null, 2));
      job.project = project;

      job.stage = "storyboard";
      job.progress = 28;
      job.stage = "art_direction";
      job.progress = 38;
      const output = await renderProject(project, projectDir, update => {
        job.stage = update.stage;
        job.progress = update.progress;
      });
      job.stage = "finalizing";
      job.progress = 96;
      job.status = "completed";
      job.progress = 100;
      job.stage = "video_ready";
      job.output = {
        video: `/storage/projects/${id}/${path.basename(output.video)}`,
        subtitles: `/storage/projects/${id}/${path.basename(output.subtitles)}`
      };
    } catch (error) {
      job.status = "failed";
      job.error = error.message;
      fs.writeFileSync(path.join(projectDir, "error.log"), String(error.stack || error.message));
    }
  })();
});

app.get("/api/projects", (req, res) => {
  const projects = fs.readdirSync(projectsDir, { withFileTypes: true })
    .filter(entry => entry.isDirectory())
    .map(entry => {
      const directory = path.join(projectsDir, entry.name);
      const projectFile = path.join(directory, "project.json");
      if (!fs.existsSync(projectFile)) return null;
      const project = JSON.parse(fs.readFileSync(projectFile, "utf8"));
      const video = path.join(directory, "motionforge-output.mp4");
      const stats = fs.statSync(projectFile);
      return {
        id: entry.name,
        title: project.title,
        createdAt: stats.mtime.toISOString(),
        status: fs.existsSync(video) ? "completed" : fs.existsSync(path.join(directory, "error.log")) ? "failed" : "in_progress",
        video: fs.existsSync(video) ? `/storage/projects/${entry.name}/motionforge-output.mp4` : null,
        subtitles: fs.existsSync(path.join(directory, "captions.srt")) ? `/storage/projects/${entry.name}/captions.srt` : null
      };
    })
    .filter(Boolean)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  res.json(projects);
});

app.get("/api/projects/:id", (req, res) => {
  const job = jobs.get(req.params.id);
  if (!job) return res.status(404).json({ error: "Project not found" });
  res.json(job);
});

app.get("/api/providers", (req, res) => res.json({
  reasoning: {
    local: "generic-outline",
    ollama: process.env.MOTIONFORGE_OLLAMA_URL ? "configured" : "not configured",
    openaiCompatible: process.env.MOTIONFORGE_OPENAI_BASE_URL ? "configured" : "not configured"
  },
  tts: {
    engine: process.env.MOTIONFORGE_TTS_ENGINE || (process.platform === "win32" ? "Windows SAPI/eSpeak NG" : "eSpeak NG"),
    piper: process.env.MOTIONFORGE_PIPER_MODEL ? "configured" : "not configured",
    coqui: process.env.MOTIONFORGE_COQUI_MODEL && process.env.MOTIONFORGE_COQUI_CONFIG ? "configured" : "not configured"
  },
  visual: {
    engine: "SVG motion graphics",
    status: "available",
    comfyui: process.env.MOTIONFORGE_COMFYUI_WORKFLOW ? "configured" : "not configured"
  },
  optional: { kokoro: "not connected" }
}));
app.get("/api/templates", (req, res) => res.json(templates));

app.use("/storage", express.static(path.join(root, "storage")));
app.use("/examples", express.static(path.join(root, "examples")));
app.get("/MODEL_CATALOG.md", (req, res) => res.sendFile(path.join(root, "MODEL_CATALOG.md")));
app.use(express.static(distDir));
app.get(/^(?!\/api|\/storage).*/, (req, res) => res.sendFile(path.join(distDir, "index.html")));

const port = Number(process.env.PORT || 4173);
app.listen(port, () => console.log(`MOTIONFORGE AI listening on http://localhost:${port}`));
