# Nexora — plan de estabilización y lanzamiento comercial

## Objetivo del producto

Nexora debe venderse como una herramienta sencilla para mejorar la recepción y la gestión administrativa de pacientes de clínicas. La propuesta de valor debe centrarse en resultados medibles: menos tareas manuales, menos citas olvidadas, mejor seguimiento de solicitudes y una visión clara de la actividad.

No se debe convertir el producto en un sistema de diagnóstico, triaje médico ni recomendación sanitaria.

## Estado observado en la auditoría inicial

- Repositorio público con frontend React/TypeScript, API Express, Prisma y PostgreSQL.
- Hay módulos de agenda, pacientes, personal, tratamientos, facturación, reservas públicas, campañas y WhatsApp.
- Existen pruebas automatizadas y un workflow de CI.
- El último commit de `main` observado es del 27 de mayo de 2026.
- La última ejecución de CI observada para `main` terminó correctamente, pero no demuestra que la aplicación esté desplegada ni que los servicios externos estén configurados.
- El apartado de WhatsApp mostraba un estado «ACTIVO» y un formulario que llamaba a una ruta/campo no implementados. Se ha sustituido en esta rama por un estado explícito de «NO CONECTADO» y una descripción honesta de la demo.
- La ruta de configuración de clínica permitía modificar ajustes a cualquier miembro y devolvía el objeto completo de Tenant. Se ha limitado la escritura a OWNER/ADMIN y la respuesta a campos no sensibles.
- El esquema de validación no aceptaba `appointmentInterval` ni `timezone`, aunque el backend intentaba procesarlos. Se han añadido validaciones.

## Alcance recomendado del primer producto comercial

### Núcleo prioritario

1. Alta y acceso seguro de usuarios.
2. Separación estricta de datos por clínica.
3. Configuración de la clínica y sus horarios.
4. Agenda y gestión de citas.
5. Registro administrativo mínimo de pacientes.
6. Solicitudes de reserva pública.
7. Panel con métricas fiables y comprensibles.
8. Soporte, incidencias y guía de uso.

### Automatizaciones que deben completarse antes de venderlas como activas

1. Integración real con WhatsApp Business Platform: recepción de mensajes, verificación de webhooks, envío, plantillas y gestión de errores.
2. Asistente conversacional conectado a información aprobada por la clínica, con límites explícitos y derivación a una persona.
3. Recordatorios con consentimiento y preferencias, control de duplicados, registro de entrega y mecanismo de reintento.
4. Recuperación de solicitudes/citas y seguimiento, respetando la base jurídica, las preferencias y las bajas.
5. Métricas que permitan demostrar el valor mensual sin inventar resultados.

### Fuera del alcance inicial

- Diagnóstico, triaje, recomendaciones o decisiones clínicas automatizadas.
- Sustituir el software de historia clínica de la clínica.
- Almacenar historias clínicas, informes, recetas o documentos sanitarios sin una revisión específica de seguridad, privacidad y obligaciones aplicables.
- Automatizaciones masivas de marketing sin controles de consentimiento, oposición y baja.

## Bloqueos para producción

- Revisar autorización y aislamiento multi-tenant en todas las rutas, no solo en el middleware.
- Revisar permisos por rol y propiedad de cada registro.
- Completar pruebas de integración y de seguridad con dos clínicas y usuarios con roles distintos.
- Revisar autenticación, cookies, CSRF, CORS, límites de peticiones y sesiones.
- Revisar subidas de archivos, almacenamiento, acceso y borrado.
- Revisar copias de seguridad y restauración probada.
- Verificar migraciones desde una base vacía y desde una versión anterior.
- Configurar observabilidad, alertas y procedimiento de incidentes.
- Verificar Stripe en modo test y después en modo live, incluidos webhooks e idempotencia.
- Verificar correo transaccional y recuperación de contraseña.
- Confirmar despliegue real, dominio, TLS, variables y health checks.
- Revisión legal y contractual para RGPD/LOPDGDD, roles de responsable/encargado, contrato de encargo, subencargados, retención, derechos y, si corresponde, evaluación de impacto. No se debe afirmar cumplimiento legal sin esta revisión.

