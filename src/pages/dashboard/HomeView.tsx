import { useState, useMemo, useEffect } from 'react';
import { Users, Package, Calendar, ChevronDown, Plus, Settings, Grid, Info, Loader2, Clock, AlertTriangle } from 'lucide-react';
import { useDashboardData } from '../../hooks/useDashboardData';
import { DashboardViewProps, type ClinicConfig, type SpecialtyConfig, type SpecialtyKpi } from './types';
import Dropdown, { DropdownItem } from '../../components/Dropdown';
import { api } from '../../services/httpClient';

interface HomeViewProps extends DashboardViewProps {
  clinicConfig: ClinicConfig;
  currentSpecialtyConfig: SpecialtyConfig;
}

export default function HomeView({ isDarkMode, onNavigate, clinicConfig, currentSpecialtyConfig }: HomeViewProps) {
  const quickActions = [
    { id: 'pacientes', label: 'Nuevo paciente', icon: Users, color: 'bg-blue-500', desc: 'Registrar un nuevo paciente en el sistema' },
    { id: 'agenda', label: 'Nueva cita', icon: Calendar, color: 'bg-emerald-500', desc: 'Agendar una cita en la agenda' },
    { id: 'tratamientos', label: 'Nuevo servicio', icon: Package, color: 'bg-amber-500', desc: 'Añadir un tratamiento o servicio' },
  ];
  const { stats, appointments, patients, isLoading, error } = useDashboardData();

  const [trialInfo, setTrialInfo] = useState<{subscriptionStatus: string; trialEndsAt: string | null} | null>(null);
  useEffect(() => {
    api.get<{subscriptionStatus: string; trialEndsAt: string | null}>('/api/tenant').then(setTrialInfo).catch(() => {});
  }, []);

  const [activePeriod, setActivePeriod] = useState('Mensual');

  const reactivationCandidates = useMemo(() => {
    const now = new Date();
    return patients.filter((p: any) => {
      if (!p.lastVisit) return false;
      const lastVisitDate = new Date(p.lastVisit);
      const diffTime = Math.abs(now.getTime() - lastVisitDate.getTime());
      const diffMonths = Math.ceil(diffTime / (1000 * 60 * 60 * 24 * 30));
      return diffMonths >= 6;
    });
  }, [patients]);

  const formatCurrency = (val: number) => new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(val);

  if (isLoading) {
    return (
      <div className="px-4 sm:px-6 lg:px-8 xl:px-12 pb-24 flex items-center justify-center min-h-[60vh]">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-[#5469d4]" />
          <span className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Cargando datos...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="px-4 sm:px-6 lg:px-8 xl:px-12 pb-24">
      {(trialInfo?.subscriptionStatus === 'trialing' || trialInfo?.subscriptionStatus === 'trial') && (() => {
        const daysRemaining = trialInfo.trialEndsAt
          ? Math.ceil((new Date(trialInfo.trialEndsAt).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
          : null;
        if (daysRemaining !== null && daysRemaining <= 0) {
          return (
            <div className={`mb-4 p-3 rounded-lg border text-sm flex items-center gap-2 ${isDarkMode ? 'bg-red-900/20 border-red-800 text-red-300' : 'bg-red-50 border-red-200 text-red-700'}`}>
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>Tu período de prueba ha finalizado.</span>
              <a href="/planes" className="ml-auto underline hover:no-underline font-medium">Ver planes</a>
            </div>
          );
        }
        return (
          <div className={`mb-4 p-3 rounded-lg border text-sm flex items-center gap-2 ${daysRemaining !== null && daysRemaining <= 7 ? (isDarkMode ? 'bg-amber-900/20 border-amber-800 text-amber-300' : 'bg-amber-50 border-amber-200 text-amber-700') : (isDarkMode ? 'bg-blue-900/20 border-blue-800 text-blue-300' : 'bg-blue-50 border-blue-200 text-blue-700')}`}>
            {daysRemaining !== null && daysRemaining <= 7 ? <AlertTriangle className="w-4 h-4 shrink-0" /> : <Clock className="w-4 h-4 shrink-0" />}
            <span>Período de prueba: {daysRemaining !== null ? `${daysRemaining} día${daysRemaining !== 1 ? 's' : ''} restante${daysRemaining !== 1 ? 's' : ''}` : ''}</span>
            <a href="/planes" className="ml-auto underline hover:no-underline font-medium">Ver planes</a>
          </div>
        );
      })()}
      {error && (
        <div className={`mb-4 p-3 rounded-lg border text-sm flex items-center gap-2 ${isDarkMode ? 'bg-red-900/20 border-red-800 text-red-300' : 'bg-red-50 border-red-200 text-red-700'}`}>
          <span className="font-medium">Error:</span> {error}
          <button onClick={() => window.location.reload()} className="ml-auto underline hover:no-underline">Reintentar</button>
        </div>
      )}
      {/* HOY Section */}
      <div className="mt-4 mb-10">
        <h1 className={`text-[28px] font-bold tracking-tight mb-6 transition-colors ${isDarkMode ? 'text-white' : 'text-[#1a1f36]'}`}>Hoy</h1>

        {/* Acciones Rápidas */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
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
              <div className={`w-10 h-10 rounded-lg ${action.color} flex items-center justify-center shrink-0 text-white shadow-sm`}>
                <action.icon className="w-5 h-5" />
              </div>
              <div className="text-left min-w-0">
                <div className={`text-[14px] font-semibold ${isDarkMode ? 'text-white' : 'text-[#1a1f36]'}`}>{action.label}</div>
                <div className={`text-[12px] mt-0.5 leading-tight ${isDarkMode ? 'text-gray-500' : 'text-[#8792a2]'}`}>{action.desc}</div>
              </div>
            </button>
          ))}
        </div>

        {reactivationCandidates.length > 0 && (
          <div className={`mb-8 p-4 border rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 ${isDarkMode ? 'bg-slate-800/70 border-slate-700' : 'bg-white border-slate-200 shadow-sm'}`}>
            <div className="flex items-start gap-3">
              <div className={`w-10 h-10 rounded-xl flex shrink-0 items-center justify-center ${isDarkMode ? 'bg-slate-700 text-teal-300' : 'bg-teal-50 text-teal-700'}`}>
                <Users className="w-5 h-5" />
              </div>
              <div>
                <h4 className={`text-sm font-semibold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>Pacientes sin visita reciente</h4>
                <p className={`text-sm mt-1 ${isDarkMode ? 'text-slate-300' : 'text-slate-600'}`}>
                  Hay {reactivationCandidates.length} pacientes con una última visita registrada hace seis meses o más. Revisa si necesitan seguimiento.
                </p>
              </div>
            </div>
            <button onClick={() => onNavigate('pacientes')}
              className="shrink-0 px-4 py-2 rounded-lg text-sm font-semibold bg-teal-700 text-white hover:bg-teal-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600">
              Ver pacientes
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-800">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Pacientes activos</p>
              <p className="mt-3 text-3xl font-semibold tracking-tight text-slate-950 dark:text-white">{stats?.activePatients || 0}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-800">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Citas esta semana</p>
              <p className="mt-3 text-3xl font-semibold tracking-tight text-slate-950 dark:text-white">{stats?.appointmentsThisWeek || 0}</p>
            </div>
          </div>

          {/* Right Col */}
          <div className="flex flex-col gap-6">
            <div className={`flex items-start justify-between border-b pb-6 transition-colors ${isDarkMode ? 'border-gray-800' : 'border-[#e3e8ee]'}`}>
              <div>
                <div className={`text-[13px] font-medium mb-1 ${isDarkMode ? 'text-gray-400' : 'text-[#425466]'}`}>Citas (Esta semana)</div>
                <div className={`text-[20px] font-medium ${isDarkMode ? 'text-white' : 'text-[#1a1f36]'}`}>{stats?.appointmentsThisWeek || 0}</div>
              </div>
              <button onClick={() => onNavigate('agenda')} className={`text-[13px] font-bold transition-colors mt-1 ${isDarkMode ? 'text-[#a5b4fc] hover:text-white' : 'text-[#5469d4] hover:text-[#1a1f36]'}`}>
                Ver agenda
              </button>
            </div>
            <div className={`flex items-start justify-between border-b pb-6 transition-colors ${isDarkMode ? 'border-[#1f2937]' : 'border-[#e3e8ee]'}`}>
              <div>
                <div className={`text-[13px] font-medium mb-1 ${isDarkMode ? 'text-gray-400' : 'text-[#425466]'}`}>Tasa de inasistencia (No-Show)</div>
                <div className={`text-[20px] font-medium ${isDarkMode ? 'text-white' : 'text-[#1a1f36]'}`}>{stats?.noShowRate || 0}%</div>
              </div>
              <button onClick={() => onNavigate('agenda')} className={`text-[13px] font-bold transition-colors mt-1 ${isDarkMode ? 'text-teal-300 hover:text-white' : 'text-teal-700 hover:text-slate-950'}`}>
                Revisar agenda
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* TU RESUMEN Section */}
      <div className="mt-16">
        <div className="flex items-center justify-between mb-6">
          <h2 className={`text-[20px] font-bold tracking-tight transition-colors ${isDarkMode ? 'text-white' : 'text-[#1a1f36]'}`}>Tu resumen</h2>
          <div className="flex items-center gap-2">
            <Dropdown align="right" label={
              <button className={`flex items-center gap-1.5 px-3 py-1.5 text-[13px] font-bold border rounded-[6px] shadow-sm ${isDarkMode ? 'bg-[#1f2937] border-[#374151] text-white' : 'bg-white border-[#e3e8ee] text-[#1a1f36]'}`}>
                <Plus className="w-3.5 h-3.5 text-[#5469d4]" /> Añadir
              </button>
            }>
              <DropdownItem onClick={() => onNavigate('pacientes')}><Users className="w-4 h-4 inline mr-2" /> Nuevo Paciente</DropdownItem>
              <DropdownItem onClick={() => onNavigate('agenda')}><Grid className="w-4 h-4 inline mr-2" /> Nueva Cita</DropdownItem>
              <div className={`my-1 border-t ${isDarkMode ? 'border-[#374151]' : 'border-gray-100'}`}></div>
              <DropdownItem onClick={() => onNavigate('tratamientos')}><Package className="w-4 h-4 inline mr-2" /> Nuevo Servicio</DropdownItem>
            </Dropdown>
            <button className={`flex items-center gap-1.5 px-3 py-1.5 text-[13px] font-bold transition-colors border rounded-[6px] shadow-sm ${isDarkMode ? 'bg-[#1f2937] border-[#374151] text-white hover:border-[#4b5563]' : 'bg-white border-[#e3e8ee] text-[#1a1f36] hover:border-[#c1c9d2]'}`}>
              <Settings className="w-3.5 h-3.5 text-[#5469d4] opacity-80" /> Editar
            </button>
          </div>
        </div>

        <div className={`grid grid-cols-1 md:grid-cols-3 gap-3 ${isDarkMode ? 'bg-[#1e293b] border-[#334155]' : 'bg-[#f6f9fc] border-[#e3e8ee]'}`}>
          <div className={`p-5 border-r flex flex-col h-[280px] transition-colors ${isDarkMode ? 'bg-[#1e293b] border-[#334155]' : 'bg-white border-[#e3e8ee]'}`}>
            <div className="flex items-center justify-between gap-1 mb-4">
              <div className={`flex items-center gap-1 text-[13px] font-medium ${isDarkMode ? 'text-gray-300' : 'text-[#1a1f36]'}`}>
                Pacientes activos <Info className="w-3.5 h-3.5 text-[#8792a2]" />
              </div>
            </div>
            <div className={`flex-1 flex flex-col items-center justify-center`}>
              <span className={`text-[24px] font-bold ${isDarkMode ? 'text-white' : 'text-[#1a1f36]'}`}>
                {stats?.activePatients || 0}
              </span>
              <span className={`text-[12px] mt-1 font-medium ${isDarkMode ? 'text-gray-500' : 'text-gray-400'}`}>En el centro</span>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-800">
            <div className="text-sm font-medium text-slate-600 dark:text-slate-300">Citas esta semana</div>
            <div className="mt-auto pt-6 text-3xl font-bold text-slate-950 dark:text-white">{stats?.appointmentsThisWeek || 0}</div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-800">
            <div className="text-sm font-medium text-slate-600 dark:text-slate-300">Tasa de inasistencia</div>
            <div className="mt-auto pt-6 text-3xl font-bold text-slate-950 dark:text-white">{stats?.noShowRate || 0}%</div>
          </div>
        </div>
      </div>

      {/* ACTIVIDAD RECIENTE Section */}
      <div className="mt-12">
        <h2 className={`text-[16px] font-bold tracking-tight mb-4 transition-colors ${isDarkMode ? 'text-white' : 'text-[#1a1f36]'}`}>Agenda del Día</h2>
        <div className={`border rounded-[8px] overflow-hidden transition-colors ${isDarkMode ? 'bg-[#1e293b] border-[#334155]' : 'bg-white border-[#e3e8ee]'}`}>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className={`border-b transition-colors ${isDarkMode ? 'border-gray-800 bg-[#0f172a]' : 'border-[#e3e8ee] bg-[#f6f9fc]'}`}>
                  <th scope="col" className="px-4 py-2 text-[12px] font-medium text-[#4f566b] uppercase tracking-wider w-[100px] dark:text-gray-500">Hora</th>
                  <th scope="col" className="px-4 py-2 text-[12px] font-medium text-[#4f566b] uppercase tracking-wider dark:text-gray-500">Paciente</th>
                  <th scope="col" className="px-4 py-2 text-[12px] font-medium text-[#4f566b] uppercase tracking-wider dark:text-gray-500">Tratamiento</th>
                  <th scope="col" className="px-4 py-2 text-[12px] font-medium text-[#4f566b] uppercase tracking-wider text-right dark:text-gray-500">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y transition-colors divide-gray-200 dark:divide-gray-800">
                {appointments.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-8 text-center text-[13px] text-[#4f566b] dark:text-gray-500">No hay citas el día de hoy</td>
                  </tr>
                ) : (
                  appointments.map((apt) => (
                    <tr key={apt.id} className={`transition-colors cursor-pointer ${isDarkMode ? 'hover:bg-[#334155]' : 'hover:bg-[#f6f9fc]'}`} onClick={() => onNavigate('agenda')}>
                      <td className={`px-4 py-3 text-[13px] font-medium ${isDarkMode ? 'text-white' : 'text-[#1a1f36]'}`}>{apt.startTime}</td>
                      <td className={`px-4 py-3 text-[13px] ${isDarkMode ? 'text-gray-300' : 'text-[#4f566b]'}`}>{apt.patientName}</td>
                      <td className={`px-4 py-3 text-[13px] ${isDarkMode ? 'text-gray-300' : 'text-[#4f566b]'}`}>{apt.type}</td>
                      <td className="px-4 py-3 text-right">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-[4px] text-[12px] font-medium ${
                          apt.status === 'CONFIRMED' ? (isDarkMode ? 'bg-blue-900/30 text-blue-400' : 'bg-[#e3f2fd] text-[#0d47a1]') :
                          apt.status === 'IN-PROGRESS' ? (isDarkMode ? 'bg-green-900/30 text-green-400' : 'bg-[#e8f5e9] text-[#1b5e20]') :
                          (isDarkMode ? 'bg-orange-900/30 text-orange-400' : 'bg-[#fff3e0] text-[#e65100]')
                        }`}>
                          {apt.status === 'CONFIRMED' ? 'Confirmada' : apt.status === 'IN-PROGRESS' ? 'En sala' : 'Pendiente'}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
