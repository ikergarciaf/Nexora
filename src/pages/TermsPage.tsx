import { FrontendNavbar } from '../components/FrontendNavbar';

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-slate-50">
      <FrontendNavbar />
      <main className="mx-auto max-w-3xl px-6 pb-20 pt-32">
        <p className="mb-3 inline-flex rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 ring-1 ring-amber-200">Borrador · No constituye todavía un contrato</p>
        <h1 className="text-3xl font-semibold tracking-tight text-slate-950">Condiciones del servicio</h1>
        <p className="mt-4 text-sm leading-relaxed text-slate-600">Estas condiciones son un esquema de trabajo. Deben completarse con los datos del titular, alcance contratado, precios, impuestos, niveles de servicio y condiciones legales antes de aceptar clientes.</p>
        <div className="mt-8 space-y-7 rounded-2xl border border-slate-200 bg-white p-6 text-sm leading-relaxed text-slate-600 shadow-sm">
          <section><h2 className="text-base font-semibold text-slate-900">1. Titular y contratación</h2><p className="mt-2">La versión definitiva debe identificar a la entidad o persona que presta el servicio, sus datos fiscales y de contacto, y el procedimiento válido para contratarlo.</p></section>
          <section><h2 className="text-base font-semibold text-slate-900">2. Alcance actual</h2><p className="mt-2">Nexora está en fase de validación. El MVP se orienta a la gestión administrativa de pacientes, agenda, servicios, equipo y solicitudes de reserva. La disponibilidad de cada función debe constar en la propuesta aceptada por la clínica.</p></section>
          <section><h2 className="text-base font-semibold text-slate-900">3. Funciones no disponibles</h2><p className="mt-2">La demostración de WhatsApp no conecta un número real ni envía mensajes. Las automatizaciones, los recordatorios, la IA y las integraciones externas no deben considerarse activas salvo que se configuren, prueben y documenten expresamente.</p></section>
          <section><h2 className="text-base font-semibold text-slate-900">4. Uso permitido</h2><p className="mt-2">Durante la fase de pruebas deben utilizarse datos ficticios. El MVP no debe utilizarse para almacenar historias clínicas, diagnósticos, recetas ni otra información sanitaria hasta que exista una revisión específica y autorización de puesta en producción.</p></section>
          <section><h2 className="text-base font-semibold text-slate-900">5. Precio, pago y cancelación</h2><p className="mt-2">Los importes mostrados en la web son referencias comerciales sujetas a confirmación. El método de pago, periodicidad, impuestos, renovación, cancelación, reembolsos y exportación de datos deben quedar definidos en el contrato final. No se entenderá formalizada una compra por solicitar una demostración.</p></section>
          <section><h2 className="text-base font-semibold text-slate-900">6. Disponibilidad y soporte</h2><p className="mt-2">Los tiempos de disponibilidad, mantenimiento, soporte, copias de seguridad, recuperación y notificación de incidencias deben establecerse en el acuerdo de servicio aplicable.</p></section>
          <section><h2 className="text-base font-semibold text-slate-900">7. Revisión legal</h2><p className="mt-2">Antes de aceptar clientes, este documento debe revisarse junto con la política de privacidad, el contrato de encargo de tratamiento y las condiciones de los proveedores externos.</p></section>
        </div>
      </main>
    </div>
  );
}
