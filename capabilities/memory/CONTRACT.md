# Memory contract

Owner: `h07`
Depends-on: `cce`

## Continuidad

La memoria canónica h07 es la frontera común entre proveedores y agentes. Los
proveedores pueden aportar contexto o evidencia, pero no son dueños de la
memoria. La recuperación se entrega en paquetes acotados y con procedencia;
no se importan historiales completos, cachés ni memoria biográfica externa.

## Aceptación

Un cambio de proveedor debe poder recuperar el mismo estado, decisiones,
artefactos y pendientes desde h07, aunque el proveedor anterior quede
inaccesible.
