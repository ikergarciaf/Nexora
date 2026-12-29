import { useEffect, useMemo, useState } from 'react';
import { Users, Package, Calendar, ArrowRight, CalendarDays } from 'lucide-react';
import type { Appointment, DashboardStats } from '../../hooks/useDashboardData';
import { DashboardViewProps, type ClinicConfig, type SpecialtyConfig } from './types';
import { api } from '../../services/httpClient';
import { clinicDayBounds } from '../../utils/clinicDay';
import ClinicSetupChecklist from '../../components/ClinicSetupChecklist';
import TrialProgress from '../../components/TrialProgress';

interface HomeViewProps extends DashboardViewProps {
  clinicConfig: ClinicConfig;
  currentSpecialtyConfig: SpecialtyConfig;
  stats: DashboardStats | null;
  tenantConfig: Record<string, unknown> | null;
}

export default function HomeView({ isDarkMode, onNavigate, clinicConfig, stats, tenantConfig }: HomeViewProps) {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [agendaState, setAgendaState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [reload, setReload] = useState(0);
  const quickActions = [
    { id: 'pacientes', label: 'Pacientes', icon: Users, desc: 'Consultar los registros administrativos' },
    { id: 'agenda', label: 'Agenda', icon: Calendar, desc: 'Organizar las citas del centro' },
    { id: 'tratamientos', label: 'Servicios', icon: Package, desc: 'Consultar el catálogo del centro' },
  ];
  const configuredTimezone = typeof clinicConfig.timezone === 'string' ? clinicConfig.timezone : 'Europe/Madrid';
  const timezone = (() => {
    try {
      new Intl.DateTimeFormat('es-ES', { timeZone: configuredTimezone });
      return configuredTimezone;
    } catch {
      return 'Europe/Madrid';
    }
  })();
  const trialStatus = typeof tenantConfig?.subscriptionStatus === 'string' ? tenantConfig.subscriptionStatus : null;
  const trialEndsAt = typeof tenantConfig?.trialEndsAt === 'string' ? tenantConfig.trialEndsAt : null;

  useEffect(() => {
    let active = true;
    let midnightTimer: ReturnType<typeof setTimeout> | undefined;
    setAgendaState('loading');
    const load = async () => {
      try {
        const bounds = clinicDayBounds(new Date(), timezone);
        midnightTimer = setTimeout(() => setReload(value => value + 1), Math.max(1000, Date.parse(bounds.to) - Date.now() + 100));
        const all: Appointment[] = [];
        let page = 1;
        let total = 0;
        do {
          const params = new URLSearchParams({ ...bounds, page: String(page), limit: '100' });
          const result = await api.get<{ data: Appointment[]; total: number }>(`/api/appointments?${params}`);
          if (!active) return;
          if (!result) throw new Error('Respuesta vacía');
          all.push(...result.data.map(item => ({
            ...item,
            patientName: item.patient?.fullName || item.patientName,
            type: item.treatment?.name || item.type,
          })));
          total = result.total;
          page++;
        } while (all.length < total && page <= Math.ceil(total / 100));
        if (active) {
          setAppointments(all);
          setAgendaState('ready');
        }
      } catch {
        if (active) setAgendaState('error');
      }
    };
    void load();
    return () => { active = false; clearTimeout(midnightTimer); };
  }, [timezone, reload]);

  const todayAppointments = useMemo(() => {
    const dateKey = (date: Date) => {
      const parts = new Intl.DateTimeFormat('en-GB', {
        timeZone: timezone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).formatToParts(date);
      const part = (type: string) => parts.find(item => item.type === type)?.value || '';
      return `${part('year')}-${part('month')}-${part('day')}`;
    };
    const today = dateKey(new Date());
    return appointments
      .filter(appointment => {
        const date = new Date(appointment.startTime);
        return !Number.isNaN(date.getTime()) && dateKey(date) === today;
      })
      .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
  }, [appointments, timezone]);

  const formatAppointmentTime = (value: string) => {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '—';
    return new Intl.DateTimeFormat('es-ES', { hour: '2-digit', minute: '2-digit', timeZone: timezone }).format(date);
  };


  return (
    <div className="px-4 sm:px-6 lg:px-8 xl:px-12 pb-24">
      {(trialStatus === 'trialing' || trialStatus === 'trial') && <TrialProgress endsAt={trialEndsAt} />}
      {/* HOY Section */}
      <div className="mt-4 mb-10">
        <div className="nx-workspace-heading mb-6">
          <div>
            <p className="mb-1 text-xs font-semibold uppercase tracking-widest text-teal-700 dark:text-teal-300">Panel de clínica</p>
            <h1 className={`text-3xl font-semibold tracking-tight transition-colors ${isDarkMode ? 'text-white' : 'text-slate-950'}`}>Hoy</h1>
            <p className={`mt-1 text-sm ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>Resumen de la actividad administrativa del centro.</p>
          </div>
          <div className="nx-date-label">
            <CalendarDays size={16} aria-hidden="true" />
            <span>{new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long', timeZone: timezone }).format(new Date())}</span>
          </div>
        </div>

        <ClinicSetupChecklist clinicConfig={clinicConfig} onNavigate={onNavigate} />

        {/* Acciones Rápidas */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mb-8">
          {quickActions.map((action) => (
            <button
              key={action.id}
              onClick={() => onNavigate(action.id)}
              className={`group flex items-start gap-3 p-4 rounded-lg border transition-all hover:shadow-md ${
                isDarkMode
                  ? 'bg-[#1e293b] border-[#334155] hover:border-blue-500/50'
                  : 'bg-white border-[#e3e8ee] hover:border-blue-300'
              }`}
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-800 dark:bg-teal-900/35 dark:text-teal-300">
                <action.icon className="w-5 h-5" />
              </div>
              <div className="text-left min-w-0">
                <div className={`text-[14px] font-semibold ${isDarkMode ? 'text-white' : 'text-[#1a1f36]'}`}>{action.label}</div>
                <div className={`text-[12px] mt-0.5 leading-tight ${isDarkMode ? 'text-gray-500' : 'text-[#8792a2]'}`}>{action.desc}</div>
              </div>
              <ArrowRight size={16} className="ml-auto shrink-0 self-center text-slate-400" aria-hidden="true" />
            </button>
          ))}
        </div>

        {(stats?.patientsNeedingFollowUp ?? 0) > 0 && (
          <div className={`mb-8 p-4 border rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 ${isDarkMode ? 'bg-slate-800/70 border-slate-700' : 'bg-white border-slate-200 shadow-sm'}`}>
            <div className="flex items-start gap-3">
              <div className={`w-10 h-10 rounded-xl flex shrink-0 items-center justify-center ${isDarkMode ? 'bg-slate-700 text-teal-300' : 'bg-teal-50 text-teal-700'}`}>
                <Users className="w-5 h-5" />
              </div>
              <div>
                <h4 className={`text-sm font-semibold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>Pacientes sin visita reciente</h4>
                <p className={`text-sm mt-1 ${isDarkMode ? 'text-slate-300' : 'text-slate-600'}`}>
                  Hay {stats?.patientsNeedingFollowUp ?? 0} pacientes sin una cita completada en los últimos seis meses. Revisa si corresponde contactarles según el procedimiento administrativo de tu centro.
                </p>
              </div>
            </div>
            <button onClick={() => onNavigate('pacientes')}
              className="shrink-0 px-4 py-2 rounded-lg text-sm font-semibold bg-teal-700 text-white hover:bg-teal-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600">
              Ver pacientes
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-800">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Pacientes activos</p>
            <p className="mt-3 text-3xl font-semibold tracking-tight text-slate-950 dark:text-white">{stats?.activePatients ?? '—'}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-800">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Citas esta semana</p>
            <p className="mt-3 text-3xl font-semibold tracking-tight text-slate-950 dark:text-white">{stats?.appointmentsThisWeek ?? '—'}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-800">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Tasa de inasistencia</p>
            <p className="mt-3 text-3xl font-semibold tracking-tight text-slate-950 dark:text-white">{stats ? `${stats.noShowRate}%` : '—'}</p>
          </div>
        </div>
      </div>

      {/* TODAY'S APPOINTMENTS */}
      <div className="mt-12">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className={`text-lg font-semibold tracking-tight transition-colors ${isDarkMode ? 'text-white' : 'text-[#1a1f36]'}`}>Agenda de hoy</h2>
          <button type="button" onClick={() => onNavigate('agenda')} className="inline-flex min-h-10 items-center gap-2 rounded-lg px-3 text-sm font-semibold text-teal-700 hover:bg-teal-50 dark:text-teal-300 dark:hover:bg-slate-700">
            Ver agenda completa <ArrowRight size={16} aria-hidden="true" />
          </button>
        </div>
        <div className={`border rounded-[8px] overflow-hidden transition-colors ${isDarkMode ? 'bg-[#1e293b] border-[#334155]' : 'bg-white border-[#e3e8ee]'}`}>
          <div className="overflow-x-auto">
            <table className="nx-agenda-summary w-full text-left border-collapse">
              <thead>
                <tr className={`border-b transition-colors ${isDarkMode ? 'border-gray-800 bg-[#0f172a]' : 'border-[#e3e8ee] bg-[#f6f9fc]'}`}>
                  <th scope="col" className="px-4 py-2 text-[12px] font-medium text-[#4f566b] uppercase tracking-wider w-[100px] dark:text-gray-500">Hora</th>
                  <th scope="col" className="px-4 py-2 text-[12px] font-medium text-[#4f566b] uppercase tracking-wider dark:text-gray-500">Paciente</th>
                  <th scope="col" className="px-4 py-2 text-[12px] font-medium text-[#4f566b] uppercase tracking-wider dark:text-gray-500">Servicio</th>
                  <th scope="col" className="px-4 py-2 text-[12px] font-medium text-[#4f566b] uppercase tracking-wider text-right dark:text-gray-500">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y transition-colors divide-gray-200 dark:divide-gray-800">
                {agendaState !== 'ready' ? (
                  <tr><td colSpan={4} className="px-4 py-8 text-center text-sm text-slate-500">
                    {agendaState === 'loading' ? 'Cargando agenda…' : <><span>No se pudo cargar la agenda de hoy. </span><button className="font-semibold text-teal-700 underline" onClick={() => setReload(value => value + 1)}>Reintentar</button></>}
                  </td></tr>
                ) : todayAppointments.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-8 text-center text-[13px] text-[#4f566b] dark:text-gray-500">No hay citas programadas para hoy</td>
                  </tr>
                ) : (
                  todayAppointments.map((apt) => {
                    const statusLabels: Record<string, string> = {
                      SCHEDULED: 'Programada',
                      CONFIRMED: 'Confirmada',
                      IN_PROGRESS: 'En curso',
                      COMPLETED: 'Completada',
                      CANCELLED: 'Cancelada',
                      NO_SHOW: 'No asistió',
                    };
                    const statusStyles: Record<string, string> = {
                      SCHEDULED: isDarkMode ? 'bg-amber-900/30 text-amber-300' : 'bg-amber-50 text-amber-800',
                      CONFIRMED: isDarkMode ? 'bg-blue-900/30 text-blue-300' : 'bg-blue-50 text-blue-800',
                      IN_PROGRESS: isDarkMode ? 'bg-green-900/30 text-green-300' : 'bg-green-50 text-green-800',
                      COMPLETED: isDarkMode ? 'bg-slate-700 text-slate-200' : 'bg-slate-100 text-slate-700',
                      CANCELLED: isDarkMode ? 'bg-red-900/30 text-red-300' : 'bg-red-50 text-red-700',
                      NO_SHOW: isDarkMode ? 'bg-orange-900/30 text-orange-300' : 'bg-orange-50 text-orange-800',
                    };
                    return (
                      <tr key={apt.id} className={`transition-colors ${isDarkMode ? 'hover:bg-[#334155]' : 'hover:bg-[#f6f9fc]'}`}>
                        <td data-label="Hora" className={`px-4 py-3 text-[13px] font-medium ${isDarkMode ? 'text-white' : 'text-[#1a1f36]'}`}>{formatAppointmentTime(apt.startTime)}</td>
                        <td data-label="Paciente" className={`px-4 py-3 text-[13px] ${isDarkMode ? 'text-gray-300' : 'text-[#4f566b]'}`}>{apt.patientName}</td>
                        <td data-label="Servicio" className={`px-4 py-3 text-[13px] ${isDarkMode ? 'text-gray-300' : 'text-[#4f566b]'}`}>{apt.type || '—'}</td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center justify-end gap-2">
                            <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold ${statusStyles[apt.status] || statusStyles.SCHEDULED}`}>
                              {statusLabels[apt.status] || 'Programada'}
                            </span>
                            <button type="button" onClick={() => onNavigate('agenda')} aria-label={`Abrir agenda desde la cita de ${apt.patientName}`} className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-teal-700 transition hover:bg-teal-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 dark:text-teal-300 dark:hover:bg-slate-700">
                              Agenda
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