## Criterios de aceptación antes del primer cliente

- El flujo de alta, configuración, creación de paciente administrativo, reserva, cambio y cancelación funciona de extremo a extremo.
- Una clínica nunca puede leer, modificar ni inferir datos de otra clínica.
- Los permisos de propietario, administrador y empleado están probados.
- Ninguna función se presenta como activa si no está conectada y monitorizada.
- Los recordatorios y mensajes no se duplican ante reintentos.
- Los fallos de servicios externos se muestran de forma clara y no pierden solicitudes.
- Las pruebas, el typecheck, el build y la auditoría de dependencias tienen resultados revisados.
- Hay una copia de seguridad y se ha probado una restauración.
- El manual de uso y el procedimiento de soporte corresponden a la versión desplegada.
- Una clínica piloto ha completado un periodo de pruebas con datos ficticios antes de migrar datos reales.

## Modelo comercial inicial

Empezar con una implantación asistida y una cuota mensual sencilla. El precio debe cubrir infraestructura, mensajería, soporte y mantenimiento. No prometer resultados concretos de captación ni reducción de ausencias sin datos reales del piloto.

Cada clínica debe tener un proceso de incorporación: configuración, formación breve, prueba con datos ficticios, validación de los flujos y revisión mensual de indicadores.

## Regla de lanzamiento

No se declara Nexora «listo para clínicas» por tener un build correcto. Solo se considera listo cuando los flujos críticos se han probado en un entorno desplegado, las integraciones anunciadas funcionan, la separación de clínicas está verificada y los requisitos de privacidad y operación están resueltos.


## Cambios de producto y presentación — diciembre de 2026

La última pasada de estabilización y diseño ha reducido el mensaje comercial al alcance operativo verificable:

- La web pública ya no utiliza logotipos o testimonios ficticios como prueba social.
- Se han retirado promesas no verificadas sobre cifrado, alojamiento, cumplimiento normativo, sincronizaciones, automatizaciones y resultados comerciales.
- Las páginas por especialidad presentan los mismos procesos administrativos, sin prometer módulos clínicos específicos que no están listos para producción.
- Los planes y sus botones conducen a una solicitud de información/demo; no se presenta el formulario como una compra o alta de pago completada.
- La demostración de WhatsApp se identifica como simulación interna.
- Los paneles ya no precargan datos personales ficticios como si fueran los datos de una clínica real.
- Se han desactivado en la navegación del MVP las herramientas clínicas específicas y el historial clínico. La lista de pacientes queda enfocada en datos administrativos.

## Endurecimiento adicional de la API

- La API de pacientes acepta únicamente campos administrativos y devuelve respuestas limitadas a esos campos.
- Los endpoints de historia clínica, documentos clínicos, consentimientos, recetas y análisis clínico con IA no están montados en la API del MVP.
- La agenda valida que el paciente, profesional y sala pertenezcan a la clínica seleccionada; las operaciones de escritura requieren un rol operativo autorizado.
- Las subidas de logotipo se limitan a OWNER/ADMIN, validan el tamaño y la firma del archivo y se sirven mediante una ruta pública limitada a ficheros de logotipo. El directorio de documentos no se expone como contenido estático.
- La demo conversacional usa el endpoint de demostración, no consulta teléfonos de pacientes, no envía mensajes y no crea ni confirma citas.

## Dependencias y auditoría

Se han actualizado las dependencias directas afectadas por la auditoría de seguridad y se ha regenerado el lockfile en la rama de estabilización. El salto de versión de Nodemailer y Zod ha requerido adaptar el tipo del transporte de correo; el chequeo TypeScript completo y la auditoría de producción deben volver a ejecutarse sobre el último commit.

No se ha rebajado el umbral de CI: `npm audit --omit=dev --audit-level=high` debe seguir bloqueando vulnerabilidades high/critical. Las vulnerabilidades de severidad baja o moderada deben evaluarse y mantenerse registradas, aunque no bloqueen este umbral.

## Validación de esta pasada

