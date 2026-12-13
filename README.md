# MOTIONFORGE AI

Estudio local de generación de motion graphics. Crea un proyecto estructurado, genera narración con TTS local, compone escenas SVG animadas por FFmpeg, mezcla audio y exporta subtítulos SRT.

## Inicio rápido

Requiere Node.js 20+ y FFmpeg con soporte H.264. eSpeak NG se usa cuando está disponible; Windows tiene voz local SAPI como alternativa.

```bash
sudo apt-get update
sudo apt-get install -y ffmpeg espeak-ng
```

En Windows, instala FFmpeg desde PowerShell:

```powershell
winget install --id Gyan.FFmpeg --exact
```

Cierra y vuelve a abrir PowerShell para actualizar `PATH`. Si FFmpeg quedó en una ruta no estándar, configura la ruta antes de iniciar el servidor:

```powershell
$env:MOTIONFORGE_FFMPEG_PATH = "C:\ffmpeg\bin\ffmpeg.exe"
```

Después, desde la carpeta del proyecto. En Windows PowerShell:

```powershell
npm.cmd install
npm.cmd run build
npm.cmd start
```

En macOS/Linux usa los mismos comandos con `npm` en lugar de `npm.cmd`.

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
La galería incluye el pulpo, Neptuno, Venus y el relámpago frente al trueno.

## Estado real

- Guion estructurado local y proveedor HTTP compatible con OpenAI (configurable con `MOTIONFORGE_OPENAI_BASE_URL`, `MOTIONFORGE_OPENAI_API_KEY` y `MOTIONFORGE_OPENAI_MODEL`).
- TTS local eSpeak NG exportando WAV.
- Escenas SVG con movimiento de cámara renderizadas por FFmpeg.
- Mezcla de voz, tono ambiental sintético y limitador.
- Subtítulos SRT sincronizados.
- Ollama y APIs compatibles con OpenAI pueden generar guiones cuando se configuran; eSpeak NG o Windows SAPI sintetizan la voz.
- Piper y Coqui TTS tienen adaptadores locales configurables; cada uno necesita instalar su motor y descargar/configurar un modelo compatible.
- ComfyUI puede generar fondos de imagen o clips si conectas un workflow exportado en modo API. Wan y LTX se ejecutan mediante esos workflows; sus modelos no se distribuyen.

Ollama y APIs compatibles de OpenAI se pueden habilitar con las variables de entorno indicadas abajo. Sin modelo configurado, el guion es un esquema introductorio genérico, no investigación factual sobre el tema.

Los ejemplos son motion graphics programáticos: no incluyen imágenes generativas, música licenciada ni efectos de sonido originales. La voz predeterminada es sintética. Consulta [MODEL_CATALOG.md](MODEL_CATALOG.md) para modelos y motores opcionales, licencias y estado real de integración.

## Generar fondos/escenas con ComfyUI

Arranca ComfyUI, carga los modelos y nodos que quieras usar y exporta el workflow en formato **API**. Sustituye el campo del prompt positivo por `{{prompt}}`, configura una salida `SaveImage` o `SaveVideo` y define:

```powershell
$env:MOTIONFORGE_COMFYUI_URL = "http://127.0.0.1:8188"
$env:MOTIONFORGE_COMFYUI_WORKFLOW = "C:\ruta\workflow_api.json"
npm.cmd start
```

El render solicitará un recurso por escena, lo descargará desde ComfyUI y lo compondrá con títulos y gráficos animados. La generación requiere que el workflow, los nodos y los modelos estén disponibles; no hay pesos incluidos en el ZIP.

## Conectar un modelo de guion

Ollama:

```powershell
$env:MOTIONFORGE_OLLAMA_URL = "http://localhost:11434"
$env:MOTIONFORGE_OLLAMA_MODEL = "llama3.2"
npm.cmd start
```

O un servidor compatible con OpenAI:

```powershell
$env:MOTIONFORGE_OPENAI_BASE_URL = "https://api.openai.com/v1"
$env:MOTIONFORGE_OPENAI_API_KEY = "tu-clave"
$env:MOTIONFORGE_OPENAI_MODEL = "gpt-4o-mini"
npm.cmd start
```

Para Coqui `.pth`, instala el comando `tts` y configura el checkpoint y su archivo de configuración:

```powershell
$env:MOTIONFORGE_TTS_ENGINE = "coqui"
$env:MOTIONFORGE_COQUI_MODEL = "C:\models\voice\model.pth"
$env:MOTIONFORGE_COQUI_CONFIG = "C:\models\voice\config.json"
npm.cmd start
```

Para Piper usa `MOTIONFORGE_TTS_ENGINE=piper`, `MOTIONFORGE_PIPER_PATH` y `MOTIONFORGE_PIPER_MODEL` con el modelo ONNX. Revisa [el catálogo](MODEL_CATALOG.md) antes de descargar pesos.
