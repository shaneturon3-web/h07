# h07 — guía vigente de instalación

Versión de guía: `0.4.8`
Estado: `UI WEB EN VERIFICACIÓN / DESKTOP PENDIENTE`
Última verificación: `2026-12-01`, ejecución real desde `install.auth.next` e `install.auth.verify`

## Autoridad de instalación

- `work/` en OptiPlex es el área de construcción y comparación.
- La unidad externa contiene la instalación limpia y ejecutable.
- Latitude es una fuente de discovery solamente; no es destino de instalación.
- Una versión válida es la que está instalada en la unidad externa y pasa una
  ejecución real aislada. Las versiones de trabajo no son autoridad.

Las ramas candidatas verificadas son `/run/media/shane/Hard Drive/h07/install.auth.next/`
y `/run/media/shane/Hard Drive/h07/install.auth.verify/`. La instalación anterior
permanece superpuesta como evidencia hasta la promoción posterior al corte de
UI/Desktop. No se usa Latitude como respaldo implícito.

## Propósito

Instalar el Harness Unificado en una ruta nueva, otra unidad y otra máquina sin
depender silenciosamente de Latitude.

La instalación limpia contiene un solo sistema h07. Codex puede estar integrado
y modificado dentro de ese sistema; los demás proyectos históricos no se
instalan como runtimes paralelos.

## Reglas de instalación

1. Trabajar desde una copia de fuente descubierta y con procedencia registrada.
2. Preparar y probar primero en `work/` del OptiPlex.
3. Instalar un módulo por vez en la unidad externa, en el orden de
   `modules/ORDER.md`.
4. Antes de declarar un módulo listo, ejecutar una operación real y registrar
   su estado.
5. Toda dependencia debe aparecer en ambos módulos: consumidor y proveedor.
6. No editar esta guía para conservar historia. La guía se reescribe como mapa
   limpio; el cambio queda en `log/`.
7. No copiar secretos, cachés, sesiones ni recibos como si fueran código. Una
   credencial transferida explícitamente es estado operacional privado y queda
   fuera de la fuente y de Git.
8. Mantener rutas superpuestas hasta que una dependencia funcione en dos
   instalaciones limpias.
9. No retirar un branch fallido durante la primera prueba; se retira solo al
   reescribir la guía después de la segunda confirmación.
10. La instalación se compone desde el árbol real y el autodiscovery; los
    manifests son salidas derivadas, no instrucciones de carga.
11. Un job tiene un único owner. No se cargan dependencias ausentes ni se
    crean stubs para hacer pasar una prueba.
12. Cada rama de sistema y subrama dependiente debe tener contrato, owner y
    ruta de render coherente con su directorio.

## Fases

### 1. Inventario

Capturar rutas, archivos, ejecutables, variables, servicios y datos requeridos.

### 2. Construcción en OptiPlex

Separar el módulo candidato, documentar sus dependencias y probarlo desde una
ruta de trabajo del OptiPlex. Los cambios no se consideran instalación.

### 3. Trasplante a unidad externa

Copiar cada módulo aprobado a la instalación limpia de la unidad externa y
validar su manifest antes de pasar al siguiente.

### 4. Aislamiento

Ejecutar con Latitude apagada o inaccesible. Toda falla debe convertirse en una
dependencia declarada o en una eliminación documentada.

### 5. Reinstalación limpia

Repetir desde cero usando solo la guía vigente, los manifests y los módulos
aprobados. El resultado debe ser reproducible.

### 6. Confirmación de dependencia

Aplicar `dependencies/second-install.md`. Antes de completarlo, Latitude,
OptiPlex y la unidad externa permanecen como rutas superpuestas de evidencia.

La guía vigente registra únicamente los sobrevivientes. Todos los cambios,
ramas fallidas y retiros se registran como documentos nuevos en `log/`.

## Criterio de completitud

h07 solo se considera portable cuando sus checks pasan desde otra ruta, otra
unidad y otra máquina, sin rutas absolutas ocultas, recursos privados de
Latitude ni configuración, plugins, sesiones o credenciales de un host ajeno.

## Corte pre-UI actualmente verificado

- Un solo backend y owner operativo: `codex-integrated`.
- Codex se ejecuta desde `codex/bin/codex`, una copia integrada con versión y
  hash registrados en `codex/RELEASE.md`. El baseline vigente es
  `codex-cli 0.154.0`; `0.163.0-alpha.11` de Latitude es sólo referencia y no
  se adopta. `npm run codex-release` verifica versión, SHA-256 y ejecutabilidad
  de la copia integrada antes de cualquier promoción.
