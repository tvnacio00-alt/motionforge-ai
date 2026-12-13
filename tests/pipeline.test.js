const test = require("node:test");
const assert = require("node:assert/strict");
const { localScriptProvider } = require("../ai/providers");
const { validateProject } = require("../scene_builder/schema");
const { getTemplate } = require("../templates");
const { svgScene, resolveCommand, toolError } = require("../rendering/pipeline");

test("local provider creates a valid five-scene project", () => {
  const project = localScriptProvider({
    idea: "Explica cómo funciona el motor de combustión interna",
    duration: 30,
    language: "es-MX"
  });
  assert.equal(project.scenes.length, 5);
  assert.equal(project.duration, 30);
  assert.deepEqual(validateProject(project), []);
});

test("template selection changes the exported scene palette", () => {
  const project = localScriptProvider({ idea: "Volcanes", duration: 30, language: "es-MX", templateId: "editorial" });
  assert.equal(project.artDirection.id, "editorial");
  assert.match(svgScene(project.scenes[0], 0, project.artDirection), /#FB923C/);
});

test("SVG scenes animate and escape user text", () => {
  const scene = { title: "Rayo & trueno", narration: "Luz < sonido", animation: "particles_burst" };
  const opening = svgScene(scene, 0, {}, { progress: 0 });
  const closing = svgScene(scene, 0, {}, { progress: 1 });
  assert.match(opening, /RAYO &amp; TRUENO/);
  assert.match(opening, /Luz &lt; sonido/);
  assert.notEqual(opening, closing);
});

test("duration validation rejects mismatched scene timelines", () => {
  const project = localScriptProvider({ idea: "Volcanes", duration: 30, language: "es-MX" });
  project.scenes[0].duration = 5;
  assert.ok(validateProject(project).some(error => error.includes("durations must add up")));
});

test("FFmpeg can be configured explicitly and missing binary has Windows guidance", () => {
  const previous = process.env.MOTIONFORGE_FFMPEG_PATH;
  process.env.MOTIONFORGE_FFMPEG_PATH = "C:\\tools\\ffmpeg\\bin\\ffmpeg.exe";
  assert.equal(resolveCommand("ffmpeg"), process.env.MOTIONFORGE_FFMPEG_PATH);
  if (previous === undefined) delete process.env.MOTIONFORGE_FFMPEG_PATH;
  else process.env.MOTIONFORGE_FFMPEG_PATH = previous;
  const error = toolError("ffmpeg", Object.assign(new Error("not found"), { code: "ENOENT" }));
  assert.match(error.message, /winget install/);
  assert.match(error.message, /MOTIONFORGE_FFMPEG_PATH/);
});