El chequeo TypeScript de una ejecución reciente ha pasado después de las correcciones visuales y de alcance. El build, los tests y la auditoría de dependencias de la ejecución más reciente todavía deben terminar y revisarse. Un chequeo de tipos correcto no acredita por sí solo el aislamiento multi-tenant ni la preparación para producción.


## Recordatorios por correo — diciembre de 2026

Se ha implementado el trabajador de recordatorios por correo con:
- Ejecución programada cada hora mediante un servicio Cron de Render.
- Selección de citas programadas dentro de las próximas 24 horas y con email disponible.
- Reserva atómica del envío para evitar que dos ejecuciones envíen el mismo recordatorio.
- Registro de entrega por cita y liberación de intentos fallidos para permitir reintentos.
- Reinicio del estado del recordatorio al reprogramar una cita.
- Formato de fecha y hora según la zona horaria de la clínica.

La función requiere SMTP válido en el servicio web y en el servicio Cron, la migración 0007_add_appointment_reminder_tracking y una prueba real de entrega en el despliegue. No se ha habilitado el envío por WhatsApp ni SMS. La presencia del worker en el repositorio no acredita que el proveedor de correo esté conectado en producción.


## Arquitectura de despliegue y variables obligatorias

La configuración actual de producción está definida en `render.yaml`: el servicio web de Render ejecuta Express, sirve el build de Vite y aplica las migraciones Prisma al arrancar. El proceso Cron separado ejecuta los recordatorios. **Este es el destino previsto para una instalación funcional completa.**

La vista previa automática de Vercel compila el frontend estático de Vite. El repositorio no incluye una función serverless ni una regla de proxy para trasladar las rutas `/api` al backend de Render; por tanto, una vista previa de Vercel puede servir para revisar el aspecto, pero no acredita que el inicio de sesión, la agenda, las reservas ni los paneles funcionen. No utilizarla como entorno de producción.

Antes de habilitar una clínica real, configurar y probar:
- `APP_URL`: URL pública HTTPS del servicio web de Render. Es necesaria para verificación de correo, recuperación de contraseña, enlaces del portal y retorno de Stripe.
- `index.html` mantiene `noindex, nofollow` y no declara dominio canónico, imágenes sociales ni valoraciones mientras el dominio definitivo y la documentación legal no estén validados. Antes de lanzar públicamente, configura el dominio real, canonical y metadatos sociales verificados; elimina `noindex` solo cuando el sitio esté listo.
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` y `SMTP_FROM`: el remitente debe estar verificado por el proveedor. Sin esta configuración no se aceptan registros por contraseña, no se recuperan contraseñas y no se entregan recordatorios.
- `SALES_EMAIL`: buzón real que recibirá las solicitudes de demostración y propuestas enviadas desde la web.
- `DEMO_REQUESTS_ENABLED=true`: activar únicamente después de completar los datos del titular, la política de privacidad y el canal de contacto legal. El valor inicial en Render es `false`.
- `REGISTRATION_ENABLED=true`: activar solo después de completar y revisar los términos, la política de privacidad y el consentimiento de registro. Mientras esté en `false`, se bloquean las altas de cuentas nuevas y clínicas nuevas; el inicio de sesión de usuarios existentes sigue disponible.
- `BILLING_CHECKOUT_ENABLED=true`: no activar hasta que los planes tengan límites y prestaciones realmente aplicados, precios e impuestos validados, términos de renovación/cancelación publicados y Stripe probado primero en modo test. El valor inicial es `false`; mientras tanto, la contratación se gestiona mediante propuesta.
- `CORS_ORIGIN`: únicamente los orígenes frontend que realmente vayan a utilizarse.
- `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` y los seis identificadores de precio mensuales/anuales si se van a aceptar suscripciones. Registrar el webhook en `/api/webhooks/stripe` y probar primero en modo test.
- Confirmar que el servicio Cron tiene las mismas credenciales SMTP y acceso a la base de datos.
- Verificar el disco persistente para logotipos y una copia de seguridad/restauración real de PostgreSQL.

No considerar producción validada hasta probar el flujo completo desde la URL pública de Render con una cuenta y una clínica de prueba.
