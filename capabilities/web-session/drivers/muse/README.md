# muse.ai driver boundary

Discovery confirmó que los tres puentes históricos son específicos de
`muse.ai`, no conectores web genéricos:

- navegador/CDP para la aplicación web de Muse;
- pasarela interna de Muse autenticada mediante cookies;
- socket local de Muse Gadget, respaldado por un dispositivo emparejado.

`muse` permanece únicamente como nombre de superficie dentro de
`web-session`, nunca como capacidad, backend, selector de modelos o plataforma
paralela. Este directorio no contiene una copia de Muse, credenciales, cachés
ni un proceso ejecutable.

`muse.ai`, `meta.ai` y `meta.com` son superficies distintas. Este driver no
representa ni accede a `meta.ai` o `meta.com`.

La pasarela histórica que ofrecía un shim compatible con OpenAI queda excluida:
una superficie web no se convierte en proveedor del Composer.

Antes de promover un driver se elegirá una sola modalidad para el caso de uso
real, con contrato, procedencia, permisos y evidencia desde la unidad externa.
