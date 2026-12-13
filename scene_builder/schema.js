function validateProject(project) {
  const errors = [];
  if (!project || typeof project !== "object") return ["Project must be an object"];
  if (!project.title) errors.push("Missing title");
  if (!Array.isArray(project.scenes) || project.scenes.length !== 5) errors.push("A project must contain five scenes");
  if (project.scenes) project.scenes.forEach((scene, i) => {
    if (!scene.id || !scene.title || !scene.narration) errors.push(`Scene ${i + 1} is incomplete`);
    if (!Number.isFinite(scene.duration) || scene.duration <= 0) errors.push(`Scene ${i + 1} has invalid duration`);
  });
  if (Array.isArray(project.scenes) && Number.isFinite(project.duration)) {
    const total = project.scenes.reduce((sum, scene) => sum + (Number(scene.duration) || 0), 0);
    if (Math.abs(total - project.duration) > 0.1) errors.push("Scene durations must add up to project duration");
  }
  return errors;
}
module.exports = { validateProject };
