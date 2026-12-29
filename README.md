# CorteStats · Placas Tácticas de Hockey

Aplicación web **100% client-side** (React + Vite + TypeScript + Tailwind CSS) para generar automáticamente un **reporte táctico completo en PDF (2 páginas A4)** y **3 placas PNG livianas para celular** (**WhatsApp 3:4**, **Instagram Feed 4:5** e **Instagram Historia 9:16**) a partir de archivos `.csv` o `.xml` exportados desde software de videoanálisis (como LongoMatch).

## Funcionalidades

- **Carga de datos local:** Drag & drop de `.csv` (PapaParse) y `.xml` (`DOMParser`), más partido de ejemplo listo para probar (**Lomas Athletic 3–2 GEBA**) y descarga de plantillas `.csv` / `.xml`.
- **Configuración y mapeo rápido:** Edición en vivo de equipos, resultado final (automático o manual), torneo, fecha, handle de footer (`@corte.tactico`) y mapeo de etiquetas para `Gol`, `Córner Corto`, `Ingreso al Área`, `Tiro al Arco` y `Tarjeta`.
- **Reporte PDF completo (A4 · 2 páginas):** Descarga directa o envío por WhatsApp con todos los detalles: minutos de gol, goles por cuarto, 6 KPIs completos (incluyendo tasa tiro/ingreso y tarjetas V/A/R), esquema de área, ejecuciones de córner corto, gráfico y matriz completa `Q1–Q4`.
- **3 placas rápidas en PNG (versión liviana para celular):** Diseño simplificado con menos texto y números grandes para lectura inmediata en el teléfono en **WhatsApp (3:4 · 1080×1440px)**, **IG Feed (4:5 · 1080×1350px)** e **IG Historia (9:16 · 1080×1920px)** con guía opcional de márgenes seguros.
- **Modo Claro / Oscuro:** Alternancia en la barra superior y en el panel de exportación, persistida en `localStorage` (`cortestats-theme`) y aplicada tanto a la interfaz como a los PNG exportados.
- **Envío directo por WhatsApp y exportación PNG:** Botones para compartir por WhatsApp (Web Share API en móvil o copia automática al portapapeles + link a WhatsApp Web en escritorio), copiar imagen o descargar PNG de alta resolución (sufijos `-whatsapp`/`-ig-feed`/`-ig-historia` y `-claro`/`-oscuro`). Sin backend ni base de datos.

## Estructura del proyecto

```text
├── public/
│   └── favicon.svg
├── src/
│   ├── components/
│   │   ├── ConfigStep.tsx
│   │   ├── PreviewExportStep.tsx
│   │   ├── UploadStep.tsx
│   │   └── slides/
│   │       ├── SlideCornerCorto.tsx
│   │       ├── SlideCuartos.tsx
│   │       ├── SlideFrame.tsx
│   │       ├── SlideResumen.tsx
│   │       └── slideTheme.ts
│   ├── data/
│   │   └── sampleMatch.ts
│   ├── utils/
│   │   └── parser.ts
│   ├── App.tsx
│   ├── index.css
│   ├── main.tsx
│   └── types.ts
├── .github/workflows/
│   ├── ci.yml
│   └── deploy-pages.yml
├── netlify.toml
├── vercel.json
└── vite.config.ts
```

## Usar en tu computadora (100% local y sin internet)

No necesitás depender de GitHub Pages:

### Opción A: Doble clic en Windows (desde este proyecto)
Hacé doble clic en **`Iniciar CorteStats.bat`** (o creale un acceso directo en el Escritorio). Levanta el servidor local en `http://localhost:4173/` y abre tu navegador automáticamente. Si ya está corriendo, solo abre otra pestaña sin duplicar procesos.

### Opción B: Paquete portable (`v1.0.0`)
1. Descargá `CorteStats-v1.0.0-local.zip` desde la sección **Releases** del repositorio.
2. Descomprimí la carpeta en cualquier lugar de tu PC (solo requiere Node.js >= 20, sin `npm install`).
3. Hacé doble clic en **`Iniciar CorteStats.bat`**.

### Opción C: Instalar como app de escritorio (PWA)
Una vez abierta en **Chrome** o **Edge** (`http://localhost:4173/`), hacé clic en el ícono de **Instalar CorteStats** en la barra de direcciones para abrirla como ventana independiente.

### Comandos rápidos locales
```bash
npm run start:local   # Sirve dist/ en http://localhost:4173 y abre el navegador
npm run build:local   # Recompila dist/ y abre la app local
```

## Desarrollo local

Requisitos: **Node.js >= 20**.

```bash
npm install
npm run dev      # Servidor de desarrollo en http://localhost:5173
npm run check    # Verificación de tipos TypeScript (tsc -b)
npm run build    # Build de producción en dist/
npm run preview  # Vista previa local del build de producción
```

## Subir a GitHub

> En este equipo `git` no está instalado aún en el `PATH`. Si necesitás instalarlo en Windows, podés usar [git-scm.com/download/win](https://git-scm.com/download/win) o `winget install --id Git.Git -e`.

Una vez que tengas `git` disponible:

```bash
git init -b main
git add .
git commit -m "feat: initial CorteStats app"
gh repo create CorteStats --public --source=. --remote=origin --push
```

*(También podés crear el repositorio manualmente en GitHub y luego ejecutar `git remote add origin <URL>` y `git push -u origin main`.)*

## Deploy

### Vercel (recomendado)
Incluye [vercel.json](vercel.json) preconfigurado.
1. Importá el repositorio desde [vercel.com/new](https://vercel.com/new).
2. Vercel detecta automáticamente Vite (`npm run build`, salida `dist`).
3. Hacé clic en **Deploy**.

### Netlify
Incluye [netlify.toml](netlify.toml) preconfigurado con Node 22 y redirect SPA.
1. Importá el repositorio desde [app.netlify.com/start](https://app.netlify.com/start).
2. Confirmá el build (`npm run build`, publish `dist`).
3. Hacé clic en **Deploy site**.

### GitHub Pages
Incluye [.github/workflows/deploy-pages.yml](.github/workflows/deploy-pages.yml) (configurado con `VITE_BASE_PATH` automático para el sub-path del repositorio).
1. En el repo de GitHub, andá a **Settings → Pages → Source** y elegí **GitHub Actions**.
2. Andá a **Actions → Deploy to GitHub Pages → Run workflow**.
3. *(Opcional)* Para desplegar automáticamente en cada push a `main`, agregá `push: { branches: [main] }` bajo `on:` en `deploy-pages.yml`.
