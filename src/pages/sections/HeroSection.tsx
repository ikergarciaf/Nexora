import { motion } from 'motion/react';
import { ArrowRight, Check } from 'lucide-react';
import { NexoraLogo } from '../../components/NexoraLogo';

function HeroMockup() {
  return (
    <div className="relative">
      <div className="absolute -inset-x-6 -inset-y-6 lg:-inset-x-10 lg:-inset-y-10 -z-10 rounded-[32px] bg-gradient-to-b from-[#008477]/8 to-transparent blur-2xl" />
      <div className="rounded-2xl bg-white ring-1 ring-slate-200/80 shadow-[0_24px_60px_-30px_rgba(15,23,42,0.25)] overflow-hidden">
        {/* Browser bar */}
        <div className="flex items-center gap-2 px-4 h-9 bg-slate-50 border-b border-slate-200/70">
          <div className="flex gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-slate-300" />
            <span className="w-2.5 h-2.5 rounded-full bg-slate-300" />
            <span className="w-2.5 h-2.5 rounded-full bg-slate-300" />
          </div>
          <div className="mx-auto h-5 px-3 flex items-center text-[11px] text-slate-500 bg-white rounded ring-1 ring-slate-200/80">
            Panel de clínica
          </div>
        </div>

        <div className="grid lg:grid-cols-[260px_1fr]">
          {/* Sidebar */}
          <div className="hidden lg:flex flex-col gap-1 p-4 border-r border-slate-200/70 bg-slate-50/40 text-[13px]">
            <div className="flex items-center gap-2 px-2 py-1.5 mb-3">
              <NexoraLogo size={20} />
              <span className="font-semibold text-slate-900">Nexora</span>
            </div>
            {['Inicio', 'Agenda', 'Pacientes', 'Servicios', 'Equipo'].map((it, i) => (
              <div
                key={it}
                className={`flex items-center gap-2 px-2.5 py-2 rounded-md ${
                  i === 1 ? 'bg-[#008477]/10 text-[#008477] font-medium' : 'text-slate-600'
                }`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-current opacity-60" />
                {it}
              </div>
            ))}
          </div>

          {/* Content */}
          <div className="p-5 lg:p-6">
            <div className="flex items-center justify-between mb-5">
              <div>
                <div className="text-[11px] uppercase tracking-widest text-slate-400 font-semibold">
                  Hoy
                </div>
                <div className="text-base font-semibold text-slate-900">Agenda · datos de demostración</div>
              </div>
              <span className="inline-flex h-8 items-center rounded-md bg-slate-900 px-3 text-[12px] font-medium text-white">+ Nueva cita</span>
            </div>

            <div className="grid gap-2">
              {[
                { time: '09:00', name: 'Paciente de ejemplo 01', tag: 'Revisión', color: 'bg-emerald-100 text-emerald-700' },
                { time: '10:30', name: 'Paciente de ejemplo 02', tag: 'Limpieza', color: 'bg-sky-100 text-sky-700' },
                { time: '12:00', name: 'Paciente de ejemplo 03', tag: 'Primera visita', color: 'bg-amber-100 text-amber-700' },
                { time: '16:30', name: 'Paciente de ejemplo 04', tag: 'Endodoncia', color: 'bg-rose-100 text-rose-700' },
              ].map((row) => (
                <div
                  key={row.time}
                  className="flex items-center gap-4 p-3 rounded-lg ring-1 ring-slate-200/70 bg-white"
                >
                  <div className="text-[12px] font-mono text-slate-500 w-12">{row.time}</div>
                  <div className="w-7 h-7 rounded-full bg-slate-100 text-[11px] font-medium text-slate-600 flex items-center justify-center">
                    {row.name
                      .split(' ')
                      .map((p) => p[0])
                      .join('')}
                  </div>
                  <div className="flex-1 text-[13.5px] text-slate-800">{row.name}</div>
                  <span className={`text-[11px] px-2 py-0.5 rounded ${row.color}`}>{row.tag}</span>
                </div>
              ))}
            </div>

            <div className="mt-5 grid grid-cols-3 gap-2">
              {[
                { label: 'Citas de ejemplo', value: '12' },
                { label: 'Solicitudes', value: '4' },
                { label: 'Pendientes', value: '3' },
              ].map((kpi) => (
                <div
                  key={kpi.label}
                  className="p-3 rounded-lg bg-slate-50 ring-1 ring-slate-200/70"
                >
                  <div className="text-[11px] text-slate-500">{kpi.label}</div>
                  <div className="text-base font-semibold text-slate-900">{kpi.value}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

type HeroSectionProps = {
  openModal: (type: 'demo' | 'contract' | 'forgot-password' | null, data?: Record<string, string>) => void;
};

export default function HeroSection({ openModal }: HeroSectionProps) {
  return (
    <section className="pt-32 pb-20 lg:pt-40 lg:pb-28 bg-gradient-to-b from-[#008477]/5 via-white to-white">
      <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12">
        <div className="max-w-3xl">
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#008477]/8 text-[#008477] text-[12px] font-medium mb-6"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-[#008477]" />
            Gestión sencilla para clínicas
          </motion.div>
          <motion.h1
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.05 }}
            className="text-[40px] sm:text-[52px] lg:text-[64px] leading-[1.05] font-semibold tracking-tight text-slate-900"
          >
            Organiza la recepción
            <br />
            <span className="text-[#008477]">de tu clínica.</span>
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="mt-6 text-lg text-slate-600 leading-relaxed max-w-2xl"
          >
            Centraliza la agenda, los datos administrativos de pacientes y los servicios de tu centro.
            Un espacio claro para organizar el trabajo diario y consultar la actividad de la clínica.
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.15 }}
            className="mt-8 flex flex-col sm:flex-row gap-3"
          >
            <button
              onClick={() => openModal('demo', { type: 'quote' })}
              className="inline-flex items-center justify-center gap-2 h-12 px-6 rounded-lg bg-slate-900 text-white text-[15px] font-medium hover:bg-[#008477] transition-colors"
            >
              Solicitar una demo
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={() =>
                document
                  .getElementById('especialidades')
                  ?.scrollIntoView({ behavior: 'smooth' })
              }
              className="inline-flex items-center justify-center gap-2 h-12 px-6 rounded-lg bg-white text-slate-700 text-[15px] font-medium ring-1 ring-slate-200 hover:ring-slate-300 transition-colors"
            >
              Ver especialidades
            </button>
          </motion.div>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.25 }}
            className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-[13px] text-slate-500"
          >
            <span className="inline-flex items-center gap-1.5">
              <Check className="w-4 h-4 text-[#008477]" /> Prueba guiada
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Check className="w-4 h-4 text-[#008477]" /> Datos de ejemplo
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Check className="w-4 h-4 text-[#008477]" /> Puesta en marcha guiada
            </span>
          </motion.div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="mt-16 lg:mt-20"
        >
          <HeroMockup />
        </motion.div>
      </div>
    </section>
  );
}
