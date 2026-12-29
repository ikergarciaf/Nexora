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

## Referencias

- [Supabase y Prisma](https://supabase.com/docs/guides/database/prisma)
- [Limitaciones gratuitas de Render](https://render.com/docs/free)
- [Stripe Billing](https://stripe.com/es/billing/subscriptions/pricing)
- [Resend](https://resend.com/products/transactional-emails)
