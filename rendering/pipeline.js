const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");
const { espeak } = require("../tts/providers");
const { generateSceneAsset } = require("../ai/comfyui");

function resolveCommand(command) {
  if (command === "ffmpeg") return process.env.MOTIONFORGE_FFMPEG_PATH || process.env.FFMPEG_PATH || "ffmpeg";
  if (command === "espeak-ng") return process.env.MOTIONFORGE_ESPEAK_PATH || "espeak-ng";
  return command;
}

function probeCommand(command) {
  const executable = resolveCommand(command);
  return new Promise(resolve => {
    const versionFlag = command === "espeak-ng" ? "--version" : "-version";
    const proc = spawn(executable, [versionFlag], { stdio: "ignore" });
    proc.on("error", () => resolve(false));
    proc.on("close", code => resolve(code === 0));
  });
}

function toolError(command, error) {
  if (error.code !== "ENOENT") return error;
  if (command === "ffmpeg") {
    return new Error(
      "No se encontró FFmpeg. Instálalo en Windows con `winget install --id Gyan.FFmpeg --exact`, " +
      "cierra y vuelve a abrir PowerShell, y confirma con `ffmpeg -version`. " +
      "Si ya lo instalaste, define MOTIONFORGE_FFMPEG_PATH con la ruta completa a ffmpeg.exe."
    );
  }
  if (command === "espeak-ng") {
    return new Error("No se encontró eSpeak NG. Instálalo o configura MOTIONFORGE_ESPEAK_PATH con la ruta a espeak-ng.exe.");
  }
  return error;
}

function run(command, args, onProgress) {
  const executable = resolveCommand(command);
  return new Promise((resolve, reject) => {
    const proc = spawn(executable, args, { stdio: ["ignore", "ignore", "pipe"] });
    let stderr = "";
    proc.stderr.on("data", chunk => {
      stderr += chunk;
      if (onProgress && /\bframe=/.test(stderr)) onProgress(stderr);
    });
    proc.on("error", error => reject(toolError(command, error)));
    proc.on("close", code => code === 0 ? resolve(stderr) : reject(new Error(`${command} failed: ${stderr.slice(-3000)}`)));
  });
}

