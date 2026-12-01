# Semantic router contract

Owner: `h07`
Depends-on: `cce`, `memory`, `tools`, `state`

## Función

El router semántico selecciona y entrega paquetes de corpus o herramientas por
necesidad de una tarea. No es un modelo, un selector de proveedores ni un
segundo backend. Su decisión debe devolver la evidencia y la razón de cada
paquete elegido.

## Paquetes iniciales

- `cce`: retrieval local explícito sobre índices reconstruibles.
- `ecc`: memoria, contextos y herramientas de recuperación semántica.
- `rea`: análisis e ingeniería inversa bajo demanda.

Los paquetes tienen ciclos de vida separados. Que un paquete esté declarado no
autoriza ejecutarlo ni copiar su estado histórico.

## Entradas

- Intención de tarea, alcance y fuentes autorizadas.
- Restricciones de privacidad, frescura y coste.
- Estado disponible de cada paquete, obtenido por discovery.

## Salidas

- Lista acotada de paquetes seleccionados, con razón y evidencia.
- Resultado `blocked` explícito cuando el paquete necesario no está recuperado
  o su fuente no es autorizada.
- Contexto acotado; nunca un volcado completo de corpus, índices o sesiones.

## Recuperación y fallback

La selección comienza por discovery de fuentes y runtimes. Un pre-filtro de
rutas, nombres o regex puede reducir el universo mientras un índice vectorial
se reconstruye, pero no equivale a una memoria semántica ni se presenta como
tal. El router no inventa resultados cuando un índice falta.

## Aceptación

Cada paquete se promueve por separado tras ejecutar su función real desde la
unidad externa, con una fuente conocida, salida verificable y ausencia de
dependencias ocultas de Latitude o OpenCode.
