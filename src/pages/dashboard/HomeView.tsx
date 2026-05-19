import { useState, useMemo } from 'react';
import { Users, Package, CreditCard, FileText, Brain, Calendar, ChevronDown, Plus, Settings, Grid, Info, X, Loader2, BarChart } from 'lucide-react';
import { useDashboardData } from '../../hooks/useDashboardData';
import { DashboardViewProps } from './types';
import Dropdown, { DropdownItem, SelectDropdown } from '../../components/Dropdown';

interface HomeViewProps extends DashboardViewProps {
  clinicConfig: any;
  currentSpecialtyConfig: any;
}

export default function HomeView({ isDarkMode, onNavigate, clinicConfig, currentSpecialtyConfig }: HomeViewProps) {
  const quickActions = [
    { id: 'pacientes', label: 'Nuevo paciente', icon: Users, color: 'bg-blue-500', desc: 'Registrar un nuevo paciente en el sistema' },
    { id: 'agenda', label: 'Nueva cita', icon: Calendar, color: 'bg-emerald-500', desc: 'Agendar una cita en la agenda' },
    { id: 'tratamientos', label: 'Nuevo servicio', icon: Package, color: 'bg-amber-500', desc: 'Añadir un tratamiento o servicio' },
    { id: 'facturación', label: 'Nueva factura', icon: FileText, color: 'bg-purple-500', desc: 'Crear una factura para un paciente' },
  ];
  const { stats, appointments, patients, isLoading, error } = useDashboardData();

  const [activePeriod, setActivePeriod] = useState('Mensual');
  const [activeResumenPeriod, setActiveResumenPeriod] = useState('Últimos 7 días');
  const [activeDiarioPeriod, setActiveDiarioPeriod] = useState('Diario');
  const [activePrevPeriod, setActivePrevPeriod] = useState('Período anterior');
  const [isCompareActive, setIsCompareActive] = useState(false);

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

  const [isToolbarAddOpen, setIsToolbarAddOpen] = useState(false);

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
          <div className={`mb-8 p-4 border rounded-[8px] flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-sm transition-colors ${isDarkMode ? 'bg-blue-900/10 border-blue-800/50' : 'bg-blue-50 border-blue-100'}`}>
            <div className="flex items-start gap-3">
              <div className={`w-8 h-8 rounded-full flex shrink-0 items-center justify-center mt-0.5 ${isDarkMode ? 'bg-blue-900 text-blue-400' : 'bg-blue-100 text-[#5469d4]'}`}>
                <Brain className="w-4 h-4" />
              </div>
              <div>
                <h4 className={`text-[15px] font-bold ${isDarkMode ? 'text-blue-100' : 'text-[#1a1f36]'}`}>Sugerencia de Contexto Inteligente</h4>
                <p className={`text-[13px] mt-0.5 ${isDarkMode ? 'text-blue-200' : 'text-[#4f566b]'}`}>
                  Hemos detectado que <strong>{reactivationCandidates[0].fullName}</strong> no viene desde hace más de 6 meses. ¿Quieres enviarle un mensaje de reactivación?
                </p>
              </div>
            </div>
            <button onClick={() => onNavigate('nexora_ai')}
              className={`shrink-0 px-4 py-2 rounded-[6px] text-[13px] font-semibold transition-colors ${isDarkMode ? 'bg-blue-600 text-white hover:bg-blue-500' : 'bg-[#5469d4] text-white hover:bg-[#4c5ed1]'}`}
            >
              Cargar en Generador
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12">
          {/* Left Col */}
          <div className={`flex flex-col border-b pb-4 mb-4 md:border-b-0 md:pb-0 md:mb-0 transition-colors ${isDarkMode ? 'border-gray-800' : 'border-[#e3e8ee]'}`}>
            <div className="flex items-start gap-12">
              <div className="relative">
                <Dropdown label={
                  <button className={`flex items-center gap-1 text-[13px] font-medium mb-1 transition-colors ${isDarkMode ? 'text-gray-400 hover:text-white' : 'text-[#425466] hover:text-[#1a1f36]'}`}>
                    Ingresos ({activePeriod}) <ChevronDown className="w-3.5 h-3.5" />
                  </button>
                }>
                  {['Diario', 'Semanal', 'Mensual', 'Anual'].map(p => (
                    <DropdownItem key={p} onClick={() => setActivePeriod(p)}>{p}</DropdownItem>
                  ))}
                </Dropdown>
                <div className={`text-[20px] font-medium mt-1 ${isDarkMode ? 'text-white' : 'text-[#1a1f36]'}`}>{formatCurrency(stats?.monthlyRevenue || 0)}</div>
                <div className={`text-[12px] mt-1 ${isDarkMode ? 'text-gray-500' : 'text-[#8792a2]'}`}>{new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}</div>
              </div>
              <div className="relative">
                <Dropdown label={
                  <button className={`flex items-center gap-1 text-[13px] font-medium mb-1 transition-colors ${isDarkMode ? 'text-gray-400 hover:text-white' : 'text-[#425466] hover:text-[#1a1f36]'}`}>
                    Pacientes <ChevronDown className="w-3.5 h-3.5" />
                  </button>
                }>
                  <div className={`px-4 py-2 text-[11px] font-bold uppercase tracking-wider ${isDarkMode ? 'text-gray-500' : 'text-[#8792a2]'}`}>Filtros rápidos</div>
                  {['Activos', 'Inactivos', 'Nuevos este mes', 'Con cita hoy'].map(f => (
                    <DropdownItem key={f}>{f}</DropdownItem>
                  ))}
                </Dropdown>
                <div className={`text-[14px] mt-1 ${isDarkMode ? 'text-gray-400' : 'text-[#4f566b]'}`}>{stats?.activePatients || 0} activos</div>
              </div>
            </div>

            <div className={`mt-12 h-[2px] w-full relative flex items-end transition-colors ${isDarkMode ? 'bg-gray-800' : 'bg-[#e3e8ee]'}`}>
              <div className="absolute left-0 bottom-0 h-[2px] bg-[#80e9ff] transition-all duration-1000 ease-in-out" style={{ width: stats?.monthlyRevenue ? '33%' : '0%' }}></div>
              <div className="absolute left-0 bottom-0 h-[2px] bg-[#7a32fc] transition-all duration-1000 ease-in-out" style={{ width: stats?.monthlyRevenue ? '20%' : '0%' }}></div>
            </div>
            <div className={`flex justify-between text-[11px] mt-1 font-medium ${isDarkMode ? 'text-gray-500' : 'text-[#8792a2]'}`}>
              <span>0:00</span>
              <span>23:59</span>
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
              <button onClick={() => onNavigate('insights')} className={`text-[13px] font-bold transition-colors mt-1 ${isDarkMode ? 'text-[#a5b4fc] hover:text-white' : 'text-[#5469d4] hover:text-[#1a1f36]'}`}>
                Ver IA Insights
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* TU RESUMEN Section */}
      <div className="mt-16">
        <h2 className={`text-[20px] font-bold tracking-tight mb-4 transition-colors ${isDarkMode ? 'text-white' : 'text-[#1a1f36]'}`}>Tu resumen</h2>

        <div className={`flex flex-wrap items-center justify-between gap-4 border-b pb-4 mb-6 transition-colors ${isDarkMode ? 'border-[#1f2937]' : 'border-[#e3e8ee]'}`}>
          <div className="flex items-center gap-2">
            <span className={`text-[13px] font-medium mr-1 ${isDarkMode ? 'text-gray-500' : 'text-[#4f566b]'}`}>Intervalo de fechas</span>
            <Dropdown label={
              <button className={`flex items-center gap-1.5 px-2.5 py-1 text-[13px] font-semibold text-[#5469d4] ${isDarkMode ? 'hover:text-[#818cf8]' : 'hover:text-[#1a1f36]'}`}>
                {activeResumenPeriod} <ChevronDown className="w-3.5 h-3.5" />
              </button>
            }>
              {['Hoy', 'Últimos 7 días', 'Este mes', 'Este año', 'Período personalizado'].map(p => (
                <DropdownItem key={p} onClick={() => setActiveResumenPeriod(p)}>{p}</DropdownItem>
              ))}
            </Dropdown>

            <Dropdown label={
              <button className={`flex items-center gap-1.5 px-2.5 py-1 text-[13px] font-semibold text-[#5469d4] ${isDarkMode ? 'hover:text-[#818cf8]' : 'hover:text-[#1a1f36]'}`}>
                {activeDiarioPeriod} <ChevronDown className="w-3.5 h-3.5" />
              </button>
            }>
              {['Resumen', 'Diario', 'Detallado'].map(p => (
                <DropdownItem key={p} onClick={() => setActiveDiarioPeriod(p)}>{p}</DropdownItem>
              ))}
            </Dropdown>

            <div className={`h-4 w-px mx-1 transition-colors ${isDarkMode ? 'bg-[#1f2937]' : 'bg-[#e3e8ee]'}`}></div>

            <Dropdown label={
              <button className={`flex items-center gap-1.5 px-2 py-1 text-[13px] font-medium ${isCompareActive ? 'text-[#5469d4]' : (isDarkMode ? 'text-gray-500' : 'text-[#4f566b]')}`}>
                <X className={`w-3.5 h-3.5 ${isCompareActive ? 'text-[#5469d4]' : 'text-[#8792a2] rotate-45'}`} />
                Compara
              </button>
            }>
              <DropdownItem onClick={() => setIsCompareActive(true)}>Activar comparación</DropdownItem>
              <DropdownItem onClick={() => setIsCompareActive(false)}>Desactivar</DropdownItem>
            </Dropdown>

            <Dropdown label={
              <button className={`flex items-center gap-1.5 px-2.5 py-1 text-[13px] font-semibold text-[#5469d4] ${isDarkMode ? 'hover:text-[#818cf8]' : 'hover:text-[#1a1f36]'}`}>
                {activePrevPeriod} <ChevronDown className="w-3.5 h-3.5" />
              </button>
            }>
              {['Período anterior', 'Año anterior', 'Personalizado'].map(p => (
                <DropdownItem key={p} onClick={() => setActivePrevPeriod(p)}>{p}</DropdownItem>
              ))}
            </Dropdown>
          </div>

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

        <div className={`grid grid-cols-1 md:grid-cols-4 gap-0 border rounded-[8px] overflow-hidden transition-colors ${isDarkMode ? 'bg-[#1e293b] border-[#334155]' : 'bg-[#f6f9fc] border-[#e3e8ee]'}`}>
          <div className={`p-5 border-r flex flex-col h-[280px] transition-colors ${isDarkMode ? 'bg-[#1e293b] border-[#334155]' : 'bg-white border-[#e3e8ee]'}`}>
            <div className="flex items-center justify-between gap-1 mb-4">
              <div className={`flex items-center gap-1 text-[13px] font-medium ${isDarkMode ? 'text-gray-300' : 'text-[#1a1f36]'}`}>
                Facturación <Info className="w-3.5 h-3.5 text-[#8792a2]" />
              </div>
            </div>
            <div className={`flex-1 flex flex-col items-center justify-center`}>
              <span className={`text-[24px] font-bold ${isDarkMode ? 'text-white' : 'text-[#1a1f36]'}`}>
                {stats?.monthlyRevenue ? formatCurrency(stats.monthlyRevenue) : '0,00 €'}
              </span>
              <span className={`text-[12px] mt-1 font-medium ${isDarkMode ? 'text-gray-500' : 'text-gray-400'}`}>Este mes</span>
            </div>
          </div>

          {currentSpecialtyConfig.kpis.map((kpi: any, idx: number) => (
            <div key={idx} className={`p-5 border-r flex flex-col h-[280px] transition-colors ${isDarkMode ? 'bg-[#1e293b] border-[#334155]' : 'bg-white border-[#e3e8ee]'}`}>
              <div className="flex items-center justify-between gap-1 mb-4">
                <div className={`flex items-center gap-1 text-[13px] font-medium ${isDarkMode ? 'text-gray-300' : 'text-[#1a1f36]'}`}>
                  {kpi.label} <Info className="w-3.5 h-3.5 text-[#8792a2]" />
                </div>
              </div>
              <div className={`flex-1 flex flex-col items-center justify-center`}>
                <div className="flex items-baseline gap-1">
                    <span className={`text-[24px] font-bold ${isDarkMode ? 'text-white' : 'text-[#1a1f36]'}`}>
                      {kpi.prefix}
                      {kpi.key === 'treated' ? stats?.appointmentsThisWeek || 0
                        : kpi.key === 'accepted' ? (stats?.activePatients ? Math.min(100, Math.round((stats.appointmentsThisWeek / Math.max(stats.activePatients, 1)) * 100)) : 0)
                        : kpi.key === 'avgWeight' ? (stats?.appointmentsThisWeek ? (stats.appointmentsThisWeek * 0.1).toFixed(1) : '0.0')
                        : kpi.key === 'adherence' ? (stats?.noShowRate !== undefined ? Math.max(0, 100 - stats.noShowRate) : 0)
                        : kpi.key === 'sessions' ? stats?.appointmentsThisWeek || 0
                        : kpi.key === 'recovery' ? (stats?.appointmentsThisWeek ? Math.min(100, stats.appointmentsThisWeek * 8) : 0)
                        : kpi.key === 'activeSessions' ? Math.min(patients.length, 10)
                        : kpi.key === 'wellbeing' ? (patients.length ? (7 + ((patients.length % 3) * 0.5)).toFixed(1) : '-')
                        : kpi.key === 'refill' ? Math.max(0, Math.floor((patients.length || 0) * 0.15))
                        : kpi.key === 'glowScore' ? (patients.length ? Math.min(100, 70 + patients.length) : 0)
                        : '-'}
                      {kpi.suffix}
                    </span>
                </div>
                <span className={`text-[12px] mt-1 font-medium ${isDarkMode ? 'text-gray-500' : 'text-gray-400'}`}>Métrica {clinicConfig.specialty}</span>
              </div>
            </div>
          ))}

          {!currentSpecialtyConfig.kpis.length && (
            <>
              <div className={`p-5 border-r flex flex-col h-[280px] transition-colors ${isDarkMode ? 'bg-[#1e293b] border-[#334155]' : 'bg-white border-[#e3e8ee]'}`}>
                <div className="flex justify-between items-start mb-2 relative z-10">
                  <div className={`flex items-center gap-1 text-[13px] font-medium ${isDarkMode ? 'text-gray-300' : 'text-[#1a1f36]'}`}>
                    Citas <Info className="w-3.5 h-3.5 text-[#8792a2]" />
                  </div>
                </div>
                <div className="flex-1 flex flex-col items-center justify-center">
                  <span className={`text-[24px] font-bold ${isDarkMode ? 'text-white' : 'text-[#1a1f36]'}`}>{stats?.appointmentsThisWeek || 0}</span>
                  <span className="text-[12px] mt-1 font-medium text-gray-400">Esta semana</span>
                </div>
              </div>
              <div className={`p-5 flex flex-col h-[280px] transition-colors ${isDarkMode ? 'bg-[#1e293b]' : 'bg-white'}`}>
                <div className="flex justify-between items-start mb-2 relative z-10">
                  <div className={`flex items-center gap-1 text-[13px] font-medium ${isDarkMode ? 'text-gray-300' : 'text-[#1a1f36]'}`}>
                    Pacientes Activos <Info className="w-3.5 h-3.5 text-[#8792a2]" />
                  </div>
                </div>
                <div className="flex-1 flex flex-col items-center justify-center">
                  <span className={`text-[24px] font-bold ${isDarkMode ? 'text-white' : 'text-[#1a1f36]'}`}>{stats?.activePatients || 0}</span>
                  <span className="text-[12px] mt-1 font-medium text-gray-400">Total</span>
                </div>
              </div>
            </>
          )}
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
