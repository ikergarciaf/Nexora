import { Link } from 'react-router-dom';
import { FrontendNavbar } from './FrontendNavbar';

type Props = {
  title: string;
  introduction: string;
  sections: { title: string; text: string }[];
};

export default function LegalDocument({ title, introduction, sections }: Props) {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <FrontendNavbar />
      <main className="mx-auto max-w-3xl px-6 pb-20 pt-32">
        <p className="mb-3 inline-flex rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 ring-1 ring-amber-200">Borrador pendiente de aprobación</p>
        <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
        <p className="mt-4 text-sm leading-relaxed text-slate-600">{introduction}</p>
        <div className="mt-8 space-y-7 rounded-2xl border border-slate-200 bg-white p-6 text-sm leading-relaxed text-slate-600 shadow-sm">
          {sections.map(section => <section key={section.title}>
            <h2 className="text-base font-semibold text-slate-900">{section.title}</h2>
            <p className="mt-2">{section.text}</p>
          </section>)}
        </div>
        <nav aria-label="Documentos legales" className="mt-6 flex flex-wrap gap-4 text-sm font-medium text-teal-700">
          <Link to="/aviso-legal">Aviso legal</Link>
          <Link to="/privacidad">Privacidad</Link>
          <Link to="/terminos">Condiciones</Link>
          <Link to="/cookies">Cookies</Link>
        </nav>
      </main>
    </div>
  );
}
