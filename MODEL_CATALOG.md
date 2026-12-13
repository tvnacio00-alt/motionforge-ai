# Catálogo de modelos y motores opcionales

Las referencias siguientes son proyectos upstream consultados el 13 de diciembre de 2026. **No se descargan ni se instalan automáticamente**: los pesos pueden ocupar muchos GB, requerir una GPU y tener términos distintos a los del código. Comprueba la licencia del archivo de pesos/model card y la licencia del código antes de cualquier uso comercial.

## Voz

| Proyecto | Uso | Licencia del repositorio | Situación |
|---|---|---|---|
| [Coqui TTS](https://github.com/coqui-ai/TTS) | TTS neuronal PyTorch; sus modelos pueden usar archivos `.pth` y configuración JSON | MPL-2.0 para el código; cada modelo tiene sus propios términos | El adaptador de este proyecto acepta una ruta local `.pth` y su config si el comando `tts` está instalado. |
| [XTTS-v2](https://huggingface.co/coqui/XTTS-v2) | Modelo de voz multilingüe de Coqui | Coqui Public Model License (CPML); revisa restricciones antes de uso comercial | No se incluye. Modelo y archivos deben descargarse por separado y con autorización. |
| [Piper](https://github.com/OHF-Voice/piper1-gpl) | TTS local ligero; modelos de voz ONNX, no `.pth` | GPL-3.0 para el motor; cada voz tiene licencia propia | Adaptador mediante `MOTIONFORGE_TTS_ENGINE=piper`, ejecutable y ruta de modelo ONNX. |
| [Kokoro](https://github.com/hexgrad/kokoro) | TTS neuronal pequeño | Apache-2.0 para el repositorio de código; consulta por separado los términos del checkpoint | Aún no conectado a este producto. |

Para activar Coqui instalado localmente, configura `MOTIONFORGE_TTS_ENGINE=coqui`, `MOTIONFORGE_COQUI_MODEL` y `MOTIONFORGE_COQUI_CONFIG`. No cargues checkpoints `.pth` de una fuente no confiable: los formatos de checkpoint basados en pickle pueden ejecutar código durante la carga.

## Imágenes y video generativo

| Proyecto | Uso | Licencia del repositorio | Situación |
|---|---|---|---|
| [ComfyUI](https://github.com/Comfy-Org/ComfyUI) | Backend de workflows para imagen/video | GPL-3.0 | Adaptador API conectado mediante workflow JSON exportado en modo API; soporta salidas `SaveImage` y `SaveVideo`, necesita servidor, nodos y pesos instalados por el usuario. |
| [Wan 2.2](https://github.com/Wan-Video/Wan2.2) | Generación de video | Apache-2.0 en el repositorio | Puede ejecutarse a través de un workflow de ComfyUI; comprueba requisitos de GPU y licencia del checkpoint exacto. |
| [LTX-Video](https://github.com/Lightricks/LTX-Video) | Generación y transformación de video | Apache-2.0 en el repositorio | Puede ejecutarse a través de un workflow de ComfyUI; comprueba licencia y requisitos del modelo elegido. |
| [Diffusers](https://github.com/huggingface/diffusers) | Framework de difusión para generación de imágenes y video | Apache-2.0 para la biblioteca | Framework, no un modelo; los pesos se licencian individualmente. |

## Animación programática

- [Motion Canvas](https://github.com/motion-canvas/motion-canvas) — motor de escenas animadas TypeScript, MIT.
- [Manim Community](https://github.com/ManimCommunity/manim) — animación matemática y explicativa, MIT.
- [Three.js](https://github.com/mrdoob/three.js) — gráficos 3D para web, MIT.
- [Blender](https://github.com/blender/blender) — creación y render 3D, GPL.

Estos motores son herramientas de animación, no modelos generativos, y todavía no están conectados al renderizador. La plantilla SVG/FFmpeg y los proveedores locales sí funcionan sin GPU.
