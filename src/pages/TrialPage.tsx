import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { FrontendNavbar } from '../components/FrontendNavbar';
import DemoForm from '../components/forms/DemoForm';

export default function TrialPage() {
  const [params] = useSearchParams();
  const [state, setState] = useState<'loading' | 'available' | 'unavailable'>('loading');
  const [proposals, setProposals] = useState(false);
  const [connectionError, setConnectionError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    setState('loading');
    setConnectionError(false);
    setProposals(false);
    fetch('/api/public/commercial-availability')
      .then(response => { if (!response.ok) throw new Error(); return response.json(); })
      .then(data => {
        if (!active) return;
        setState(data.trial === true ? 'available' : 'unavailable');
        setProposals(data.proposals === true);
      })
      .catch(() => {
        if (active) { setConnectionError(true); setState('unavailable'); }
      });
    return () => { active = false; };
  }, [attempt]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <FrontendNavbar />
      <main className="mx-auto grid max-w-5xl gap-10 px-5 pb-16 pt-28 md:grid-cols-2 md:items-start">
        <section>
          <p className="text-sm font-semibold text-teal-700">Nexora para clínicas</p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight">Prueba Nexora durante 14 días</h1>
          <p className="mt-4 leading-relaxed text-slate-600">Crea el espacio de tu clínica y explora la agenda y la gestión administrativa. No se solicita tarjeta al registrarte.</p>
          <ul className="mt-6 space-y-3 text-sm text-slate-700">
            {['Agenda y pacientes administrativos', 'Equipo, salas y servicios', 'Elige un plan si decides continuar'].map(item => (
              <li key={item} className="flex items-center gap-2"><CheckCircle2 size={18} className="text-teal-700" />{item}</li>
            ))}
          </ul>
          <p className="mt-6 text-sm text-slate-600">La prueba termina sin cargos automáticos. Utiliza datos ficticios durante la evaluación.</p>
        </section>
        <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
          {state === 'loading' ? <p role="status" className="p-8">Consultando disponibilidad…</p>
            : state === 'available' ? <DemoForm initialData={{ type: 'trial', specialty: params.get('especialidad') || '' }} onSuccess={() => {}} />
            : <div className="p-8">
                <h2 className="text-xl font-semibold">{connectionError ? 'No se pudo consultar la disponibilidad' : 'El registro de prueba aún no está disponible'}</h2>
                <p className="mt-3 text-sm text-slate-600">{connectionError ? 'Comprueba tu conexión e inténtalo de nuevo.' : proposals ? 'Puedes solicitar una demostración guiada para conocer el producto.' : 'El alta autónoma todavía no está habilitada en este entorno.'}</p>
                {proposals && <Link to="/demo?type=quote" className="mt-5 block rounded-xl bg-teal-700 px-4 py-3 text-center font-semibold text-white">Solicitar demostración</Link>}
                <Link to="/explorar" className="mt-5 block rounded-xl border border-teal-700 px-4 py-3 text-center font-semibold text-teal-800">Explorar con datos ficticios</Link>
                {connectionError && <button type="button" onClick={() => setAttempt(value => value + 1)} className="mt-5 rounded-xl bg-teal-700 px-4 py-3 font-semibold text-white">Reintentar</button>}
                <Link to="/" className="mt-5 inline-block font-semibold text-teal-700 underline">Volver a Nexora</Link>
              </div>}
        </section>
      </main>
    </div>
  );
}
