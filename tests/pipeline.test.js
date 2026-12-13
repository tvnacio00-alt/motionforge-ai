const test = require("node:test");
const assert = require("node:assert/strict");
const { localScriptProvider } = require("../ai/providers");
const { validateProject } = require("../scene_builder/schema");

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
