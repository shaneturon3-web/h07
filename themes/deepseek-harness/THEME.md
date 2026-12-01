# DeepSeek Harness — ThemePackage h07 (Cara 2, DSH)

Superficie DeepSeek Harness para h07. No es el programa DSH: es su
funcionalidad y sus subcapas conectadas al kernel h07, como tema
intercambiable. Cara 2 de la capa intermedia bilingüe: el tema como
plugin/servicio con config que el bus (la API de temas h07) puede
consultar. Una sola fuente del tema: `theme.json`. El kernel no toca
el tema.

Rama GitHub: `theme/deepseek-harness` (desde `main` c483a020).

## Archivos

| Archivo | Qué es |
|---|---|
| `theme.json` | Fuente única. Esquema h07 (`id`, `name`, `version`, `source`, `layout`, `panels`, `tokens`) + `config` (ui-theme DSH) + `dsh.measured` (valores medidos). La API devuelve el theme.json íntegro (`GET /themes/deepseek-harness`), así que `config` es consultable. |
| `theme.css` | Cara CSS del mismo theme.json. Cada campo declarado tiene al menos una regla que lo consume (tabla de cobertura abajo). |
| `THEME.md` | Este archivo. |

## Procedencia de cada valor

Medido = tomado de DSH 0.2.3-alpha.2 en `http://127.0.0.1:3080`,
`dsh-ui.json` + `dsh-ui.png` 1440x757 (2026-12-01), con muestreo de
píxeles de la captura. Derivado = paso documentado desde un valor
medido o del sistema h07. Compartido = idéntico en los 4 temas
instalados (color de sistema h07, no de DSH).

| Campo | Valor | Procedencia |
|---|---|---|
| tokens.bg | #151517 | Medido (body) |
| tokens.surface | #1b1b1c | Medido (sidebar) |
| tokens.surface-2 | #2c2c2e | Medido (composer) |
| tokens.accent | #5298d8 | Medido (azul interactivo de la sidebar, x50-208) |
| tokens.accent-border | #284b92 | Medido (azul oscuro, misma zona) |
| tokens.accent-ink | #f9fafb | Medido (texto claro) |
| tokens.surface-cta | #284b92 | Medido (azul oscuro) |
| tokens.text | #f9fafb | Medido (texto) |
| tokens.text-muted | #9c9ca3 | Derivado (gris legible sobre #151517; a medir) |
| tokens.text-tagline | #6f6f76 | Derivado (un paso más oscuro; a medir) |
| tokens.border | #262629 | Derivado (entre surface y surface-2) |
| tokens.border-2 | #333338 | Derivado (un paso más claro) |
| tokens.grid-faint | #202022 | Derivado (línea tenue sobre bg) |
| tokens.danger | #f87171 | Compartido h07 |
| tokens.warn | #fbbf24 | Compartido h07 |
| tokens.font-sans | stack DSH | Medido (--dsw-font-family, verbatim) |
| tokens.font-mono | stack h07 | Compartido (JetBrains Mono; DSH no medido) |
| tokens.radius-card | 16px | Medido (--dsw-radius-lg) |
| tokens.radius-btn | 10px | Derivado (familia del radio DSH) |
| tokens.radius-pill | 999px | Compartido |
| tokens.radius-sm | 2px | Compartido (default del CSS compilado) |
| tokens.header-h | 40px | Medido (header DSH) |
| tokens.container / content-max | 770px | Medido (composer DSH centrado) |
| tokens.btn-h | 40px | Derivado (ritmo 40px del header DSH) |
| tokens.card-pad | 28px | Compartido |
| tokens.density-gap / density-pad | 14px | Compartido |
| tokens.space-section | 48px | Compartido |
| layout.sidebarWidth | 280px | Medido (sidebar DSH) |
| layout.composerWidth | centered | Medido (composer centrado) |
| config.preference | dark | Medido (la UI DSH es oscura) |
| config.fontSize / codeFontSize / terminalFontSize | 14 / 13 / 13 | Defaults del plugin ui-theme DSH; A CONFIRMAR por medición |
| dsh.measured.* | — | Valores medidos, verbatim (ver theme.json) |

