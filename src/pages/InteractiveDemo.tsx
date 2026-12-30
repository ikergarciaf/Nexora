import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, Check, RotateCcw, Users, Layers } from 'lucide-react';
import { FrontendNavbar } from '../components/FrontendNavbar';
import { useCommercialAvailability } from '../hooks/useCommercialAvailability';

const patients = ['Ana Torres', 'Daniel Pérez', 'Lucía Vega'];
const services = ['Primera visita', 'Revisión', 'Sesión'];
const initialAppointments = [
  { time: '09:00', patient: patients[0], service: services[0], confirmed: false },
  { time: '10:30', patient: patients[1], service: services[1], confirmed: true },
  { time: '12:00', patient: patients[2], service: services[2], confirmed: false },
];
const demoSteps = [
  { id: 'agenda', title: 'Agenda', hint: 'Confirma una cita o crea una de ejemplo.' },
  { id: 'patients', title: 'Pacientes', hint: 'Consulta los contactos de ejemplo de recepción.' },
  { id: 'services', title: 'Servicios', hint: 'Revisa el catálogo de ejemplo del centro.' },
] as const;

export default function InteractiveDemo() {
  const availability = useCommercialAvailability();
  const [tab, setTab] = useState<'agenda' | 'patients' | 'services'>('agenda');
  const [appointments, setAppointments] = useState(initialAppointments);
  const [adding, setAdding] = useState(false);
  const [time, setTime] = useState('13:00');
  const [patient, setPatient] = useState(patients[0]);
  const [service, setService] = useState(services[0]);
  const [message, setMessage] = useState('');
  const reset = () => {
    setAppointments(initialAppointments);
    setTab('agenda');
    setAdding(false);
    setTime('13:00');
    setPatient(patients[0]);
    setService(services[0]);
    setMessage('Demostración reiniciada.');
  };
  const stepIndex = demoSteps.findIndex(step => step.id === tab);
  return <div className="min-h-screen bg-slate-50 text-slate-900">
    <FrontendNavbar />
    <main className="mx-auto max-w-5xl px-5 pb-16 pt-28">
      <p className="text-sm font-semibold text-teal-700">Recorrido interactivo</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Explora Nexora</h1>
      <p className="mt-3 max-w-2xl text-slate-600">Prueba la recepción con datos ficticios. Los cambios solo duran mientras esta página está abierta.</p>
      <div className="mt-5 rounded-xl border border-teal-200 bg-teal-50 p-4">
        <p className="text-xs font-semibold text-teal-800">Paso {stepIndex + 1} de {demoSteps.length} · {demoSteps[stepIndex].title}</p>
        <p className="mt-1 text-sm text-slate-700">{demoSteps[stepIndex].hint}</p>
      </div>
      <div className="mt-6 flex flex-wrap items-center gap-3">
        {stepIndex < demoSteps.length - 1 && <Link to={availability?.trial ? '/prueba' : '/pricing'} className="rounded-xl bg-teal-700 px-5 py-3 font-semibold text-white">{availability?.trial ? 'Probar 14 días gratis' : 'Consultar planes'}</Link>}
        <button onClick={reset} className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold"><RotateCcw size={16} /> Reiniciar demo</button>
      </div>
      <section className="mt-8 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <nav aria-label="Secciones de la demo" className="flex flex-wrap gap-2 border-b border-slate-200 p-3">
          {([{ id: 'agenda', label: 'Agenda', icon: CalendarDays }, { id: 'patients', label: 'Pacientes', icon: Users }, { id: 'services', label: 'Servicios', icon: Layers }] as const).map(item =>
            <button key={item.id} aria-pressed={tab === item.id} onClick={() => { setTab(item.id); setAdding(false); setMessage(''); }}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold ${tab === item.id ? 'bg-teal-50 text-teal-800' : 'text-slate-600 hover:bg-slate-100'}`}>
              <item.icon size={17} />{item.label}
            </button>)}
        </nav>
        <div className="p-5 sm:p-8">
          {tab === 'agenda' && <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div><h2 className="text-xl font-semibold">Agenda de ejemplo</h2><p className="mt-1 text-sm text-slate-600">Confirma una cita o añade otra para explorar el flujo.</p></div>
              <button onClick={() => setAdding(value => !value)} className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white">{adding ? 'Cancelar' : 'Nueva cita'}</button>
            </div>
            {adding && <form className="mt-4 grid gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-3" onSubmit={event => {
              event.preventDefault();
              if (appointments.some(item => item.time === time)) { setMessage('Ya hay una cita de ejemplo a esa hora.'); return; }
              setAppointments(current => [...current, { time, patient, service, confirmed: false }].sort((a, b) => a.time.localeCompare(b.time)));
              setAdding(false);
              setMessage('Cita de ejemplo creada.');
            }}>
              <label className="text-sm font-medium">Hora<input required type="time" value={time} onChange={event => setTime(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-2" /></label>
              <label className="text-sm font-medium">Paciente<select value={patient} onChange={event => setPatient(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-2">{patients.map(item => <option key={item}>{item}</option>)}</select></label>
              <label className="text-sm font-medium">Servicio<select value={service} onChange={event => setService(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-2">{services.map(item => <option key={item}>{item}</option>)}</select></label>
              <button className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white sm:col-span-3">Guardar cita de ejemplo</button>
            </form>}
            <div className="mt-5 space-y-3">{appointments.map(item => <article key={item.time} className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 p-4">
              <span className="rounded-lg bg-teal-50 px-3 py-2 font-semibold text-teal-800">{item.time}</span>
              <div className="min-w-24 flex-1"><h3 className="font-semibold">{item.patient}</h3><p className="text-sm text-slate-600">{item.service}</p></div>
              {item.confirmed ? <span className="inline-flex items-center gap-1 text-sm font-semibold text-teal-700"><Check size={16} /> Confirmada</span> :
                <button onClick={() => { setAppointments(current => current.map(a => a.time === item.time ? { ...a, confirmed: true } : a)); setMessage('Cita de ejemplo confirmada.'); }} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold">Confirmar</button>}
            </article>)}</div>
          </>}
          {tab === 'patients' && <><h2 className="text-xl font-semibold">Pacientes de ejemplo</h2><ul className="mt-4 divide-y divide-slate-200">{patients.map(item => <li key={item} className="py-3">{item}</li>)}</ul></>}
          {tab === 'services' && <><h2 className="text-xl font-semibold">Servicios de ejemplo</h2><ul className="mt-4 divide-y divide-slate-200">{services.map(item => <li key={item} className="py-3">{item}</li>)}</ul></>}
          <p role="status" className="mt-3 text-sm text-teal-700">{message}</p>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
            {stepIndex > 0 && <button type="button" onClick={() => { setTab(demoSteps[stepIndex - 1].id); setMessage(''); }} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold">Anterior</button>}
            {stepIndex < demoSteps.length - 1
              ? <button type="button" onClick={() => { setTab(demoSteps[stepIndex + 1].id); setAdding(false); setMessage(''); }} className="ml-auto rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white">Siguiente · {demoSteps[stepIndex + 1].title}</button>
              : <Link to={availability?.trial ? '/prueba' : '/pricing'} className="ml-auto rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white">{availability?.trial ? 'Empezar prueba' : 'Consultar planes'}</Link>}
          </div>
        </div>
      </section>
    </main>
  </div>;
}
