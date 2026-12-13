const path = require("path");
const { renderProject } = require("../rendering/pipeline");

const examples = [
  {
    slug: "tres-corazones-del-pulpo",
    title: "El pulpo tiene tres corazones",
    language: "es-MX",
    scenes: [
      ["Una criatura del océano tiene una anatomía que parece de ciencia ficción: el pulpo cuenta con tres corazones.", "Tres corazones"],
      ["Dos corazones branquiales envían sangre hacia las branquias, donde el cuerpo toma el oxígeno del agua.", "Dos hacia branquias"],
      ["Después, el corazón sistémico impulsa la sangre oxigenada al resto del cuerpo.", "Uno al cuerpo"],
      ["Su sangre es azulada porque usa hemocianina, una molécula con cobre para transportar oxígeno.", "Sangre azul"],
      ["Y hay una curiosidad más: al nadar, el corazón principal puede dejar de latir por un momento. Por eso el pulpo suele preferir caminar por el fondo.", "Camina, no corre"]
    ]
  },
  {
    slug: "diamantes-en-neptuno",
    title: "¿Puede llover diamantes en Neptuno?",
    language: "es-MX",
    scenes: [
      ["En Neptuno, muy lejos del Sol, podría ocurrir una lluvia extraordinaria: diamantes cayendo dentro del planeta.", "Lluvia de diamantes"],
      ["La atmósfera contiene metano, una molécula formada por carbono e hidrógeno.", "Carbono en metano"],
      ["A grandes profundidades, la presión y el calor aumentan enormemente y pueden separar el carbono.", "Presión extrema"],
      ["En experimentos de laboratorio, condiciones intensas han permitido observar carbono formando diminutos diamantes.", "Carbono cristalizado"],
      ["Los cristales podrían hundirse hacia el interior. Es una hipótesis científica fascinante, aunque todavía no se ha observado directamente en Neptuno.", "Una hipótesis real"]
    ]
  }
];

(async () => {
  for (const example of examples) {
    const project = {
      title: example.title,
      resolution: "1920x1080",
      fps: 30,
      language: example.language,
      duration: 30,
      artDirection: { palette: ["#080B12", "#8B5CF6", "#22D3EE", "#F8FAFC"], typography: "Inter", grain: 0.08 },
      scenes: example.scenes.map(([narration, title], index) => ({
        id: index + 1,
        title,
        duration: 6,
        narration,
        visual_type: example.slug === "tres-corazones-del-pulpo" ? "octopus-science" : "neptune-science",
        animation: ["camera_dolly_in", "particles_burst", "mechanical_rotation", "mask_reveal", "camera_orbit"][index],
        visual_prompt: `Cinematic scientific motion graphics: ${title}`,
        transition: "crossfade",
        audio: { voice: "es-MX", music: "ambient-tech", sfx: "impact-soft" }
      }))
    };
    const out = path.resolve(__dirname, example.slug);
    const rendered = await renderProject(project, out);
    console.log(`${example.title}: ${rendered.video}`);
  }
})().catch(error => { console.error(error); process.exit(1); });
