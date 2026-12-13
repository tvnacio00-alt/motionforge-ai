function validateProject(project) {
  const errors = [];
  if (!project || typeof project !== "object") return ["Project must be an object"];
  if (!project.title) errors.push("Missing title");
  if (!Array.isArray(project.scenes) || project.scenes.length !== 5) errors.push("A project must contain five scenes");
  if (project.scenes) project.scenes.forEach((scene, i) => {
    if (!scene.id || !scene.narration) errors.push(`Scene ${i + 1} is incomplete`);
    if (!Number.isFinite(scene.duration) || scene.duration <= 0) errors.push(`Scene ${i + 1} has invalid duration`);
  });
  return errors;
}
module.exports = { validateProject };
