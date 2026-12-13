const express = require("express");
const cors = require("cors");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");
const { createScript } = require("../ai/providers");
const { validateProject } = require("../scene_builder/schema");
const { renderProject } = require("../rendering/pipeline");

const app = express();
app.use(cors());
app.use(express.json({ limit: "2mb" }));

const root = path.resolve(__dirname, "..");
const projectsDir = path.join(root, "storage", "projects");
const distDir = path.join(root, "frontend", "dist");
fs.mkdirSync(projectsDir, { recursive: true });

const jobs = new Map();

app.get("/api/health", (req, res) => res.json({
  status: "ok",
  tools: { ffmpeg: "available", espeak: "available", comfyui: "not connected" }
}));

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
        language: req.body.language || "es-MX"
      });
      const errors = validateProject(project);
      if (errors.length) throw new Error(errors.join("; "));
      fs.writeFileSync(path.join(projectDir, "project.json"), JSON.stringify(project, null, 2));
      job.project = project;

      job.stage = "storyboard";
      job.progress = 28;
      job.stage = "art_direction";
      job.progress = 38;
      job.stage = "voice";
      job.progress = 48;
      job.stage = "render_scenes";
      job.progress = 58;
      const output = await renderProject(project, projectDir);
      job.stage = "mixing";
      job.progress = 82;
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

app.get("/api/projects/:id", (req, res) => {
  const job = jobs.get(req.params.id);
  if (!job) return res.status(404).json({ error: "Project not found" });
  res.json(job);
});

app.get("/api/providers", (req, res) => res.json({
  reasoning: ["local-structured", "OpenAI-compatible", "Ollama"],
  tts: ["espeak-ng", "Kokoro", "Piper", "Coqui", "External"],
  visual: ["programmatic-svg", "ComfyUI", "Wan 2.2", "LTX Video"],
  animation: ["FFmpeg motion", "Remotion", "Motion Canvas", "Three.js", "Blender", "Manim"]
}));

app.use("/storage", express.static(path.join(root, "storage")));
app.use(express.static(distDir));
app.get(/^(?!\/api|\/storage).*/, (req, res) => res.sendFile(path.join(distDir, "index.html")));

const port = Number(process.env.PORT || 4173);
app.listen(port, () => console.log(`MOTIONFORGE AI listening on http://localhost:${port}`));
