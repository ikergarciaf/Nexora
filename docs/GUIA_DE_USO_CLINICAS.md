# Guía de uso de Nexora para clínicas

Esta guía explica el flujo básico de trabajo de una clínica en Nexora. La disponibilidad de algunas funciones depende del plan contratado y de que la integración correspondiente esté configurada.

> **Importante:** la demostración de WhatsApp incluida en el panel es una simulación interna. No conecta todavía un número real de WhatsApp Business ni envía mensajes a pacientes. No se debe presentar como una automatización activa.
>
> Hasta completar la revisión de seguridad, privacidad y obligaciones contractuales, utiliza datos ficticios en las pruebas. No introduzcas historias clínicas, diagnósticos, informes, recetas ni otra información sanitaria real.

## 1. Acceder a Nexora

1. Abre la dirección web que te haya facilitado el administrador de Nexora.
2. Inicia sesión con el correo y la contraseña de tu usuario.
3. Si no recuerdas la contraseña, utiliza «He olvidado mi contraseña».
4. Cada usuario debe utilizar su propia cuenta. No compartas credenciales entre trabajadores.

**Altas nuevas:** el registro de cuentas y la creación autónoma de clínicas están desactivados en la configuración inicial. Hasta que el administrador complete los requisitos legales y active el proceso, no intentes crear una cuenta desde la web. Para un piloto, solicita acceso al responsable de Nexora. Las cuentas antiguas que todavía no hayan verificado su correo deberán completar la verificación.

## 2. Crear o seleccionar la clínica

La creación autónoma de nuevas clínicas está desactivada en la configuración inicial. Si necesitas un entorno para un piloto, solicita que el administrador prepare y asigne la clínica después de completar la configuración legal y de privacidad.

Si ya tienes acceso a una o varias clínicas, selecciona el centro con el que vas a trabajar. Comprueba el nombre de la clínica antes de crear o modificar información.

Los datos de cada clínica deben mantenerse separados. Si detectas información que pertenece a otro centro, deja de utilizar el sistema y comunícalo al responsable.

## 3. Configurar la clínica

En el apartado **Configuración** revisa, como mínimo:

- Nombre comercial y especialidad.
- Dirección y datos de contacto.
- Teléfono y correo de recepción.
- Logotipo y color corporativo, si se utilizan.
- Zona horaria y duración habitual de las citas.
- La reserva pública permanece desactivada; no se puede activar desde el panel en esta versión.

Guarda los cambios y vuelve a abrir la configuración para comprobar que se han conservado.

Solo los responsables autorizados de la clínica deberían modificar estos datos.

## 4. Registrar pacientes

Desde **Pacientes** puedes consultar y gestionar los registros administrativos disponibles para la clínica.

Antes de crear un registro:

1. Busca por nombre o datos de contacto para evitar duplicados.
2. Comprueba que estás en la clínica correcta.
3. Introduce únicamente los datos necesarios para la finalidad del servicio.
4. Revisa que el teléfono y el correo sean correctos.

No utilices campos de notas para almacenar datos sanitarios reales durante la fase de pruebas. La clínica debe definir previamente qué información está autorizada para tratar en Nexora y bajo qué base jurídica.

## 5. Gestionar la agenda

La agenda muestra inicialmente el día actual de la clínica. Selecciona otra fecha o activa «Todas las fechas» para ampliar la consulta. Usa el buscador para consultar por nombre del paciente, servicio o estado y los controles «Anterior» y «Siguiente» para recorrer los resultados. El resumen «Hoy» utiliza la zona horaria configurada para la clínica.

Al crear o editar una cita, busca al paciente por nombre, correo o teléfono y selecciónalo en la lista. Si todavía no existe, pulsa «Crear paciente aquí» y después «Crear y seleccionar». El alta utiliza los datos administrativos introducidos y mantiene abierto el formulario de cita. Los formularios muestran los errores de guardado para que puedas corregir los datos y reintentar.

En **Agenda** puedes consultar las citas y trabajar con la planificación del centro.

Flujo recomendado:

1. Comprueba el día y la zona horaria.
2. Selecciona o registra al paciente.
3. Elige fecha, hora y duración.
4. Revisa que no exista otra cita que se solape.
5. Guarda la cita y comprueba que aparece en la agenda.
6. Actualiza su estado cuando corresponda.

Si una cita no aparece, no la vuelvas a crear inmediatamente: actualiza la vista y comprueba primero si se guardó para evitar duplicados.

## 6. Servicios y tratamientos

En **Tratamientos** configura los servicios que ofrece la clínica, con sus nombres, descripciones y precios cuando proceda.

Comprueba las unidades y el importe antes de guardar. Realiza una prueba con datos ficticios antes de utilizar esta información en procesos administrativos reales.

## 7. Reservas públicas

