const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");
const { espeak } = require("../tts/providers");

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

function svgScene(scene, index, artDirection = {}) {
  const palette = artDirection.palette || ["#080B12", "#22D3EE", "#8B5CF6", "#F97316", "#34D399", "#F472B6"];
  const accent = palette[(index % (palette.length - 1)) + 1];
  const background = artDirection.background || ["#080B12", "#151A28"];
  const escapeXml = value => String(value).replace(/[&<>"]/g, character => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"
  })[character]);
  const title = escapeXml(scene.title);
  const narration = escapeXml(String(scene.narration).slice(0, 86));
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080" viewBox="0 0 1920 1080">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${background[0]}"/><stop offset="1" stop-color="${background[1]}"/></linearGradient>
    <radialGradient id="glow"><stop stop-color="${accent}" stop-opacity=".42"/><stop offset="1" stop-color="${accent}" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="1920" height="1080" fill="url(#bg)"/>
  <circle cx="${1450 + index * 40}" cy="${240 + index * 25}" r="410" fill="url(#glow)"/>
  <g opacity=".12" stroke="#fff"><path d="M0 170H1920M0 350H1920M0 530H1920M0 710H1920M0 890H1920"/><path d="M240 0V1080M480 0V1080M720 0V1080M960 0V1080M1200 0V1080M1440 0V1080M1680 0V1080"/></g>
  <text x="130" y="150" fill="#CBD5E1" font-family="DejaVu Sans" font-size="38" letter-spacing="8">MOTIONFORGE  /  0${index + 1}</text>
  <text x="130" y="330" fill="#F8FAFC" font-family="DejaVu Sans" font-weight="bold" font-size="112">${title.toUpperCase()}</text>
  <rect x="130" y="390" width="760" height="8" rx="4" fill="${accent}"/>
  ${mechanics(index, accent, scene.visual_type)}
  <text x="130" y="920" fill="#94A3B8" font-family="DejaVu Sans" font-size="38">${narration}</text>
</svg>`;
}

function mechanics(index, accent, visualType = "") {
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
  fs.mkdirSync(outDir, { recursive: true });
  const work = path.join(outDir, "work");
  fs.mkdirSync(work, { recursive: true });
  const sceneFiles = [];
  for (let i = 0; i < project.scenes.length; i++) {
    const scene = project.scenes[i];
    const svg = path.join(work, `scene-${i + 1}.svg`);
    const mp4 = path.join(work, `scene-${i + 1}.mp4`);
    fs.writeFileSync(svg, svgScene(scene, i, project.artDirection));
    await run("ffmpeg", [
      "-y", "-loop", "1", "-framerate", "30", "-i", svg,
      "-t", String(scene.duration), "-vf",
      `scale=1920:1080,zoompan=z='min(zoom+0.00018,1.08)':d=1:s=1920x1080:fps=30,format=yuv420p`,
      "-an", "-preset", "ultrafast", "-r", "30", mp4
    ]);
    sceneFiles.push(mp4);
    onProgress({ stage: "render_scenes", progress: 58 + Math.round((i + 1) / project.scenes.length * 22) });
  }
  const list = path.join(work, "concat.txt");
  fs.writeFileSync(list, sceneFiles.map(f => `file '${f}'`).join("\n"));
  const silentVideo = path.join(work, "silent.mp4");
  await run("ffmpeg", ["-y", "-f", "concat", "-safe", "0", "-i", list, "-c", "copy", silentVideo]);

  const voice = path.join(work, "voice.wav");
  await espeak(project.scenes.map(s => s.narration).join(" "), voice, { language: project.language, speed: 150 });
  onProgress({ stage: "voice", progress: 84 });
  const music = path.join(work, "music.wav");
  await run("ffmpeg", ["-y", "-f", "lavfi", "-i", "sine=frequency=55:duration=30", "-af", "lowpass=f=900,volume=0.10", "-ac", "2", "-ar", "48000", music]);
  const finalMp4 = path.join(outDir, "motionforge-output.mp4");
  await run("ffmpeg", [
    "-y", "-i", silentVideo, "-i", voice, "-i", music,
    "-filter_complex",
    "[1:a]aformat=sample_rates=48000:channel_layouts=stereo,highpass=f=80,acompressor=threshold=-18dB:ratio=3:attack=5:release=100[v];[2:a]aformat=sample_rates=48000:channel_layouts=stereo,volume=0.14[m];[m][v]amix=inputs=2:duration=longest:normalize=0,alimiter=limit=0.95[a]",
    "-map", "0:v", "-map", "[a]", "-t", String(project.duration), "-c:v", "libx264", "-preset", "fast", "-crf", "19", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", finalMp4
  ]);
  onProgress({ stage: "mixing", progress: 96 });
  const srt = path.join(outDir, "captions.srt");
  fs.writeFileSync(srt, makeSrt(project));
  return { video: finalMp4, subtitles: srt, work };
}

module.exports = { renderProject, svgScene, makeSrt, resolveCommand, probeCommand, toolError };