function svgScene(scene, index, artDirection = {}, options = {}) {
  const palette = Array.isArray(artDirection.palette) && artDirection.palette.length > 1
    ? artDirection.palette
    : ["#080B12", "#22D3EE", "#8B5CF6", "#F97316", "#34D399", "#F472B6"];
  const accent = palette[(index % (palette.length - 1)) + 1];
  const background = Array.isArray(artDirection.background) && artDirection.background.length > 1
    ? artDirection.background
    : ["#080B12", "#151A28"];
  const progress = Math.max(0, Math.min(1, options.progress || 0));
  const eased = 1 - (1 - progress) ** 3;
  const titleY = 330 + Math.max(0, 1 - eased * 5) * 55;
  const scale = 0.96 + Math.sin(progress * Math.PI) * 0.06;
  const rotation = scene.animation === "mechanical_rotation" ? progress * 360 : Math.sin(progress * Math.PI * 2) * 3;
  const escapeXml = value => String(value).replace(/[&<>"]/g, character => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"
  })[character]);
  const title = escapeXml(String(scene.title).toUpperCase());
  const titleSize = Math.max(54, Math.min(112, Math.floor(1660 / (String(scene.title).length * 0.62))));
  const narrationWords = String(scene.narration).split(/\s+/);
  const narrationLines = [];
  let narrationLine = "";
  for (const word of narrationWords) {
    if (narrationLine && `${narrationLine} ${word}`.length > 67) {
      narrationLines.push(narrationLine);
      narrationLine = word;
    } else narrationLine += `${narrationLine ? " " : ""}${word}`;
  }
  if (narrationLine) narrationLines.push(narrationLine);
  const narration = narrationLines.slice(0, 2).map((line, i) => `<tspan x="130" dy="${i ? 42 : 0}">${escapeXml(line)}</tspan>`).join("");
  const visualType = String(scene.visual_type || "");
  const particles = scene.animation === "particles_burst" || visualType.endsWith("-science")
    ? Array.from({ length: 18 }, (_, particle) => {
      const angle = particle * Math.PI * 2 / 18;
      const radius = 70 + eased * (120 + particle % 5 * 24);
      const x = 1420 + Math.cos(angle) * radius * 0.68;
      const y = 650 + Math.sin(angle) * radius * 0.68;
      return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${3 + particle % 4}" fill="${accent}" opacity="${(0.65 * (1 - eased * 0.35)).toFixed(2)}"/>`;
    }).join("")
    : "";
  const base = options.transparent ? "" : `<rect width="1920" height="1080" fill="url(#bg)"/>`;
  const animatedMechanics = `<g transform="translate(310 30) translate(960 620) rotate(${rotation.toFixed(2)}) scale(${(scale * 0.7).toFixed(4)}) translate(-960 -620)" opacity="${(0.78 + eased * 0.22).toFixed(2)}">${mechanics(index, accent, scene.visual_type)}</g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080" viewBox="0 0 1920 1080">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${background[0]}"/><stop offset="1" stop-color="${background[1]}"/></linearGradient>
    <radialGradient id="glow"><stop stop-color="${accent}" stop-opacity=".42"/><stop offset="1" stop-color="${accent}" stop-opacity="0"/></radialGradient>
  </defs>
  ${base}
  <circle cx="${1450 + index * 40}" cy="${240 + index * 25}" r="410" fill="url(#glow)" opacity="${(0.4 + Math.sin(progress * Math.PI) * 0.45).toFixed(2)}"/>
  <g opacity="${options.transparent ? 0.08 : 0.12}" stroke="#fff"><path d="M0 170H1920M0 350H1920M0 530H1920M0 710H1920M0 890H1920"/><path d="M240 0V1080M480 0V1080M720 0V1080M960 0V1080M1200 0V1080M1440 0V1080M1680 0V1080"/></g>
  <text x="130" y="150" fill="#CBD5E1" font-family="DejaVu Sans" font-size="38" letter-spacing="8" opacity="${Math.min(1, progress * 5).toFixed(2)}">MOTIONFORGE  /  0${index + 1}</text>
  <text x="130" y="${titleY.toFixed(1)}" fill="#F8FAFC" font-family="DejaVu Sans" font-weight="bold" font-size="${titleSize}" opacity="${Math.min(1, progress * 5).toFixed(2)}">${title}</text>
  <rect x="130" y="390" width="${(760 * eased).toFixed(1)}" height="8" rx="4" fill="${accent}"/>
  ${animatedMechanics}
  ${particles}
  <path d="M130 970H1790" stroke="${accent}" stroke-opacity=".35" stroke-width="3"/>
  <path d="M130 970H${(130 + 1660 * progress).toFixed(1)}" stroke="${accent}" stroke-width="5"/>
  <text x="130" y="895" fill="#CBD5E1" font-family="DejaVu Sans" font-size="30">${narration}</text>
</svg>`;
}

