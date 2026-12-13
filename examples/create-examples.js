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
  },
  {
    slug: "venus-planeta-mas-caliente",
    title: "¿Por qué Venus es el planeta más caliente?",
    language: "es-MX",
    scenes: [
      ["Mercurio es el planeta más cercano al Sol, pero no es el más caliente.", "Mercurio no gana"],
      ["Venus está cubierto por una atmósfera muy densa, compuesta sobre todo de dióxido de carbono.", "Una atmósfera densa"],
      ["La luz solar calienta la superficie; luego el calor queda atrapado por un intenso efecto invernadero.", "Calor atrapado"],
      ["La presión en la superficie es aplastante y la temperatura ronda los 465 grados Celsius.", "465 grados"],
      ["Por eso Venus conserva un calor extremo, incluso más que Mercurio, aunque esté más lejos del Sol.", "El verdadero motivo"]
    ]
  },
  {
    slug: "por-que-suena-el-trueno",
    title: "¿Por qué vemos el relámpago antes del trueno?",
    language: "es-MX",
    scenes: [
      ["Primero vemos el relámpago porque la luz llega casi instantáneamente a nuestros ojos.", "La luz llega primero"],
      ["El rayo calienta el aire a su alrededor a temperaturas enormes, más calientes que la superficie del Sol.", "Aire súper caliente"],
      ["Ese aire se expande bruscamente y genera una onda sonora que escuchamos como trueno.", "El aire se expande"],
      ["La luz recorre unos 300 mil kilómetros por segundo; el sonido avanza mucho más despacio.", "Luz contra sonido"],
      ["Cuenta los segundos entre destello y trueno: cada tres segundos indican aproximadamente un kilómetro.", "Mide la tormenta"]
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
      artDirection: {
        id: "science",
        palette: example.slug === "venus-planeta-mas-caliente"
          ? ["#07131D", "#FB923C", "#FACC15", "#E0F2FE"]
          : example.slug === "por-que-suena-el-trueno"
            ? ["#080A14", "#FDE047", "#38BDF8", "#E0F2FE"]
            : ["#07131D", "#38BDF8", "#34D399", "#E0F2FE"],
        background: ["#07131D", "#0D2536"],
        typography: "Inter",
        grain: 0.08
      },
      scenes: example.scenes.map(([narration, title], index) => ({
        id: index + 1,
        title,
        duration: 6,
        narration,
        visual_type: {
          "tres-corazones-del-pulpo": "octopus-science",
          "diamantes-en-neptuno": "neptune-science",
          "venus-planeta-mas-caliente": "venus-science",
          "por-que-suena-el-trueno": "lightning-science"
        }[example.slug],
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
