import { FrontendNavbar } from '../components/FrontendNavbar';

export default function CookiesPage() {
  return (
    <div className="min-h-screen bg-slate-50">
      <FrontendNavbar />
      <main className="mx-auto max-w-3xl px-6 pb-20 pt-32">
        <p className="mb-3 inline-flex rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 ring-1 ring-amber-200">Inventario pendiente de verificación</p>
        <h1 className="text-3xl font-semibold tracking-tight text-slate-950">Cookies y almacenamiento local</h1>
        <p className="mt-4 text-sm leading-relaxed text-slate-600">La lista definitiva debe basarse en una inspección técnica de la web y de todos los servicios externos que se activen en producción. No se debe declarar que se utilizan o no cookies de terceros sin comprobarlo.</p>
        <div className="mt-8 space-y-7 rounded-2xl border border-slate-200 bg-white p-6 text-sm leading-relaxed text-slate-600 shadow-sm">
          <section><h2 className="text-base font-semibold text-slate-900">1. Qué son las cookies</h2><p className="mt-2">Son pequeños datos que un sitio web puede almacenar en el navegador para mantener sesiones, recordar preferencias o realizar otras funciones.</p></section>
          <section><h2 className="text-base font-semibold text-slate-900">2. Almacenamiento utilizado por la aplicación</h2><p className="mt-2">El código de la aplicación utiliza almacenamiento local del navegador para algunas preferencias y datos de sesión. El inventario debe identificar cada clave, su finalidad, duración, datos almacenados y mecanismo de borrado. El almacenamiento local no es necesariamente una cookie, pero también debe analizarse desde el punto de vista de privacidad y consentimiento cuando corresponda.</p></section>
          <section><h2 className="text-base font-semibold text-slate-900">3. Servicios de terceros</h2><p className="mt-2">Los proveedores externos, analítica, pasarelas de pago, mapas, vídeos o herramientas de soporte solo deben listarse cuando estén realmente habilitados. Debe documentarse qué datos reciben y qué tecnologías almacenan.</p></section>
          <section><h2 className="text-base font-semibold text-slate-900">4. Preferencias y consentimiento</h2><p className="mt-2">Antes de producción debe verificarse el banner de consentimiento, las categorías de almacenamiento, la posibilidad de rechazar opciones no necesarias y la persistencia de las preferencias.</p></section>
        </div>
      </main>
    </div>
  );
}