function mechanics(index, accent, visualType = "") {
  if (visualType === "venus-science") {
    if (index === 0) return `<g transform="translate(1130 620)"><circle r="210" fill="#D87945" stroke="#FFC080" stroke-width="16"/><path d="M-180-80Q-50-150 90-70T190-65M-190 10Q-40-45 100 30T180 25M-130 110Q0 45 150 100" fill="none" stroke="#FFCF8A" stroke-width="24" opacity=".8"/><ellipse rx="300" ry="365" fill="none" stroke="${accent}" stroke-width="12" opacity=".7"/></g>`;
    if (index === 1) return `<g transform="translate(1120 620)"><ellipse rx="410" ry="185" fill="none" stroke="#64748B" stroke-width="8"/><circle cx="-240" r="72" fill="#9CA3AF" stroke="#E2E8F0" stroke-width="8"/><circle cx="205" r="150" fill="#D87945" stroke="${accent}" stroke-width="14"/><path d="M-330-35L-285 0-330 35M330-35L285 0 330 35" fill="none" stroke="#F8FAFC" stroke-width="12"/><circle cx="-20" cy="-180" r="22" fill="#FDE68A"/></g>`;
    if (index === 2) return `<g transform="translate(1130 620)"><circle r="170" fill="#D87945" stroke="#FDBA74" stroke-width="12"/><g stroke="#FDE68A" stroke-width="13"><path d="M-250-260L-130-110M0-310V-160M250-260L130-110"/></g><g fill="none" stroke="${accent}" stroke-width="16"><path d="M-230 70Q-130-5-30 70T170 70"/><path d="M-190 135Q-90 60 10 135T210 135"/></g></g>`;
    if (index === 3) return `<g transform="translate(1130 620)"><rect x="-100" y="-270" width="200" height="500" rx="100" fill="#111827" stroke="#CBD5E1" stroke-width="12"/><rect x="-42" y="-110" width="84" height="320" rx="42" fill="#FB923C"/><circle cy="240" r="92" fill="#FB923C" stroke="#CBD5E1" stroke-width="12"/><g stroke="#F8FAFC" stroke-width="8"><path d="M130-180H230M130-50H200M130 80H230"/></g><text x="250" y="-160" fill="#F8FAFC" font-size="38" font-family="DejaVu Sans">465°C</text></g>`;
    return `<g transform="translate(1130 620)"><circle r="215" fill="#A94F2F" stroke="#FDBA74" stroke-width="16"/><g fill="none" stroke="${accent}" stroke-width="14"><ellipse rx="280" ry="320"/><ellipse rx="345" ry="390"/></g><path d="M-390 0H-270M270 0H390" stroke="#FDE68A" stroke-width="16"/><circle cx="-420" r="28" fill="#FDE68A"/><circle cx="420" r="28" fill="#FDE68A"/></g>`;
  }
  if (visualType === "lightning-science") {
    if (index === 0) return `<g transform="translate(1130 570)"><path d="M-210-40Q-230-145-125-160Q-65-250 20-180Q120-205 150-120Q260-110 230-20H-210Z" fill="#475569" stroke="#CBD5E1" stroke-width="12"/><path d="M10-20L-95 110H-20L-70 260 105 55H25L90-20Z" fill="#FDE047" stroke="#FFF7AE" stroke-width="10"/><path d="M-300 170L-205 130M220 130L320 175" stroke="${accent}" stroke-width="12"/></g>`;
    if (index === 1) return `<g transform="translate(1130 620)" fill="none" stroke="${accent}" stroke-width="12"><circle r="80" stroke="#FDE047" stroke-width="22"/><circle r="155" opacity=".8"/><circle r="235" opacity=".6"/><path d="M0-70L-80 30H-20L-60 105 75 0H20L65-70Z" fill="#FDE047" stroke="#FDE047"/></g>`;
    if (index === 2) return `<g transform="translate(1130 620)"><path d="M-250-40Q-270-150-150-170Q-90-250 10-185Q120-210 160-120Q265-105 230-20H-250Z" fill="#475569" stroke="#CBD5E1" stroke-width="10"/><path d="M0-20L-75 90H-15L-50 190 70 40H20L60-20Z" fill="#FDE047"/><g fill="none" stroke="${accent}" stroke-width="10"><path d="M220 70Q300 150 220 230M270 30Q390 150 270 270M-220 80Q-300 150-220 225"/></g></g>`;
    if (index === 3) return `<g transform="translate(1130 620)"><path d="M-330 0H330" stroke="#E2E8F0" stroke-width="12"/><path d="M-300-80L-225-150M-190-80L-115-150M-80-80L-5-150" stroke="#FDE047" stroke-width="18"/><path d="M60 100H300" stroke="${accent}" stroke-width="16"/><circle cx="110" cy="100" r="15" fill="#F8FAFC"/><circle cx="160" cy="100" r="15" fill="#F8FAFC"/><circle cx="210" cy="100" r="15" fill="#F8FAFC"/><text x="-210" y="185" fill="#F8FAFC" font-size="38" font-family="DejaVu Sans">LUZ</text><text x="140" y="185" fill="#F8FAFC" font-size="38" font-family="DejaVu Sans">SONIDO</text></g>`;
    return `<g transform="translate(1130 580)"><path d="M-230-40Q-250-145-140-165Q-50-240 30-175Q140-205 170-115Q270-105 235-15H-230Z" fill="#475569" stroke="#CBD5E1" stroke-width="12"/><path d="M-20 0L-100 110H-40L-70 230 75 60H20L65 0Z" fill="#FDE047"/><path d="M-410 270H410" stroke="${accent}" stroke-width="10"/><path d="M-390 240V300M-190 250V290M10 250V290M210 250V290M390 240V300" stroke="#F8FAFC" stroke-width="8"/></g>`;
  }
  if (visualType === "octopus-science") {
    if (index === 0) return `<g transform="translate(1130 600)" fill="none" stroke="${accent}" stroke-width="20" stroke-linecap="round"><path d="M0-110C-130-220-220-80-125 10c60 55 95 120 105 205"/><path d="M0-110C130-220 220-80 125 10c-60 55-95 120-105 205"/><path d="M-65 0C-240 40-260 170-205 205M65 0C240 40 260 170 205 205"/></g><g fill="#F472B6" stroke="#F8FAFC" stroke-width="7"><circle cx="995" cy="500" r="52"/><circle cx="1265" cy="500" r="52"/><circle cx="1130" cy="745" r="52"/></g>`;
    if (index === 1) return `<g transform="translate(1130 620)"><path d="M-250 0C-170-190 100-210 240-20C170 170-110 200-250 0Z" fill="#121827" stroke="${accent}" stroke-width="12"/><circle cx="-115" cy="-35" r="48" fill="#F472B6"/><circle cx="90" cy="-35" r="48" fill="#F472B6"/><path d="M-115-35Q0 90 90-35" fill="none" stroke="#22D3EE" stroke-width="16"/><circle cx="205" cy="-25" r="13" fill="#fff"/></g>`;
    if (index === 2) return `<g transform="translate(1130 610)"><path d="M0 180C-220 40-160-120-75-110C-20-105 0-55 0-55C0-55 20-105 75-110C160-120 220 40 0 180Z" fill="#F472B6" stroke="#F8FAFC" stroke-width="10"/><path d="M-250 0H-110M110 0H250" stroke="${accent}" stroke-width="18"/><path d="M-220-35L-250 0l30 35M220-35l30 35-30 35" fill="none" stroke="${accent}" stroke-width="12"/></g>`;
    if (index === 3) return `<g transform="translate(1130 620)" fill="none" stroke-width="12"><circle r="175" stroke="#334155"/><circle r="120" stroke="${accent}" stroke-dasharray="14 20"/><circle r="65" stroke="#F472B6"/><g fill="#22D3EE" stroke="none"><circle cx="0" cy="-235" r="18"/><circle cx="210" cy="-90" r="18"/><circle cx="-210" cy="95" r="18"/><circle cx="0" cy="225" r="18"/></g></g>`;
    return `<g transform="translate(1130 600)" fill="none" stroke="${accent}" stroke-width="17" stroke-linecap="round"><path d="M-20-85C-170-230-260-60-155 35c70 65 100 115 105 200"/><path d="M20-85C170-230 260-60 155 35c-70 65-100 115-105 200"/><path d="M-100 30Q-260 140-215 225M100 30Q260 140 215 225"/><path d="M-380-130Q-280-190-180-130M180-130Q280-190 380-130" stroke="#22D3EE"/></g>`;
  }
  if (visualType === "neptune-science") {
    if (index === 0) return `<g transform="translate(1130 620)"><circle r="205" fill="#102653" stroke="${accent}" stroke-width="16"/><path d="M-180-55Q-60-130 50-65T190-65M-190 30Q-60-40 50 25T185 22M-150 110Q-20 50 100 112" fill="none" stroke="#52B8F2" stroke-width="24" opacity=".8"/><ellipse rx="330" ry="80" fill="none" stroke="#A5E7FF" stroke-width="8" transform="rotate(-20)"/></g>`;
    if (index === 1) return `<g transform="translate(1130 620)" stroke="${accent}" stroke-width="9"><path d="M-160 0L-80-140 0 0-80 140Z M0 0L80-140 160 0 80 140Z" fill="none"/><circle cx="-80" cy="-140" r="19" fill="#F8FAFC"/><circle cx="80" cy="-140" r="19" fill="#F8FAFC"/><circle r="19" fill="#22D3EE"/><text x="-28" y="12" fill="#F8FAFC" stroke="none" font-family="DejaVu Sans" font-size="54">C</text></g>`;
    if (index === 2) return `<g transform="translate(1130 620)" fill="none"><circle r="215" stroke="#334155" stroke-width="4"/><circle r="160" stroke="${accent}" stroke-width="10" stroke-dasharray="8 12"/><circle r="95" stroke="#F97316" stroke-width="18"/><path d="M-360-205L-235-75M360-205L235-75M-360 205L-235 75M360 205L235 75" stroke="#F8FAFC" stroke-width="18"/><path d="M-360-205l45 8-53 40M360-205l-45 8 53 40M-360 205l45-8-53-40M360 205l-45-8 53-40" fill="#F8FAFC"/></g>`;
    if (index === 3) return `<g transform="translate(1130 620)" fill="none" stroke="${accent}" stroke-width="12"><path d="M0-230L180 0 0 230-180 0Z"/><path d="M-180 0H180M0-230V230M-180 0L0 75 180 0M0-230L-75 0 0 230 75 0Z" stroke="#BFEFFF" stroke-width="7"/><circle r="12" fill="#F8FAFC"/></g>`;
    return `<g transform="translate(1130 620)" fill="#BFEFFF"><circle cx="-150" cy="-210" r="16"/><circle cx="10" cy="-290" r="11"/><circle cx="175" cy="-185" r="18"/><circle cx="-50" cy="-85" r="13"/><circle cx="110" cy="-50" r="12"/><path d="M-150 50L-95 110-150 170-205 110ZM80 160l42 48-42 48-42-48Z" fill="${accent}"/><circle r="230" fill="none" stroke="${accent}" stroke-width="10" opacity=".55"/></g>`;
  }
  if (index === 0) return `<g transform="translate(950 570)"><rect x="-230" y="-210" width="460" height="420" rx="45" fill="#111827" stroke="${accent}" stroke-width="10"/><circle r="145" fill="none" stroke="#334155" stroke-width="28"/><circle r="55" fill="${accent}"/><rect x="-28" y="-230" width="56" height="190" rx="28" fill="#F8FAFC"/></g>`;
  if (index === 1) return `<g transform="translate(1180 650)"><circle r="210" fill="none" stroke="#334155" stroke-width="24"/><circle r="55" fill="${accent}"/><g stroke="${accent}" stroke-width="12"><line x1="0" y1="0" x2="180" y2="-105"/><line x1="0" y1="0" x2="-180" y2="-105"/><line x1="0" y1="0" x2="0" y2="-230"/></g></g>`;
  if (index === 2) return `<g transform="translate(960 620)"><circle cx="-300" r="110" fill="#111827" stroke="${accent}" stroke-width="18"/><circle cx="300" r="110" fill="#111827" stroke="#22D3EE" stroke-width="18"/><line x1="-300" y1="0" x2="300" y2="0" stroke="#F8FAFC" stroke-width="28"/><circle r="62" fill="${accent}"/></g>`;
  if (index === 3) return `<g transform="translate(1200 620)"><rect x="-300" y="-150" width="600" height="300" rx="30" fill="#111827" stroke="#334155" stroke-width="10"/><g fill="${accent}"><circle cx="-180" cy="-40" r="48"/><circle cx="-60" cy="-40" r="48"/><circle cx="60" cy="-40" r="48"/><circle cx="180" cy="-40" r="48"/></g><path d="M-250 100H250" stroke="#22D3EE" stroke-width="16"/></g>`;
  return `<g transform="translate(1100 620)"><circle r="220" fill="#111827" stroke="${accent}" stroke-width="18"/><circle r="145" fill="none" stroke="#F8FAFC" stroke-width="12" stroke-dasharray="18 14"/><circle r="70" fill="${accent}"/><path d="M0 0L180 -220" stroke="#F8FAFC" stroke-width="18"/></g>`;
}