La franja verde #173122 de la captura (y 730-756) es el borde inferior
de la captura, no de la app: no se usa.

## Cobertura: campo declarado → regla CSS (theme.css)

Cada campo tiene al menos una regla que lo consume. Los selectores son
el contrato del tema (estructurales + `[data-panel="<id>"]`); el binding
fino a las clases reales de la UI se verifica en la medición de
navegador (pendiente).

| Campo | Regla |
|---|---|
| tokens.bg | `body`, `main` |
| tokens.surface | `header`, `aside`, `.card`, `[data-panel]` |
| tokens.surface-2 | `.composer`, `.pill`, `code/pre` |
| tokens.surface-cta | `.cta` |
| tokens.accent | `button`, `:root` |
| tokens.accent-border | `button`, `.cta` |
| tokens.accent-ink | `button`, `.cta` |
| tokens.border / border-2 | `header`, `aside`, `.card`, `.tag`, paneles |
| tokens.grid-faint | `.card + .card` |
| tokens.text | `body`, `main`, `header`, `aside`, paneles |
| tokens.text-muted | `aside nav`, `.tag`, `.muted` |
| tokens.text-tagline | `.tagline` |
| tokens.danger / warn | `.error`, `.warning` |
| tokens.font-sans | `body`, `button`, `.composer input` |
| tokens.font-mono | `code/pre`, `[data-panel="terminal"]` |
| tokens.radius-card | `.composer`, `.card` |
| tokens.radius-btn | `button`, `.cta` |
| tokens.radius-pill | `.pill` |
| tokens.radius-sm | `.tag`, `code/pre` |
| tokens.header-h | `header` |
| tokens.container | `main` |
| tokens.content-max | `.composer` |
| tokens.btn-h | `button`, `.cta` |
| tokens.card-pad | `.card` |
| tokens.density-gap / density-pad | `[data-density="comfortable"]` |
| tokens.space-section | `section` |
| layout.composer | `.composer` (sticky bottom) |
| layout.composerWidth | `.composer` (margin auto) |
| layout.density | `[data-density="comfortable"]` |
| layout.nav | `aside nav` |
| layout.sidebarCollapsible | `aside[data-collapsed]` |
| layout.sidebarDefault | `aside[data-default="open"]` |
| layout.sidebarWidth | `aside`, `--sidebar-w` |
| panels.* (7) | `[data-panel="<id>"]` cada uno |
| config.preference | `:root` (`color-scheme: dark`) |
| config.fontSize | `body`, `button`, `.composer input` |
| config.codeFontSize | `code/pre` |
| config.terminalFontSize | `[data-panel="terminal"]` |
| dsh.* (12 medidos) | `:root` (`--dsw-*` → tokens h07) |

## Contrato de la API (Cara 2: config consultable)

- `GET /themes/deepseek-harness` devuelve el theme.json íntegro,
  incluido `config` (`preference`, `fontSize`, `codeFontSize`,
  `terminalFontSize`) y `dsh.measured`.
- `POST /themes/deepseek-harness/select` lo deja como activo
  (`state/selected-theme.json`).
- `GET /themes` lo lista con `selected: true` cuando está activo.
- Prueba API: `scripts/smoke-deepseek-surface.mjs`
  (`H07_BASE_URL=http://127.0.0.1:18766 node scripts/smoke-deepseek-surface.mjs`).

## Instalación (cuando se apruebe; ESTA RAMA NO INSTALA NADA)

ThemePackage en `themes/` + `selected-theme.json` como default; los 4
temas viejos se quedan. Esta rama solo entrega el paquete + el smoke.
La instalación en el árbol vivo y la medición en navegador son pasos
separados.

## Pendiente

- Medición en navegador: cada regla CSS contra el DOM vivo, y los
  valores `config.*Size` + `text-muted`/`text-tagline`/`border` por
  confirmar.
- Cableado de carga de `theme.css` por la UI cuando el tema está
  seleccionado (hoy la API no sirve CSS de temas; la UI solo aplica
  `theme.json`).
