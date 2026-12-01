# Continuidad y cambio de proveedor

## Objetivo

Cambiar de proveedor o agente sin perder el trabajo en curso. El proveedor es
un ejecutor intercambiable; h07 conserva el trabajo, el estado y la evidencia.

## Frontera portable

Cada cambio debe dejar en `state/` y/o en el artefacto de trabajo:

- objetivo e intención;
- decisiones tomadas y su procedencia;
- artefactos creados o modificados;
- evidencia y comandos verificables;
- pendientes y bloqueos;
- siguiente acción ejecutable.

No son frontera portable: cookies, sesiones web, cachés de plugins, memoria
biográfica del proveedor, prompts internos ni bases privadas del agente.

## Protocolo

1. Cerrar el turno del agente actual con un paquete de handoff acotado.
2. Escribirlo en el estado h07 antes de cambiar de proveedor.
3. Verificar que los artefactos existen en la ruta de trabajo o externa.
4. Iniciar el agente siguiente sólo con ese paquete y las herramientas h07
   declaradas.
5. Registrar el resultado, incluyendo cualquier pérdida de capacidad.

## Criterio antes de UI/Desktop

Debe funcionar un cambio headless entre dos proveedores/agentes sobre una tarea
real, con recuperación del mismo estado y continuación verificable. La UI se
abre después de esa prueba; la UI no puede convertirse en la única ruta para
guardar o recuperar trabajo.
