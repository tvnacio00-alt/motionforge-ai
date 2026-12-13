const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const http = require("http");
const { generateSceneAsset } = require("../ai/comfyui");

test("ComfyUI adapter substitutes scene prompts and downloads images or generated clips", async () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "motionforge-comfy-"));
  const workflowPath = path.join(directory, "workflow.json");
  fs.writeFileSync(workflowPath, JSON.stringify({ "1": { class_type: "TextEncode", inputs: { text: "{{prompt}}" } } }));
  const requests = [];
  const server = http.createServer(async (req, res) => {
    if (req.method === "POST" && req.url === "/prompt") {
      let body = "";
      for await (const chunk of req) body += chunk;
      const { prompt } = JSON.parse(body);
      requests.push(prompt["1"].inputs.text);
      const promptId = requests.length === 1 ? "prompt-image" : "prompt-video";
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify({ prompt_id: promptId }));
      return;
    }
    if (req.url.startsWith("/history/")) {
      const isVideo = req.url.endsWith("prompt-video");
      const outputs = isVideo
        ? { "2": { videos: [{ filename: "scene.mp4", type: "output" }] } }
        : { "2": { images: [{ filename: "scene.png", type: "output" }] } };
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify({ [isVideo ? "prompt-video" : "prompt-image"]: { outputs } }));
      return;
    }
    if (req.url.startsWith("/view?")) {
      res.writeHead(200, { "content-type": "application/octet-stream" });
      res.end(req.url.includes("scene.mp4") ? Buffer.from("mock-video") : Buffer.from("mock-image"));
      return;
    }
    res.writeHead(404).end();
  });

  const previousUrl = process.env.MOTIONFORGE_COMFYUI_URL;
  const previousWorkflow = process.env.MOTIONFORGE_COMFYUI_WORKFLOW;
  const previousTimeout = process.env.MOTIONFORGE_COMFYUI_TIMEOUT_MS;
  try {
    await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
    process.env.MOTIONFORGE_COMFYUI_URL = `http://127.0.0.1:${server.address().port}`;
    process.env.MOTIONFORGE_COMFYUI_WORKFLOW = workflowPath;
    process.env.MOTIONFORGE_COMFYUI_TIMEOUT_MS = "60000";
    const scene = { title: "Planeta", visual_prompt: "un planeta azul" };
    const image = await generateSceneAsset(scene, directory, 0);
    const video = await generateSceneAsset(scene, directory, 1);
    assert.equal(image.type, "image");
    assert.equal(video.type, "video");
    assert.equal(fs.readFileSync(image.path, "utf8"), "mock-image");
    assert.equal(fs.readFileSync(video.path, "utf8"), "mock-video");
    assert.match(requests[0], /un planeta azul/);
    assert.equal(requests.length, 2);
  } finally {
    if (previousUrl === undefined) delete process.env.MOTIONFORGE_COMFYUI_URL;
    else process.env.MOTIONFORGE_COMFYUI_URL = previousUrl;
    if (previousWorkflow === undefined) delete process.env.MOTIONFORGE_COMFYUI_WORKFLOW;
    else process.env.MOTIONFORGE_COMFYUI_WORKFLOW = previousWorkflow;
    if (previousTimeout === undefined) delete process.env.MOTIONFORGE_COMFYUI_TIMEOUT_MS;
    else process.env.MOTIONFORGE_COMFYUI_TIMEOUT_MS = previousTimeout;
    await new Promise(resolve => server.close(resolve));
    fs.rmSync(directory, { recursive: true, force: true });
  }
});
