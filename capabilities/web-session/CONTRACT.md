# Web-session contract

Owner: `h07`
Depends-on: `tools`, `state`

## Función

`web-session` ofrece a h07 una sesión de navegador o superficie web bajo un
contrato único. No es un segundo backend de agentes, ni un selector de modelos,
ni una instalación de Muse, OpenCode o una extensión de Chrome.

## Entradas

- Una intención h07 de navegación, lectura, interacción o entrega web.
- La superficie destino solicitada de forma explícita.
- Una autorización y una identidad de sesión h07 cuando la acción cambie
  estado o use una cuenta.

## Salidas

- Un resultado normalizado con la superficie, driver utilizado, evidencia,
  estado y motivo de bloqueo si aplica.
- Una referencia a la sesión h07; nunca una sesión opaca de un proveedor como
  fuente de memoria canónica.

## Límites

- El driver genérico de navegador es la ruta por defecto.
- Una diferencia de protocolo, autenticación, cuota o modelo de interacción
  puede justificar un subdriver por proveedor; su contrato vive bajo
  `drivers/<id>/`.
- Un subdriver no puede registrar modelos, memoria, herramientas globales ni
  otro backend.
- Las extensiones o conectores modificados de Chrome viven bajo el subdriver
  de su proveedor. Se inspeccionan, se versionan y se prueban separados; no
  se copian desde cachés de Codex ni se ejecutan al arrancar h07.
- La ausencia de un driver devuelve `blocked` explícito. No se sustituye por
  un MCP de OpenCode, Muse o un placeholder.

## Aceptación

La capacidad se promueve cuando un driver elegido realiza una interacción web
real desde una instalación externa, produce evidencia reutilizable y conserva
la misma sesión/memoria h07 sin rutas absolutas ni runtime paralelo.
