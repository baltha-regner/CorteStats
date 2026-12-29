# CorteStats

Aplicación web para generar placas estadísticas visuales de partidos de hockey sobre césped a partir de archivos de datos (`.csv` o `.xml`) exportados desde programas de videoanálisis.

Está pensada para transformar registros de partido en gráficos claros y listos para compartir en redes sociales o mensajería, sin necesidad de editar manualmente cada imagen.

## Funcionalidades principales

- **Carga sencilla de datos:** importación de archivos `.csv` o `.xml` desde tu dispositivo, con plantillas descargables y un partido de ejemplo para probar la herramienta al instante.
- **Personalización en vivo:** edición de nombres de equipos, marcador, torneo, fecha y mapeo de eventos del partido (goles, córners cortos, ingresos al área, tiros al arco y tarjetas).
- **Tres placas tácticas:**
  1. **Resumen del partido:** marcador general, minutos de gol, goles por cuarto e indicadores principales.
  2. **Áreas y córner corto:** visualización del círculo de tiro, volumen ofensivo y efectividad en córner corto.
  3. **Ritmo por cuartos:** evolución del partido cuarto a cuarto según ingresos al área o acciones totales.
- **Múltiples formatos y temas:** adaptación automática para publicación vertical, historia o envío por mensajería, con modo claro y modo oscuro.
- **Exportación directa:** descarga de imágenes en alta resolución o copia rápida al portapapeles para compartir.

## Privacidad

- Funciona íntegramente en el navegador del usuario, sin servidor ni base de datos.
- Los archivos cargados y las imágenes generadas se procesan de forma local y no se suben ni se guardan en ningún servicio externo.

## Tecnologías

Construido con **React**, **TypeScript**, **Vite** y **Tailwind CSS**.

## Ejecución local

Requiere **Node.js** (versión 20 o superior):

```bash
npm install
npm run dev
```
