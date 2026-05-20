import { useMemo } from 'react';
import { BarChart, Calendar, Euro, Users, UserCheck, XCircle } from 'lucide-react';
import { useDashboardData } from '../../hooks/useDashboardData';

interface InsightsViewProps {
  isDarkMode: boolean;
}

export default function InsightsView({ isDarkMode }: InsightsViewProps) {
  const { stats, patients, appointments } = useDashboardData();

  const patientsWithoutRecentVisit = useMemo(() => {
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
    const recentPatientNames = new Set(
      appointments
        .filter(a => new Date(a.startTime) >= sixMonthsAgo)
        .map(a => a.patientName.toLowerCase())
    );
    return patients.filter(p => !recentPatientNames.has(p.fullName.toLowerCase())).length;
  }, [patients, appointments]);

  const formatEur = (value: number) =>
    new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(value);

  const cards = [
    {
      label: 'Tasa de inasistencia',
      value: stats ? `${(stats.noShowRate * 100).toFixed(1)}%` : '—',
      icon: XCircle,
      gradient: 'from-red-500 to-orange-500',
    },
    {
      label: 'Pacientes sin visita reciente',
      value: patients.length ? String(patientsWithoutRecentVisit) : '—',
      icon: Users,
      gradient: 'from-amber-500 to-yellow-500',
    },
    {
      label: 'Total de citas esta semana',
      value: stats ? String(stats.appointmentsThisWeek) : '—',
      icon: Calendar,
      gradient: 'from-blue-500 to-cyan-500',
    },
    {
      label: 'Ingresos del mes',
      value: stats ? formatEur(stats.monthlyRevenue) : '—',
      icon: Euro,
      gradient: 'from-green-500 to-emerald-500',
    },
    {
      label: 'Pacientes activos',
      value: stats ? String(stats.activePatients) : '—',
      icon: UserCheck,
      gradient: 'from-purple-500 to-pink-500',
    },
    {
      label: 'Pacientes totales',
      value: String((patients ?? []).length),
      icon: BarChart,
      gradient: 'from-indigo-500 to-violet-500',
    },
  ];

  return (
    <div className="px-4 sm:px-6 lg:px-8 xl:px-12 pb-24 mt-8 transition-colors">
      <div className="mb-8">
        <h1 className={`text-[24px] font-bold tracking-tight flex items-center gap-2 ${isDarkMode ? 'text-white' : 'text-[#1a1f36]'}`}>
          <span className={`w-8 h-8 rounded-[4px] flex items-center justify-center transition-colors ${isDarkMode ? 'bg-blue-900/30 text-blue-400' : 'bg-[#f0f4ff] text-[#5469d4]'}`}>
            <BarChart className="w-5 h-5" />
          </span>
          Insights Avanzados
        </h1>
        <p className={`text-[14px] mt-1 ${isDarkMode ? 'text-gray-400' : 'text-[#4f566b]'}`}>
          Métricas clave de tu clínica en tiempo real.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className={`rounded-[12px] p-6 relative overflow-hidden transition-all border ${isDarkMode ? 'bg-[#1e293b] border-[#334155]' : 'bg-white border-[#e3e8ee] shadow-sm'}`}
            >
              <div className={`absolute inset-0 bg-gradient-to-br ${card.gradient} opacity-5`} />
              <div className="relative z-10">
                <div className={`w-10 h-10 rounded-[8px] flex items-center justify-center bg-gradient-to-br ${card.gradient} text-white mb-4 shadow-md`}>
                  <Icon className="w-5 h-5" />
                </div>
                <p className={`text-[13px] font-medium mb-1 ${isDarkMode ? 'text-gray-400' : 'text-[#4f566b]'}`}>{card.label}</p>
                <p className={`text-[26px] font-bold tracking-tight ${isDarkMode ? 'text-white' : 'text-[#1a1f36]'}`}>{card.value}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
