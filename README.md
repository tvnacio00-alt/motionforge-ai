# MOTIONFORGE AI

Estudio local de generación de motion graphics. Crea un proyecto estructurado, genera narración en español con eSpeak NG, compone escenas SVG animadas por FFmpeg, mezcla audio y exporta subtítulos SRT.

## Inicio rápido

Requiere Node.js 20+ y FFmpeg con soporte H.264, además de eSpeak NG para la voz local. En Debian/Ubuntu:

```bash
sudo apt-get update
sudo apt-get install -y ffmpeg espeak-ng
```

Después:

```bash
npm install
npm run build
npm start
```

Abre `http://localhost:4173` y pulsa **Generar video**. Los proyectos quedan en `storage/projects/`.

## Render de demostración

```bash
npm run render -- "Explica cómo funciona el motor de combustión interna" storage/projects/cli-demo
```

El resultado incluye `motionforge-output.mp4` y `captions.srt`.

## Videos de ejemplo

```bash
npm run examples
```

Los MP4 de muestra y sus subtítulos también se incluyen en `examples/`.
En GitHub, descarga la carpeta completa con **Code → Download ZIP**; para obtener solo los videos, abre sus archivos MP4 dentro de `examples/`.

## Estado real

- Guion estructurado local y proveedor HTTP compatible con OpenAI (configurable con `MOTIONFORGE_OPENAI_BASE_URL`, `MOTIONFORGE_OPENAI_API_KEY` y `MOTIONFORGE_OPENAI_MODEL`).
- TTS local eSpeak NG exportando WAV.
- Escenas SVG con movimiento de cámara renderizadas por FFmpeg.
- Mezcla de voz, tono ambiental sintético y limitador.
- Subtítulos SRT sincronizados.
- ComfyUI, Ollama, Kokoro, Piper y Coqui se enumeran como opciones futuras, pero no están conectados.

Los ejemplos son motion graphics programáticos: no incluyen imágenes generativas, música licenciada ni efectos de sonido originales. La voz predeterminada es sintética.
