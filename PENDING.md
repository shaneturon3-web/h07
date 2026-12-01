# Pendientes h07

Lista única y editable. Si no quedan pendientes, este archivo debe eliminarse.

| Estado | Pendiente | Evidencia / siguiente acción |
|---|---|---|
| pendiente diferido | Adaptador Meta.ai/MCP | `browse` 0.1.5 está instalado y conectado a Chrome, y Meta.ai está abierto. La extensión Muse v2.1.12 se identificó en OptiPlex y Latitude, pero no se integra todavía. Se retomará sólo cuando una tarea concreta necesite esa superficie; el adaptador intercambiará trabajo acotado y evidencia, sin absorber la memoria del proveedor. |
| completado | Verificar continuidad headless entre proveedores/agentes | Handoff real verificado en `install.auth.next` e `install.auth.verify`: el segundo agente recuperó la sesión, contexto, checkpoints, artefactos de workbook y evidencia; cambió de `provider-a` a `provider-b` y continuó el trabajo. |
| en curso | Elegir host de Codex Plus (+) | Codex integrado y wrapper funcionan headless. El baseline portable es `0.154.0`; la alpha `0.163.0-alpha.11` de Latitude no se adopta. Faltan pruebas de app-server/MCP para Composer, UI, memoria compartida, persistencia, tools/MCP y delta. |
| pendiente | Code Mode host y plugins remotos | La tarea headless normal funciona localmente. Codex reportó ausencia de `codex-code-mode-host` y fallos al descargar dos bundles remotos; investigar sólo si UI/Composer necesita Code Mode o esos plugins. |
| en curso | UI web h07 | La UI web fue trasplantada desde la fuente de discovery, corrigió el entrypoint para rutas con espacios y responde desde ambas candidatas externas. Falta probar el flujo completo Plan/Work/approval y la continuidad visual antes de cerrar este módulo. |
| siguiente | Desktop launcher h07 | Se trasplantó el launcher como superficie separada, pero no se instala todavía como entrada del sistema. Falta verificar apertura Chromium/app-window y rollback sin tocar Core. |

## Regla

Cada pendiente se elimina de esta tabla cuando queda resuelto y documentado.
Los cambios históricos permanecen en `log/`; no se duplican aquí.
