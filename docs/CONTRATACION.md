# Prueba y contratación

## Recorrido

La página pública `/explorar` permite confirmar y crear citas ficticias, consultar pacientes y servicios de ejemplo y reiniciar la demo. Los cambios se mantienen solo en la página abierta.

1. La portada enlaza a `/prueba`. Cuando el alta está disponible, el formulario crea una clínica con 14 días de prueba y solicita la verificación del correo. No pide tarjeta.
2. Desde el panel, «Ver planes» abre `/suscripcion`. También se puede llegar desde los precios públicos.
3. La persona elige su clínica, plan y periodo. La página consulta los importes configurados en Stripe y muestra el importe por periodo.
4. «Continuar al pago» abre Stripe Checkout cuando la contratación está habilitada y existe un precio válido. El cobro comienza al contratar. No se añade otra prueba en Checkout.
5. Al regresar se consulta el estado de la suscripción. La confirmación del proveedor puede tardar. «Actualizar estado» vuelve a consultarlo.
6. Una suscripción activa ofrece acceso al portal de gestión de Stripe cuando el proveedor está configurado.

En el panel, la guía inicial abre directamente los formularios pendientes. Durante la prueba se muestra el tiempo restante y un resumen de pacientes añadidos, citas creadas y citas completadas dentro del periodo. Son recuentos de actividad registrada, sin estimaciones de ahorro. El enlace a planes abre la selección de clínica y periodo.

## Preparación comercial

Antes de habilitar el alta o el cobro, completar los textos legales y definir precios, impuestos, renovación, cancelación, prestaciones y soporte. Los servicios de acompañamiento y diseño web necesitan un alcance y una entrega acordados por separado.

El entorno necesita PostgreSQL con las migraciones aplicadas, una URL pública y correo transaccional operativo para la verificación. `REGISTRATION_ENABLED` controla el alta. `BILLING_CHECKOUT_ENABLED` controla la contratación automática. Ambos permanecen desactivados por defecto.

Para contratar con Stripe se necesitan la cuenta del proveedor, los precios recurrentes mensuales y anuales de cada plan y el portal de cliente configurado. Los identificadores se indican mediante `STRIPE_PRICE_STARTER`, `STRIPE_PRICE_PRO`, `STRIPE_PRICE_PREMIUM` y sus variantes `_YEAR`. El despliegue necesita también la configuración de Stripe correspondiente a su entorno. No incluyas credenciales en el repositorio.

## Verificación pendiente en un entorno conectado

- Crear una clínica ficticia, recibir el correo y completar su primer acceso.
- Comprobar la fecha de fin de prueba y el comportamiento al vencer.
- Seleccionar otra clínica de la misma cuenta y revisar que el pago corresponde a la elegida.
- Usar Stripe en modo de pruebas para completar y cancelar un pago, confirmar el estado y abrir el portal.
- Comprobar renovaciones, cancelaciones y pagos fallidos con el proveedor.
- Revisar los textos contractuales y la privacidad con profesionales competentes antes de incorporar datos reales.

Las pruebas unitarias con servicios simulados no sustituyen estas comprobaciones. No se ha activado ningún cobro real desde el repositorio.
