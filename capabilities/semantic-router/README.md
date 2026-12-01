# Semantic router

Owner único para entregar paquetes CCE, ECC y REA por necesidad. Esta
declaración no activa paquetes inexistentes ni inventa runtime.

CCE y REA están disponibles por discovery local. REA se reconstruye desde el
lockfile de `packages/rea/` como `rea-agents` 6.9.0 y se ejecuta sólo contra un
target autorizado. ECC no se recupera como runtime h07: sus registros quedan
fuera de la memoria canónica y sólo pueden consultarse como evidencia reciente
si hace falta.
