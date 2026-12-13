const templates = [
  {
    id: "cinematic",
    name: "Cinemático",
    description: "Contraste profundo, acentos brillantes y composición de tráiler.",
    palette: ["#070910", "#8B5CF6", "#22D3EE", "#F8FAFC"],
    background: ["#070910", "#171126"]
  },
  {
    id: "science",
    name: "Ciencia",
    description: "Diagramas y color frío para explicar conceptos técnicos.",
    palette: ["#07131D", "#38BDF8", "#34D399", "#E0F2FE"],
    background: ["#07131D", "#0D2536"]
  },
  {
    id: "editorial",
    name: "Editorial",
    description: "Tipografía protagonista con paleta cálida y limpia.",
    palette: ["#17100D", "#FB923C", "#FACC15", "#FFF7ED"],
    background: ["#17100D", "#332016"]
  },
  {
    id: "neon",
    name: "Neón",
    description: "Gráficos digitales con acentos eléctricos.",
    palette: ["#080A14", "#E879F9", "#2DD4BF", "#F5F3FF"],
    background: ["#080A14", "#18102C"]
  }
];

function getTemplate(id) {
  return templates.find(template => template.id === id) || templates[0];
}

module.exports = { templates, getTemplate };
