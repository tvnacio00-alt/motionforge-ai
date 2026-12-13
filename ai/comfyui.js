const fs = require("fs");
const path = require("path");

function fillPrompt(value, prompt) {
  if (typeof value === "string") return value.replaceAll("{{prompt}}", prompt);
  if (Array.isArray(value)) return value.map(item => fillPrompt(item, prompt));
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([key, child]) => [key, fillPrompt(child, prompt)]));
  }
  return value;
}

async function generateSceneAsset(scene, directory, index, onProgress = () => {}) {
  const workflowPath = process.env.MOTIONFORGE_COMFYUI_WORKFLOW;
  if (!workflowPath) return null;

  const baseUrl = (process.env.MOTIONFORGE_COMFYUI_URL || "http://127.0.0.1:8188").replace(/\/$/, "");
  const workflow = fillPrompt(
    JSON.parse(fs.readFileSync(workflowPath, "utf8")),
    `${scene.visual_prompt || scene.title}, professional motion graphics background, clean composition, no text`
  );
  const queued = await fetch(`${baseUrl}/prompt`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ prompt: workflow })
  });
  if (!queued.ok) throw new Error(`ComfyUI queue failed (HTTP ${queued.status}); check the server and API workflow JSON.`);
  const { prompt_id: promptId } = await queued.json();
  if (!promptId) throw new Error("ComfyUI did not return a prompt_id.");

  const timeoutMs = Math.max(60_000, Number(process.env.MOTIONFORGE_COMFYUI_TIMEOUT_MS) || 600_000);
  const deadline = Date.now() + timeoutMs;
  let history;
  while (Date.now() < deadline) {
    await new Promise(resolve => setTimeout(resolve, 1500));
    const response = await fetch(`${baseUrl}/history/${encodeURIComponent(promptId)}`);
    if (!response.ok) continue;
    history = await response.json();
    if (history[promptId]?.outputs) break;
    onProgress({ stage: "generating_visuals", progress: 42 });
  }
  const outputs = history?.[promptId]?.outputs;
  if (!outputs) throw new Error(`ComfyUI image generation timed out after ${Math.round(timeoutMs / 1000)} seconds.`);
  const generated = Object.values(outputs).flatMap(output => [
    ...(output.videos || []).map(file => ({ ...file, mediaType: "video" })),
    ...(output.images || []).map(file => ({ ...file, mediaType: "image" }))
  ])[0];
  if (!generated?.filename) throw new Error("ComfyUI workflow completed without a SaveImage or SaveVideo output node.");

  const params = new URLSearchParams({
    filename: generated.filename,
    subfolder: generated.subfolder || "",
    type: generated.type || "output"
  });
  const download = await fetch(`${baseUrl}/view?${params}`);
  if (!download.ok) throw new Error(`ComfyUI image download failed (HTTP ${download.status}).`);
  const extension = path.extname(generated.filename).toLowerCase();
  const allowed = generated.mediaType === "video" ? [".mp4", ".webm", ".mov", ".gif"] : [".png", ".jpg", ".jpeg", ".webp"];
  if (!allowed.includes(extension)) throw new Error(`ComfyUI returned an unsupported ${generated.mediaType} format: ${extension || "unknown"}.`);
  const outputPath = path.join(directory, `scene-${index + 1}-ai${extension}`);
  fs.writeFileSync(outputPath, Buffer.from(await download.arrayBuffer()));
  return { path: outputPath, type: generated.mediaType };
}

module.exports = { generateSceneAsset };