**Estado actual: desactivado y no habilitable desde el panel.** El motor de disponibilidad todavía utiliza una franja genérica de 09:00 a 20:00 todos los días y no permite configurar horarios semanales, festivos, cierres ni disponibilidad por profesional. Por seguridad operativa, Nexora bloquea la activación de nuevas reservas públicas hasta implementar esa configuración. Si una clínica tuviera la opción activada de una versión anterior, puede desactivarla desde el panel.

No compartas ni publiques enlaces de reserva con pacientes en esta versión. Antes de reactivar esta función deben completarse el calendario semanal por clínica/profesional, los festivos y cierres, la comprobación de conflictos y las pruebas de extremo a extremo. El formulario público exige además confirmar que se ha leído la información de privacidad y registra la versión y fecha de esa aceptación junto a la solicitud. Esta casilla no sustituye la revisión y publicación de la política legal definitiva.

Cuando la función vuelva a habilitarse, cada solicitud deberá revisarse y confirmarse por la clínica; no debe interpretarse como una cita confirmada automáticamente.

## 8. Recordatorios por correo

Nexora incluye un trabajador programado que revisa las citas próximas y puede enviar un recordatorio por correo una sola vez por cita. La programación se incluye en el blueprint de Render y se ejecuta cada hora.

Para que funcione en el entorno desplegado deben estar configuradas y verificadas las variables SMTP (SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS y SMTP_FROM), y la migración de seguimiento de entregas debe estar aplicada. Si el proveedor de correo no está configurado o rechaza el mensaje, el trabajador no marca el recordatorio como enviado y puede volver a intentarlo en una ejecución posterior.

El recordatorio se envía por correo a pacientes con una dirección registrada y citas en estado programado o confirmado dentro de las próximas 24 horas. Si una cita se cancela o se cambia de hora, se actualiza el estado de su recordatorio. **Esta función no envía mensajes por WhatsApp ni SMS.** Antes de activarla para pacientes reales, la clínica debe validar su política de comunicaciones y la información de privacidad.

## 9. Demostración de WhatsApp

El apartado **Recepción por WhatsApp** permite abrir una simulación para revisar la experiencia conversacional.

- La demostración no equivale a una conexión con WhatsApp Business.
- No recibe mensajes de un número externo.
- No solicita ni consulta el teléfono de pacientes.
- No crea ni confirma citas.
- No envía mensajes, confirmaciones ni recordatorios reales.
- No debe utilizarse para gestionar conversaciones reales con pacientes.

La conexión real requiere configurar WhatsApp Business Platform, verificar las credenciales, registrar y validar el webhook y probar el flujo de recepción y envío. También requiere definir los textos, horarios, límites y procedimiento de derivación a una persona.

## 10. Usuarios y seguridad

- Utiliza una cuenta individual.
- Cierra sesión al terminar en equipos compartidos.
- Asigna únicamente los permisos necesarios.
- No compartas enlaces privados, contraseñas ni códigos de acceso.
- Comunica de inmediato cualquier acceso extraño, error de permisos o posible exposición de información.
- No exportes ni descargues información de pacientes salvo que exista una necesidad autorizada.
- En **Configuración → Privacidad y tus datos** puedes exportar los datos personales asociados a tu cuenta.
- La eliminación de una cuenta con contraseña requiere confirmación. Si eres el único propietario de una clínica, solicita a Nexora la transferencia de propiedad antes de eliminar tu cuenta; no se borrarán automáticamente los datos del centro.
- Las cuentas que utilizan únicamente Google deben tramitar la eliminación mediante el canal de privacidad indicado en la política de Nexora.
- Las solicitudes relativas a datos de pacientes corresponden a la clínica responsable del tratamiento, no a la exportación de la cuenta del usuario.

## 11. Problemas habituales

| Problema | Qué hacer |
|---|---|
| No puedo iniciar sesión | Comprueba el correo, la contraseña y el estado de la cuenta. Usa la recuperación de contraseña si procede. |
| No aparece mi clínica | Contacta con el administrador para revisar tu acceso. |
| No veo una cita | Actualiza la agenda y comprueba la fecha, la zona horaria y la clínica seleccionada. |
| No se guardan los cambios | Comprueba los campos obligatorios y vuelve a intentarlo. Si persiste, anota la hora y el apartado afectado. |
| La demostración de WhatsApp no responde | Comprueba que estás usando el modo demo. No representa una conexión real de WhatsApp. |

Al comunicar una incidencia, incluye el apartado, los pasos para reproducirla, la hora aproximada y una captura sin datos personales ni sanitarios.

## 12. Buenas prácticas para la clínica

Al inicio de cada jornada:

- Revisa las citas del día.
- Comprueba las solicitudes pendientes.
- Identifica posibles duplicados o datos de contacto incompletos.

Al final de cada jornada:

- Revisa el estado de las citas.
- Comprueba que no quedan solicitudes sin atender.
- Cierra la sesión en los dispositivos compartidos.

La clínica debe mantener sus propios procedimientos de privacidad, atención al paciente, conservación documental y gestión de incidencias. Nexora no sustituye esos procedimientos ni el criterio de los profesionales sanitarios.
