# muse.ai driver contract

Owner: `h07.web-session`
Depends-on: `web-session`

## Alcance

Este driver conecta una sesión h07 con `muse.ai` cuando una operación necesita
esa superficie concreta. No registra modelos, no ofrece un endpoint compatible
con OpenAI y no convierte un chat de Muse en un subagente permanente.

## Modalidades descubiertas

| Modalidad | Transporte | Estado para h07 |
|---|---|---|
| navegador | Chrome/CDP, sesión ya iniciada | candidata si la tarea requiere UI web |
| pasarela | protocolo interno, cookies y gateway no versionado | no promover sin una necesidad exclusiva y una revisión de seguridad |
| gadget | socket local del SDK oficial y dispositivo emparejado | candidata si la tarea requiere comunicación Link autorizada |

Sólo una modalidad puede estar activa para una operación. La selección es parte
del plan de `web-session`, no una preferencia persistente del proveedor.

## Entradas

- Una operación explícita de `web-session` dirigida a `muse.ai`.
- Autorización h07 y, para escritura, confirmación adecuada a la acción.
- Credenciales o pairing bajo estado privado, nunca dentro de este driver.

## Salidas

- Resultado con modalidad, referencia de sesión, evidencia y límites.
- Un bloqueo explícito si falta login, pairing, permiso o driver promovido.

## No aceptado

- Shim OpenAI-compatible.
- Registro en el selector del Composer.
- Sincronización de chats como memoria canónica.
- Copia de perfiles Chrome, cookies o cachés desde Latitude.

## Identidad de superficie

Este contrato no cubre `meta.ai` ni `meta.com`. Si alguna de esas superficies
requiere una integración, tendrá su propio driver bajo `web-session` tras
discovery independiente.
