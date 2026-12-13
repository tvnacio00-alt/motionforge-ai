const { spawn } = require("child_process");

function run(command, args, text) {
  return new Promise((resolve, reject) => {
    const proc = spawn(command, args, { stdio: ["pipe", "ignore", "pipe"] });
    let stderr = "";
    proc.stderr.on("data", chunk => { stderr += chunk; });
    if (text) proc.stdin.end(text);
    else proc.stdin.end();
    proc.on("error", error => {
      if (error.code === "ENOENT") {
        const hint = command === "piper"
          ? "Instala Piper y configura MOTIONFORGE_PIPER_PATH."
          : command === "tts"
            ? "Instala Coqui TTS y configura MOTIONFORGE_COQUI_TTS_PATH."
            : `No se encontró ${command}.`;
        const missing = new Error(hint);
        missing.code = error.code;
        reject(missing);
      } else reject(error);
    });
    proc.on("close", code => code === 0 ? resolve() : reject(new Error(`${command} exited ${code}: ${stderr.slice(-1500)}`)));
  });
}

async function espeak(text, output, { language = "es", speed = 150 } = {}) {
  const engine = process.env.MOTIONFORGE_TTS_ENGINE || "auto";
  if (engine === "coqui") {
    const model = process.env.MOTIONFORGE_COQUI_MODEL;
    const config = process.env.MOTIONFORGE_COQUI_CONFIG;
    if (!model || !config) throw new Error("Coqui TTS requiere MOTIONFORGE_COQUI_MODEL (.pth) y MOTIONFORGE_COQUI_CONFIG.");
    await run(process.env.MOTIONFORGE_COQUI_TTS_PATH || "tts", [
      "--model_path", model, "--config_path", config, "--text", text, "--out_path", output
    ]);
    return output;
  }
  if (engine === "piper") {
    const model = process.env.MOTIONFORGE_PIPER_MODEL;
    if (!model) throw new Error("Piper requiere MOTIONFORGE_PIPER_MODEL con la ruta al modelo ONNX y su archivo .json asociado.");
    await run(process.env.MOTIONFORGE_PIPER_PATH || "piper", ["--model", model, "--output_file", output], text);
    return output;
  }

  const voice = language.startsWith("es") ? "es-419" : "en-us";
  const executable = process.env.MOTIONFORGE_ESPEAK_PATH || "espeak-ng";
  try {
    await run(executable, ["-v", voice, "-s", String(speed), "-w", output, text]);
  } catch (error) {
    if (process.platform !== "win32" || engine === "espeak" || error.code !== "ENOENT") throw error;
    const text64 = Buffer.from(text, "utf8").toString("base64");
    const path64 = Buffer.from(output, "utf8").toString("base64");
    const rate = Math.max(-10, Math.min(10, Math.round((speed - 150) / 15)));
    const script = [
      "$text=[Text.Encoding]::UTF8.GetString([Convert]::FromBase64String('" + text64 + "'))",
      "$out=[Text.Encoding]::UTF8.GetString([Convert]::FromBase64String('" + path64 + "'))",
      "Add-Type -AssemblyName System.Speech",
      "$s=New-Object System.Speech.Synthesis.SpeechSynthesizer",
      `$s.Rate=${rate}`,
      "$s.SetOutputToWaveFile($out)",
      "$s.Speak($text)",
      "$s.Dispose()"
    ].join(";");
    await run("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", script]);
  }
  return output;
}

module.exports = { espeak };
