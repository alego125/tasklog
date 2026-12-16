# Acceso de solo lectura para vencimientos de Cursor

La integración está desactivada por defecto. Expone solo `GET /api/integrations/due-digest`
en el backend HTTPS. No emite sesiones ni acepta tokens de inicio de sesión. La cuenta se fija
en el backend; el cliente no puede indicar una cuenta, proyecto, fecha ni ampliar el alcance.

Devuelve la fecha local argentina y un conjunto de filas con tarea, proyecto, vencimiento,
responsable (o nulo) y estado. Solo incluye tareas pendientes vencidas, de hoy o de los
próximos tres días calendario, en proyectos activos a los que la cuenta tiene acceso vigente.
Excluye temas de reuniones, proyectos archivados, tareas completadas y sin fecha. No devuelve
IDs, comentarios, notas, registros, usuarios ni contenido de reuniones. No habilita CORS,
no almacena la respuesta en caché y no expone ninguna operación de escritura.

## Configuración y revocación

1. Confirmar en el backend el ID de la cuenta de Cursor que aprobó el informe. No usar
   un ID suministrado por el cliente. No copiar información de la cuenta al repositorio.
2. Generar una credencial independiente de alta entropía: prefijo `cursor_digest_`
   y 32 bytes aleatorios representados como 64 caracteres hexadecimales en minúscula.
   Guardar la credencial únicamente en el almacén seguro del cliente del informe.
   No ponerla en el navegador, chat, código, Git, URL, logs ni prompt programado.
3. Configurar `CURSOR_DIGEST_USER_ID` y `CURSOR_DIGEST_TOKEN_SHA256` en el **backend**.
   El segundo es el SHA-256 hexadecimal en minúscula de la credencial completa
   (prefijo incluido). El frontend no debe recibir ninguno de estos valores.
4. El cliente autorizado envía `Authorization: Bearer <credencial>` solo al backend
   HTTPS verificado. No seguir redirecciones con ese encabezado. Comparar una lectura
   exitosa con el informe de Cursor y probar la ejecución desatendida antes de habilitar
   el envío. Sin una bóveda segura en el cliente, dejar la integración desactivada.
5. Para revocar, quitar la configuración o reemplazar el hash con uno nuevo y
   reiniciar/desplegar el backend. Quitar acceso a un proyecto retira sus filas de
   la siguiente lectura. Los fallos y las respuestas incompletas no deben enviarse
   como informes vacíos.

El acceso a Gmail, los feriados y la deduplicación de envíos pertenecen al programador
que usa este endpoint. La API de Cursor no obtiene permisos sobre Gmail ni envía correos.
