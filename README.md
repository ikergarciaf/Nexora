# Nexora — Gestión de recepción y operaciones para clínicas

Nexora es una aplicación web en evolución para ayudar a clínicas y centros de salud a organizar su recepción, agenda y tareas administrativas desde un único panel.

## Alcance actual

El MVP se centra en los procesos operativos que pueden validarse sin sustituir el software clínico de un centro:

- Agenda y gestión de citas.
- Registro administrativo y datos de contacto de pacientes.
- Configuración básica del centro, servicios, duración predeterminada de las citas y zona horaria.
- Gestión de usuarios y equipo.
- Flujo de solicitud de reserva pública preparado, pero desactivado hasta implementar horarios semanales, festivos y disponibilidad por profesional.
- Panel de actividad para consultar la operativa del centro.

La creación de una clínica requiere verificar el correo de la cuenta. La configuración semanal de apertura aún no está disponible en esta versión.

La reserva pública no se puede activar desde el panel en esta versión: el horario genérico todavía no representa la disponibilidad real de cada clínica. El formulario exige confirmar la lectura de la información de privacidad y guarda esa versión junto a la solicitud.\n\nLa demostración conversacional de recepción es interna y basada en reglas. **No equivale a una conexión activa con WhatsApp Business ni utiliza IA generativa.** El correo transaccional es necesario para verificar registros y recuperar contraseñas. Para recibir solicitudes comerciales, configura `SALES_EMAIL` y activa `DEMO_REQUESTS_ENABLED=true` solo después de completar la política de privacidad. El alta de cuentas nuevas permanece desactivada (`REGISTRATION_ENABLED=false`) hasta finalizar la revisión legal. La contratación automática por Stripe también permanece desactivada (`BILLING_CHECKOUT_ENABLED=false`) hasta que los límites de los planes, precios y condiciones estén validados; mientras tanto, las solicitudes se tramitan mediante propuesta. El trabajador de recordatorios por correo está implementado con control de duplicados y programación horaria en Render, pero solo funciona cuando el despliegue incluye la migración y se configuran credenciales SMTP válidas, incluido un remitente verificado (`SMTP_FROM`). Si SMTP no está disponible, los registros por contraseña y la recuperación de contraseña no se completan correctamente. No se envían recordatorios por WhatsApp.

Los módulos de historia clínica y herramientas clínicas específicas por especialidad no forman parte del alcance comercial actual y están desactivados desde el panel. No introduzcas datos sanitarios reales en la versión de pruebas.

## Estado del producto

Nexora está en fase de estabilización y validación. El destino previsto para una instalación funcional completa es el servicio web de Render definido en `render.yaml`, que ejecuta el backend y sirve el frontend en el mismo origen. La vista previa automática de Vercel es únicamente frontend estático y no incluye un proxy API; no sirve para validar los flujos funcionales. El repositorio contiene integraciones preparatorias para algunos servicios externos, pero su presencia en el código no significa que estén configuradas o listas para producción.

Antes de incorporar una clínica se deben completar, como mínimo, la revisión de permisos y aislamiento entre centros, el análisis de dependencias, las pruebas de integración, la configuración de copias de seguridad y la revisión legal y de privacidad aplicable.

## Stack técnico

- **Frontend:** React 19, TypeScript, Vite y Tailwind CSS.
- **Backend:** Node.js, Express y TypeScript.
- **Datos:** PostgreSQL y Prisma.
- **Autenticación:** sesiones/token de aplicación y proveedores configurables.
- **Servicios en preparación:** Stripe, SMTP, Google OAuth, WhatsApp/Twilio y API de IA.
- **Calidad:** Vitest, TypeScript y GitHub Actions.

## Requisitos

- Node.js 20 o superior.
- PostgreSQL compatible con la versión de Prisma del proyecto.

## Desarrollo local

```bash
npm install
cp .env.example .env
```

Configura en `.env` únicamente las variables necesarias para el entorno local y después ejecuta:

```bash
npm run db:push
npm run dev
```

Utiliza una base de datos de desarrollo y datos ficticios. No conectes servicios reales ni importes datos de pacientes para probar cambios.

## Comandos útiles

| Comando | Descripción |
|---|---|
| `npm run dev` | Inicia la aplicación en desarrollo. |
| `npm run build` | Genera el build de producción. |
| `npm run test:run` | Ejecuta las pruebas automatizadas. |
| `npm run lint` | Comprueba los tipos de TypeScript. |
| `npm run db:migrate` | Ejecuta migraciones en desarrollo. |
| `npm run db:seed` | Carga datos de prueba. |
| `npm run reminders` | Ejecuta manualmente el trabajador de recordatorios por correo. |
| `npm run start` | Inicia el servidor en modo producción. |

## Documentación

- [Prueba y contratación](docs/CONTRATACION.md)
- [Investigación comercial](docs/INVESTIGACION_COMERCIAL.md)

- [Guía de uso para clínicas](docs/GUIA_DE_USO_CLINICAS.md)
- [Plan de estabilización y lanzamiento](docs/PLAN_DE_LANZAMIENTO.md)

## Seguridad y privacidad

No se debe afirmar que Nexora cumple por sí solo todos los requisitos del RGPD/LOPDGDD ni que dispone de certificaciones, cifrado, alojamiento o copias de seguridad concretas sin evidencia técnica y contractual. Antes de tratar datos reales, deben revisarse las medidas de seguridad, los roles de responsable y encargado, los subencargados, la conservación, los derechos y los procedimientos de incidentes.

## Licencia

MIT — consulta el archivo [LICENSE](LICENSE).