function makeSrt(project) {
  let cursor = 0;
  return project.scenes.map((scene, i) => {
    const start = cursor;
    cursor += scene.duration;
    const stamp = s => {
      const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = Math.floor(s % 60), ms = Math.round((s % 1) * 1000);
      return `${String(h).padStart(2,"0")}:${String(m).padStart(2,"0")}:${String(sec).padStart(2,"0")},${String(ms).padStart(3,"0")}`;
    };
    return `${i + 1}\n${stamp(start)} --> ${stamp(cursor)}\n${scene.narration}\n`;
  }).join("\n");
}

async function renderProject(project, outDir, onProgress = () => {}) {
  outDir = path.resolve(outDir);
  fs.mkdirSync(outDir, { recursive: true });
  const work = path.join(outDir, "work");
  fs.mkdirSync(work, { recursive: true });
  const sceneFiles = [];
  const frameRate = 24;
  for (let i = 0; i < project.scenes.length; i++) {
    const scene = project.scenes[i];
    const framesDir = path.join(work, `scene-${i + 1}-frames`);
    fs.mkdirSync(framesDir, { recursive: true });
    const mp4 = path.join(work, `scene-${i + 1}.mp4`);
    const generatedAsset = await generateSceneAsset(scene, work, i, update => onProgress({
      stage: update.stage,
      progress: Math.max(40, update.progress - Math.round(i / project.scenes.length * 5))
    }));
    const frameCount = Math.max(1, Math.ceil(scene.duration * frameRate));
    for (let frame = 0; frame < frameCount; frame++) {
      const progress = frameCount === 1 ? 1 : frame / (frameCount - 1);
      const svg = svgScene(scene, i, project.artDirection, { progress, transparent: Boolean(generatedAsset) });
      fs.writeFileSync(path.join(framesDir, `${String(frame + 1).padStart(5, "0")}.svg`), svg);
    }
    const ffmpegArgs = ["-y"];
    if (generatedAsset?.type === "image") ffmpegArgs.push("-loop", "1", "-framerate", String(frameRate), "-i", generatedAsset.path);
    if (generatedAsset?.type === "video") ffmpegArgs.push("-stream_loop", "-1", "-i", generatedAsset.path);
    ffmpegArgs.push("-framerate", String(frameRate), "-start_number", "1", "-i", path.join(framesDir, "%05d.svg"));
    if (generatedAsset) {
      const bgFilter = generatedAsset.type === "video"
        ? "[0:v]scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,fps=24,setpts=PTS-STARTPTS[bg]"
        : "[0:v]scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080[bg]";
      ffmpegArgs.push(
        "-filter_complex",
        `${bgFilter};[1:v]format=rgba[fg];[bg][fg]overlay=shortest=1,fps=30,format=yuv420p[v]`,
        "-map", "[v]"
      );
    } else {
      ffmpegArgs.push("-vf", "fps=30,format=yuv420p");
    }
    ffmpegArgs.push("-t", String(scene.duration), "-an", "-preset", "ultrafast", "-r", "30", mp4);
    await run("ffmpeg", ffmpegArgs);
    sceneFiles.push(mp4);
    onProgress({ stage: "render_scenes", progress: 58 + Math.round((i + 1) / project.scenes.length * 22) });
  }
  const list = path.join(work, "concat.txt");
  fs.writeFileSync(list, sceneFiles.map(f => `file '${f}'`).join("\n"));
  const silentVideo = path.join(work, "silent.mp4");
  await run("ffmpeg", ["-y", "-f", "concat", "-safe", "0", "-i", list, "-c", "copy", silentVideo]);

  const voiceFiles = [];
  let sceneStart = 0;
  for (let i = 0; i < project.scenes.length; i++) {
    const voice = path.join(work, `voice-${i + 1}.wav`);
    await espeak(project.scenes[i].narration, voice, { language: project.language, speed: 150 });
    voiceFiles.push({ path: voice, start: sceneStart, duration: project.scenes[i].duration });
    sceneStart += project.scenes[i].duration;
  }
  onProgress({ stage: "voice", progress: 84 });
  const music = path.join(work, "music.wav");
  await run("ffmpeg", [
    "-y", "-f", "lavfi", "-i",
    `aevalsrc=0.08*sin(2*PI*55*t)+0.035*sin(2*PI*110*t)+0.02*sin(2*PI*165*t):s=48000:d=${project.duration}`,
    "-af", `aformat=channel_layouts=stereo,afade=t=in:st=0:d=1.5,afade=t=out:st=${Math.max(0, project.duration - 2)}:d=2,volume=0.3`,
    music
  ]);
  const sfx = path.join(work, "impact.wav");
  await run("ffmpeg", [
    "-y", "-f", "lavfi", "-i", "anoisesrc=color=pink:sample_rate=48000:duration=0.24",
    "-af", "lowpass=f=700,afade=t=out:st=0:d=0.24,volume=0.55", sfx
  ]);
  const finalMp4 = path.join(outDir, "motionforge-output.mp4");
  const audioInputs = [];
  for (const voice of voiceFiles) audioInputs.push("-i", voice.path);
  audioInputs.push("-i", music);
  for (const voice of voiceFiles) audioInputs.push("-i", sfx);
  const filters = [];
  const audioLabels = [];
  voiceFiles.forEach((voice, i) => {
    const delay = Math.round(voice.start * 1000);
    const label = `v${i}`;
    filters.push(`[${i + 1}:a]aformat=sample_rates=48000:channel_layouts=stereo,highpass=f=80,acompressor=threshold=-18dB:ratio=3:attack=5:release=100,atempo=1.5,apad,atrim=duration=${voice.duration},adelay=${delay}|${delay}[${label}]`);
    audioLabels.push(`[${label}]`);
  });
  voiceFiles.forEach((voice, i) => {
    const inputIndex = 1 + voiceFiles.length + 1 + i;
    const delay = Math.round(voice.start * 1000);
    const label = `s${i}`;
    filters.push(`[${inputIndex}:a]aformat=sample_rates=48000:channel_layouts=stereo,lowpass=f=700,volume=0.45,afade=t=out:st=0:d=0.24,adelay=${delay}|${delay}[${label}]`);
    audioLabels.push(`[${label}]`);
  });
  filters.push(`${audioLabels.join("")}amix=inputs=${audioLabels.length}:duration=longest:normalize=0[voice]`);
  filters.push(`[voice]asplit=2[ducking][voiceMain]`);
  filters.push(`[${voiceFiles.length + 1}:a]aformat=sample_rates=48000:channel_layouts=stereo,volume=0.14[music]`);
  filters.push("[music][ducking]sidechaincompress=threshold=0.03:ratio=8:attack=15:release=280[ducked]");
  filters.push("[ducked][voiceMain]amix=inputs=2:duration=longest:normalize=0,alimiter=limit=0.95[a]");
  await run("ffmpeg", [
    "-y", "-i", silentVideo, ...audioInputs, "-filter_complex", filters.join(";"),
    "-map", "0:v", "-map", "[a]", "-t", String(project.duration), "-c:v", "libx264", "-preset", "fast", "-crf", "19", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", finalMp4
  ]);
  onProgress({ stage: "mixing", progress: 96 });
  const srt = path.join(outDir, "captions.srt");
  fs.writeFileSync(srt, makeSrt(project));
  return { video: finalMp4, subtitles: srt, work };
}

module.exports = { renderProject, svgScene, makeSrt, resolveCommand, probeCommand, toolError };
