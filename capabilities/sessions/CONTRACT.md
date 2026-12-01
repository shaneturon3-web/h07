# Sessions contract

Owner: `h07`
Depends-on: `state`

## Continuidad entre proveedores y agentes

Una sesión h07 es un registro portable de trabajo, no una conversación
propietaria de Codex, Meta.ai u otro proveedor. Debe conservar intención,
entradas, decisiones, artefactos, evidencia, pendientes y el siguiente paso.
El proveedor o agente activo puede cambiarse sin copiar su caché ni adoptar su
formato privado.

## Aceptación

La capacidad queda aceptada cuando un trabajo iniciado con un proveedor puede
cerrarse, recuperarse desde `state/` y continuar con otro agente usando un
paquete de contexto acotado, sin depender del proceso, sesión web, UI o
credencial del proveedor anterior.