- CCE se ejecuta desde `capabilities/cce/runtime/.venv` con estado nuevo bajo
  `capabilities/cce/state/`; un índice y una búsqueda reales fueron verificados
  sin usar `~/.cce`.
- El índice CCE histórico de 1.8 GB fue retirado del árbol CCE local por estar
  compuesto casi enteramente de árboles de salvamento/Immich y de rutas
  absolutas obsoletas. Los índices h07 se reconstruyen selectivamente desde
  fuentes autorizadas; ese índice no es una fuente ni una dependencia.
- La memoria canónica está en `state/memory/`; una escritura atómica, su recibo
  y una búsqueda se verificaron desde la candidata.
- La frontera de continuidad entre proveedores está definida en
  `dependencies/provider-switching.md`. Antes de abrir UI/Desktop se debe
  completar un handoff headless real: el trabajo debe continuar con otro
  agente usando sólo estado h07, memoria, artefactos y evidencia.
- Ese handoff ya fue verificado en `install.auth.next` e
  `install.auth.verify`. UI/Desktop puede comenzar como siguiente módulo; no
  puede convertirse en la única ruta de persistencia ni de recuperación.
- La línea base local está registrada en `log/20261201-0024-local-latency-baseline-v0.1.0.md`:
  `semantic-packages` promedia 68 ms y una tarea Codex headless real completó
  en 8.5 s. Latitude no participa en estas ejecuciones.
- La comparación de los tres escenarios está en
  `log/20261201-0025-three-scenario-latency-v0.1.0.md`: el árbol local de
  trabajo fue más rápido que la unidad externa en esta muestra, pero la unidad
  externa sigue siendo la autoridad operativa; Latitude usa otra versión y
  modelo y no se considera comparación equivalente.
- La UI web ya responde desde ambas candidatas externas. Su entrypoint usa
  `fileURLToPath` para funcionar en rutas con espacios; Desktop permanece como
  superficie separada y aún no se instala en el sistema.
- El árbol candidato no contiene runtimes ni rutas operativas de sistemas
  históricos.
- Autodiscovery: 11 capacidades declaradas, 11 cargables, 0 bloqueadas.
- CCE es una capacidad h07 y la memoria canónica pertenece a h07. Codex usa el
  adaptador integrado; la importación de memoria o sesiones históricas requiere
  una operación explícita y con procedencia.
- La segunda instalación reconstruyó CCE desde la receta, recibió como target
  esta sesión en forma de registro ligero, lo escribió a memoria, lo indexó y
  lo recuperó. No comparte estado con `install.next`.
- Codex ejecuta con `CODEX_HOME=state/codex-home`. La credencial de cuenta fue
  transferida explícitamente a ese directorio con permisos privados; no se
  cargan plugins, MCPs, sesiones, memoria ni configuración desde
  `~/.codex`. El archivo de credencial está excluido de toda promoción de
  fuente y se entrega por separado sólo a instalaciones confiables.
- Las credenciales históricas que pertenecían al flujo OpenCode se preservan
  como recuperación privada en `state/credentials/recovered/opencode/`.
  No instalan OpenCode, no añaden proveedores al Composer ni cambian el
  backend único de h07. Se activarán únicamente mediante una capacidad h07
  explícita, con contrato y prueba operativa propios.
- El router semántico entrega CCE y REA como paquetes independientes. REA se
  instala desde su lockfile como `rea-agents` 6.9.0 en cada candidata y efectuó
  una inspección SQLite de sólo lectura desde ambas instalaciones externas. ECC
  no es un runtime h07: los registros pequeños se ignoran y los grandes se
  retienen sólo como evidencia reciente si una recuperación concreta los exige.
- Los candidatos `install.auth.next/` e `install.auth.verify/` ejecutaron una
  tarea Codex real desde la unidad externa sin leer estado ni plugins del host.
  La cuenta autenticada puede, no obstante, hidratar plugins remotos propios
  dentro de `state/codex-home/plugins/`; ese contenido es caché derivada,
  nunca fuente ni una dependencia declarada de h07. Su gobierno queda como
  pendiente antes de promover la instalación como autónoma.
  El volumen externo actual no conserva permisos POSIX privados. Por decisión
  del operador, se trata como almacenamiento físico privado; no se añade un
  keyring ni cifrado como dependencia de h07.
