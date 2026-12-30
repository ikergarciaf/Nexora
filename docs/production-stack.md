# Servicios para comercializar Nexora

## Arquitectura recomendada

- Render para la aplicación Node y sus tareas programadas.
- Supabase PostgreSQL para los datos. Mantener proyectos independientes para pruebas y producción.
- Stripe Checkout y Billing para las suscripciones de las clínicas.
- Resend para correos transaccionales mediante HTTPS. Nexora conserva SMTP como alternativa.

Render bloquea las conexiones SMTP salientes a los puertos 25, 465 y 587 en sus servicios web gratuitos. La API HTTPS de Resend evita esa limitación. Para envíos a clínicas reales, Resend requiere un dominio verificado.

## Antes de vender

1. Identificar el proyecto de Supabase existente y determinar si contiene datos reales. No ejecutar migraciones de prueba sobre él.
2. Preparar un entorno independiente de pruebas y validar las migraciones y el recorrido completo con datos ficticios.
3. Configurar el proveedor de correo y comprobar la entrega de mensajes de registro y recuperación.
4. Validar en Stripe de pruebas el catálogo, la contratación, las renovaciones, la cancelación y la actualización del estado.
5. Completar las condiciones comerciales, los textos de privacidad y la revisión profesional independiente antes de habilitar registros o cobros reales.
6. Elegir capacidad de producción, copias de seguridad y un procedimiento probado de restauración.

La configuración comercial permanece desactivada hasta completar estas comprobaciones. Los servicios gratuitos de Render sirven para pruebas, con limitaciones de disponibilidad.

## Evidencias del recorrido comercial

Las pruebas automáticas de contratación utilizan Stripe simulado. Cubren los seis precios, el portal, los periodos de facturación y el comportamiento cuando la contratación está desactivada. Las pruebas de correo simulan la respuesta de Resend. Ninguna confirma una entrega o un pago externo.

En un entorno de pruebas independiente, con una clínica ficticia, queda por registrar estas evidencias

1. Abrir la página de prueba, completar el alta y recibir el correo de confirmación.
2. Entrar en la clínica y crear una cita administrativa con datos ficticios.
3. Elegir la clínica y el plan, completar el pago de prueba en Stripe y comprobar que el estado confirmado aparece en Nexora.
4. Cancelar desde el portal de prueba y comprobar el estado y la fecha efectiva de cancelación.
5. Comprobar la recepción del correo de recuperación y de un recordatorio de prueba.

La disponibilidad pública del alta exige que esté habilitada y que exista configuración de correo. La configuración por sí sola no acredita la entrega.

Los textos de privacidad y condiciones siguen siendo borradores. Para completarlos hacen falta los datos del titular, el contacto de privacidad y las condiciones comerciales aprobadas. Solicitar revisión profesional antes de publicar la versión contractual.

## Referencias

- [Supabase y Prisma](https://supabase.com/docs/guides/database/prisma)
- [Limitaciones gratuitas de Render](https://render.com/docs/free)
- [Stripe Billing](https://stripe.com/es/billing/subscriptions/pricing)
- [Resend](https://resend.com/products/transactional-emails)
