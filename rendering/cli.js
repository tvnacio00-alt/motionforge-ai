const { localScriptProvider } = require("../ai/providers");
const { renderProject } = require("./pipeline");
const path = require("path");

(async () => {
  const project = localScriptProvider({
    idea: process.argv[2] || "Explica cómo funciona el motor de combustión interna",
    duration: 30,
    language: "es-MX"
  });
  const out = path.resolve(process.argv[3] || "storage/projects/cli-demo");
  const result = await renderProject(project, out);
  console.log(JSON.stringify(result));
})().catch(error => { console.error(error); process.exit(1); });
