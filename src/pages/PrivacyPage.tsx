import { FrontendNavbar } from '../components/FrontendNavbar';

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-slate-50">
      <FrontendNavbar />
      <main className="mx-auto max-w-3xl px-6 pb-20 pt-32">
        <p className="mb-3 inline-flex rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 ring-1 ring-amber-200">Documento provisional · Revisión pendiente</p>
        <h1 className="text-3xl font-semibold tracking-tight text-slate-950">Información sobre privacidad</h1>
        <p className="mt-4 text-sm leading-relaxed text-slate-600">Esta página es un borrador informativo y no sustituye la política de privacidad ni el contrato de encargo que deben aprobarse antes de ofrecer Nexora en producción.</p>
        <div className="mt-8 space-y-7 rounded-2xl border border-slate-200 bg-white p-6 text-sm leading-relaxed text-slate-600 shadow-sm">
          <section><h2 className="text-base font-semibold text-slate-900">Titular y contacto</h2><p className="mt-2">Antes de publicar el servicio deben incorporarse la razón social o nombre del titular, NIF, domicilio, correo de privacidad y demás datos de identificación del responsable que correspondan.</p></section>
          <section><h2 className="text-base font-semibold text-slate-900">Qué información puede tratar la aplicación</h2><p className="mt-2">La versión en validación puede gestionar datos de cuenta, datos de la clínica, datos de contacto de pacientes y datos administrativos asociados a citas. El alcance exacto debe contrastarse con el despliegue y la configuración utilizados.</p></section>
          <section><h2 className="text-base font-semibold text-slate-900">Datos sanitarios</h2><p className="mt-2">El MVP comercial actual no está preparado para almacenar historias clínicas, diagnósticos, informes, recetas ni otra información sanitaria. No introduzcas datos sanitarios reales ni utilices los módulos clínicos desactivados.</p></section>
          <section><h2 className="text-base font-semibold text-slate-900">Responsabilidades y proveedores</h2><p className="mt-2">Antes de producción deben definirse los roles de responsable y encargado, los subencargados, las ubicaciones de tratamiento, las transferencias internacionales, las medidas de seguridad y los contratos aplicables. No se debe asumir que un proveedor está activo o que los datos se alojan en una región concreta sin verificarlo.</p></section>
          <section><h2 className="text-base font-semibold text-slate-900">Finalidades, base jurídica y conservación</h2><p className="mt-2">Las finalidades, bases jurídicas, plazos de conservación, criterios de supresión y procedimientos para atender derechos deben concretarse según el servicio efectivamente contratado y las instrucciones de cada clínica.</p></section>
          <section><h2 className="text-base font-semibold text-slate-900">Seguridad e incidencias</h2><p className="mt-2">Las medidas técnicas y organizativas, copias de seguridad, restauración, control de accesos y gestión de incidentes deben documentarse y probarse antes de procesar datos personales reales. Esta página no constituye una certificación ni una declaración de cumplimiento normativo.</p></section>
        </div>
      </main>
    </div>
  );
}
