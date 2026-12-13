const { spawn } = require("child_process");

function espeak(text, output, { language = "es", speed = 150 } = {}) {
  return new Promise((resolve, reject) => {
    const voice = language.startsWith("es") ? "es" : "en";
    const proc = spawn("espeak-ng", ["-v", voice, "-s", String(speed), "-w", output, text], { stdio: "ignore" });
    proc.on("error", reject);
    proc.on("close", code => code === 0 ? resolve(output) : reject(new Error(`espeak-ng exited ${code}`)));
  });
}

module.exports = { espeak };
