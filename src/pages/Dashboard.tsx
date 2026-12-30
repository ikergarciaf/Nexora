import { lazy, Suspense, useState, useRef, useEffect, useMemo, useCallback, ReactNode } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Home, Users, Package, Search, Grid, Settings, Plus, ChevronDown, CheckCircle2, Info, X, User, LogOut, ArrowRight, Menu, Phone, Sun, Moon, Loader2
} from 'lucide-react';
import { useDashboardData } from '../hooks/useDashboardData';
import { api } from '../services/httpClient';
import { useStaffData } from '../hooks/useStaffData';
import { NexoraLogo } from '../components/NexoraLogo';
import OnboardingTour from '../components/OnboardingTour';
import { SPECIALTY_MAP } from '../constants/specialtyMap';

const HomeView = lazy(() => import('./dashboard/HomeView'));
const AgendaView = lazy(() => import('./dashboard/AgendaView'));
const PatientsView = lazy(() => import('./dashboard/PatientsView'));
const TreatmentsView = lazy(() => import('./dashboard/TreatmentsView'));
const StaffView = lazy(() => import('./dashboard/StaffView'));
const ConfigView = lazy(() => import('./dashboard/ConfigView'));
const WhatsAppBotView = lazy(() => import('./dashboard/WhatsAppBotView'));

function ViewLoader() {
  return (
    <div className="flex items-center justify-center py-32">
      <Loader2 className="w-8 h-8 animate-spin text-[#008477]" />
    </div>
  );
}

export default function Dashboard() {
  const navigate = useNavigate();
  const location = useLocation();
  const { stats, tenantConfig, isLoading: isDashboardLoading, error: dashboardError, refreshData } = useDashboardData();
  const { refreshStaffData } = useStaffData();

  const requestedView = new URLSearchParams(location.search).get('view');
  const dashboardViews = ['inicio', 'agenda', 'pacientes', 'tratamientos', 'staff', 'configuracion', 'whatsapp_bot', 'historial_clinico'];
  const activeView = requestedView && dashboardViews.includes(requestedView) ? requestedView : 'inicio';
  const mainRef = useRef<HTMLElement>(null);
  const [toast, setToast] = useState<{ message: string, type: 'success' | 'error' } | null>(null);

  const showToast = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  }, []);

  const [isAccountMenuOpen, setIsAccountMenuOpen] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isGlobalAddOpen, setIsGlobalAddOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);

  const [clinicConfig, setClinicConfig] = useState(() => ({
    name: 'Tu clínica',
    slug: '',
    plan: '',
    specialty: 'Medicina General',
    owner: '',
    email: '',
    address: '',
    phone: '',
    description: '',
    themeColor: '#008477',
    logoUrl: '',
    contactPhone: '',
    contactEmail: '',
    aiEnabled: false,
    autoSummaries: false,
    publicBookingEnabled: false,
    locale: 'es',
    appointmentInterval: 30,
    timezone: 'Europe/Madrid',
  }));

  useEffect(() => {
    if (tenantConfig) {
      setClinicConfig(prev => ({ ...prev, ...tenantConfig }));
    }
  }, [tenantConfig]);

  const updateClinicConfig = useCallback((newConfig: Partial<typeof clinicConfig>) => {
    setClinicConfig(prev => {
      const updated = { ...prev, ...newConfig };
      if (newConfig.name) localStorage.setItem('clinic-name', newConfig.name);
      if (newConfig.plan) localStorage.setItem('clinic-plan', newConfig.plan);
      if (newConfig.specialty) localStorage.setItem('clinic-specialty', newConfig.specialty);
      return updated;
    });
  }, []);

  const userInfo = useMemo(() => {
    try { return JSON.parse(localStorage.getItem('user_info') || '{}'); } catch { return {}; }
  }, []);

  const userInitials = useMemo(() => {
    const name = userInfo?.name || clinicConfig.owner || 'U';
    return name.split(' ').map((p: string) => p[0]).slice(0, 2).join('').toUpperCase();
  }, [userInfo, clinicConfig.owner]);

  const currentSpecialtyConfig = useMemo(() => {
    return SPECIALTY_MAP[clinicConfig.specialty] || SPECIALTY_MAP['Medicina General'];
  }, [clinicConfig.specialty]);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const specialtyParam = params.get('specialty');
    if (specialtyParam) {
      const specialtyMap: Record<string, string> = {
        dental: 'Odontología',
        nutricion: 'Nutrición',
        fisioterapia: 'Fisioterapia',
        psicologos: 'Psicología',
        estetica: 'Estética',
        general: 'Medicina General',
      };
      const mappedSpecialty = specialtyMap[specialtyParam];
      if (mappedSpecialty) {
        updateClinicConfig({ specialty: mappedSpecialty });
      }
    }
    if (params.get('purchase') === 'success') {
      showToast('Estamos comprobando el estado de tu suscripción. Puede tardar unos instantes en actualizarse.', 'success');
      navigate('/dashboard', { replace: true });
    }
  }, [location.search, updateClinicConfig, navigate]);

  const accountMenuRef = useRef<HTMLDivElement>(null);
  const globalAddRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  const [isDarkMode, setIsDarkMode] = useState(() => {
    const saved = localStorage.getItem('clinic-theme');
    return saved === 'dark';
  });

  useEffect(() => {
    localStorage.setItem('clinic-theme', isDarkMode ? 'dark' : 'light');
    document.documentElement.classList.toggle('dark', isDarkMode);
  }, [isDarkMode]);

  useEffect(() => {
    refreshStaffData();
  }, [refreshStaffData]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (accountMenuRef.current && !accountMenuRef.current.contains(event.target as Node)) {
        setIsAccountMenuOpen(false);
      }
      if (globalAddRef.current && !globalAddRef.current.contains(event.target as Node)) {
        setIsGlobalAddOpen(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setIsUserMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleNavigate = useCallback((view: string, action?: 'new') => {
    const params = new URLSearchParams(location.search);
    if (view === 'inicio') params.delete('view');
    else params.set('view', view);
    if (action) params.set('action', action);
    else params.delete('action');
    navigate({ pathname: '/dashboard', search: params.toString() });
    setIsSidebarOpen(false);
    setIsGlobalAddOpen(false);
  }, [location.search, navigate]);

  const handleMenuClick = useCallback((view: string) => {
    handleNavigate(view);
    setIsSidebarOpen(false);
    setIsGlobalAddOpen(false);
  }, [handleNavigate]);

  useEffect(() => {
    mainRef.current?.scrollTo?.({ top: 0 });
  }, [activeView]);

  const renderView = useMemo(() => {
    const views: Record<string, ReactNode> = {
      inicio: <HomeView isDarkMode={isDarkMode} onNavigate={handleNavigate} clinicConfig={clinicConfig} currentSpecialtyConfig={currentSpecialtyConfig} stats={stats} tenantConfig={tenantConfig} />,
      agenda: <AgendaView isDarkMode={isDarkMode} onNavigate={handleNavigate} clinicConfig={clinicConfig} onDataChanged={refreshData} startCreating={new URLSearchParams(location.search).get('action') === 'new'} />,
      pacientes: <PatientsView isDarkMode={isDarkMode} onNavigate={handleNavigate} startCreating={new URLSearchParams(location.search).get('action') === 'new'} />,
      historial_clinico: <div className="mx-auto max-w-3xl px-6 py-20 text-center"><h1 className="text-xl font-semibold text-slate-900 dark:text-white">Módulo no disponible</h1><p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">El historial clínico no forma parte del alcance actual de Nexora. Para esta versión, utiliza únicamente la información administrativa necesaria para gestionar la recepción y las citas.</p><button onClick={() => handleNavigate('pacientes')} className="mt-6 rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white">Volver a pacientes</button></div>,
      tratamientos: <TreatmentsView isDarkMode={isDarkMode} onNavigate={handleNavigate} startCreating={new URLSearchParams(location.search).get('action') === 'new'} />,
      staff: <StaffView isDarkMode={isDarkMode} onNavigate={handleNavigate} />,
      configuracion: <ConfigView isDarkMode={isDarkMode} onNavigate={handleNavigate} clinicConfig={clinicConfig} onUpdateConfig={updateClinicConfig} tenantConfig={tenantConfig ?? undefined} />,
      whatsapp_bot: <WhatsAppBotView isDarkMode={isDarkMode} clinicConfig={clinicConfig} />,
    };



    return <Suspense fallback={<ViewLoader />}>{views[activeView] || views.inicio}</Suspense>;
  }, [activeView, isDarkMode, clinicConfig, currentSpecialtyConfig, handleNavigate, updateClinicConfig, tenantConfig, stats, refreshData, location.search]);

  if (isDashboardLoading && !tenantConfig) {
    return (
      <div className={`nexora-dashboard flex flex-col h-screen w-full font-sans overflow-hidden transition-colors duration-300 ${isDarkMode ? 'bg-[#0f172a] text-[#f8fafc] dark' : 'bg-[#f6f9fc] text-[#425466]'}`}>
        <div className="flex-1 flex items-center justify-center">
          <div className="flex flex-col items-center gap-3">
            <Loader2 className="w-8 h-8 animate-spin text-[#5469d4]" />
            <span className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Cargando dashboard...</span>
          </div>
        </div>
      </div>
    );
  }

  if (dashboardError && !tenantConfig) {
    return (
      <div className={`nexora-dashboard flex flex-col h-screen w-full font-sans overflow-hidden transition-colors duration-300 ${isDarkMode ? 'bg-[#0f172a] text-[#f8fafc] dark' : 'bg-[#f6f9fc] text-[#425466]'}`}>
        <div className="flex-1 flex items-center justify-center p-8">
          <div className="text-center max-w-md">
            <div className={`text-lg font-semibold mb-2 ${isDarkMode ? 'text-red-400' : 'text-red-600'}`}>Error al cargar el dashboard</div>
            <p className={`text-sm mb-4 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>{dashboardError}</p>
            <button
              onClick={() => refreshData()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#5469d4] text-white text-sm font-medium hover:bg-[#4c5ed1] transition-colors"
            >
              Reintentar
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`nexora-dashboard flex flex-col h-screen w-full font-sans overflow-hidden transition-colors duration-300 ${isDarkMode ? 'bg-[#0f172a] text-[#f8fafc] dark' : 'bg-[#f6f9fc] text-[#425466]'}`}>
      <div className="flex flex-1 overflow-hidden relative">
        {isSidebarOpen && (
          <div className="fixed inset-0 bg-black/50 z-40 md:hidden transition-opacity" onClick={() => setIsSidebarOpen(false)} />
        )}

        <aside className={`fixed md:static inset-y-0 left-0 w-64 border-r flex flex-col shrink-0 z-[60] transform transition-transform duration-200 ease-in-out ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0 ${isDarkMode ? 'bg-[#0f172a] border-[#1f2937]' : 'bg-[#f6f9fc] border-[#e3e8ee]'}`}>
          <div ref={accountMenuRef} className={`p-4 pt-5 relative z-20 transition-colors ${isDarkMode ? 'bg-[#0f172a]' : 'bg-[#f6f9fc]'}`}>
            <button
              onClick={() => setIsAccountMenuOpen(!isAccountMenuOpen)}
              className={`w-[calc(100%-16px)] mx-2 mt-4 mb-2 flex items-center justify-between px-2 py-1.5 rounded-[6px] border transition-all ${isAccountMenuOpen ? (isDarkMode ? 'bg-[#1e293b] border-transparent' : 'bg-[#e3e8ee] border-transparent') : (isDarkMode ? 'bg-transparent border-transparent hover:bg-[#1e293b]' : 'bg-transparent border-transparent hover:bg-[#e3e8ee]')}`}
            >
              <div className="flex items-center gap-2 text-left overflow-hidden">
                <NexoraLogo size={24} color={currentSpecialtyConfig.primaryColor} />
                <div className="min-w-0">
                  <div className={`text-[13px] font-bold leading-tight truncate ${isDarkMode ? 'text-white' : 'text-[#1a1f36]'}`}>
                    {clinicConfig.name}
                  </div>
                  <div className={`text-[12px] leading-tight mt-0.5 truncate ${isDarkMode ? 'text-gray-500 font-bold' : 'text-[#4f566b] font-medium'}`}>
                    {clinicConfig.specialty}
                  </div>
                </div>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-[#8792a2] shrink-0" />
            </button>

            {isAccountMenuOpen && (
              <div className={`absolute top-[86px] left-3 w-[260px] rounded-[12px] shadow-[0_12px_40px_rgba(0,0,0,0.15)] flex flex-col z-[100] py-2 border transition-colors ${isDarkMode ? 'bg-[#1e293b] border-[#334155]' : 'bg-white border-[#e3e8ee]'}`}>
                <div className="px-5 py-4 pb-2 flex flex-col items-center">
                  <NexoraLogo size={48} className="mb-3" color={currentSpecialtyConfig.primaryColor} />
                  <div className={`text-[15px] font-bold text-center w-full truncate ${isDarkMode ? 'text-white' : 'text-[#1a1f36]'}`}>
                    {currentSpecialtyConfig.productName}
                  </div>
                  <div className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider rounded mt-2 mb-4 bg-gray-500/10 text-gray-500">
                    Modo {clinicConfig.specialty}
                  </div>
                </div>
                <div className={`py-1 border-t ${isDarkMode ? 'border-[#334155]' : 'border-[#e3e8ee]'}`}>
                  <button
                    onClick={() => { handleNavigate('configuracion'); setIsAccountMenuOpen(false); }}
                    className={`w-full text-left px-5 py-2.5 flex items-center gap-3 text-[13px] font-bold transition-colors ${isDarkMode ? 'text-gray-400 hover:bg-[#334155] hover:text-white' : 'text-[#4f566b] hover:bg-[#f6f9fc] hover:text-[#1a1f36]'}`}
                  >
                    <Settings className="w-[16px] h-[16px]" /> Configuración
                  </button>
                  <button className={`w-full text-left px-5 py-2.5 flex items-center justify-between text-[13px] font-bold transition-colors ${isDarkMode ? 'text-gray-400 hover:bg-[#334155] hover:text-white' : 'text-[#4f566b] hover:bg-[#f6f9fc] hover:text-[#1a1f36]'}`} onClick={() => { navigate('/suscripcion'); setIsAccountMenuOpen(false); }}>
                    <div className="flex items-center gap-3">
                      <Package className="w-[16px] h-[16px] text-amber-500" /> Cambiar plan
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 opacity-30" />
                  </button>
                </div>
                <div className={`py-1 border-t transition-colors ${isDarkMode ? 'border-[#334155]' : 'border-[#e3e8ee]'}`}>
                  <div className={`w-full text-left px-5 py-2.5 flex items-center justify-between text-[13px] font-bold ${isDarkMode ? 'text-gray-400' : 'text-[#4f566b]'}`}>
                    <div className="flex items-center gap-3">
                      <div className="w-7 h-7 rounded-full bg-[#008477] text-white flex items-center justify-center text-[10px] font-semibold">{userInitials}</div>
                      {clinicConfig.owner || userInfo?.name || 'Usuario'}
                    </div>
                    <Info className="w-[14px] h-[14px] opacity-30" />
                  </div>
                  <button
                    onClick={async () => {
                      try { await api.post('/api/auth/logout'); } catch {}
                      localStorage.removeItem('clinic_token');
                      localStorage.removeItem('active_tenant_id');
                      localStorage.removeItem('tenant_slug');
                      localStorage.removeItem('clinic-name');
                      localStorage.removeItem('user_info');
                      navigate('/login');
                    }}
                    className="w-full text-left px-5 py-2.5 flex items-center gap-3 text-[13px] font-bold text-red-500 hover:bg-red-50 transition-colors"
                  >
                    <LogOut className="w-[16px] h-[16px]" /> Cerrar sesión
                  </button>
                  <button
                    onClick={() => navigate('/')}
                    className="w-full text-left px-5 py-2.5 flex items-center gap-3 text-[13px] font-bold text-gray-500 hover:bg-gray-50 transition-colors"
                  >
                    <ArrowRight className="w-[16px] h-[16px]" /> Salir a web principal
                  </button>
                </div>
              </div>
            )}
          </div>

          <nav className="flex-1 px-3 space-y-0.5 mt-2 overflow-y-auto pb-4">
            <button
              onClick={() => handleMenuClick('inicio')}
              className={`w-full flex items-center gap-3 px-3 py-1.5 rounded-[4px] font-semibold text-[13px] transition-colors ${activeView === 'inicio' ? (isDarkMode ? 'bg-[#334155] text-white' : 'bg-[#e3e8ee] text-[#000000]') : (isDarkMode ? 'text-gray-400 hover:text-white hover:bg-[#334155]' : 'text-[#425466] hover:text-[#1a1f36] hover:bg-[#e3e8ee]')}`}
            >
              <Home className={`w-4 h-4 ${activeView === 'inicio' ? (isDarkMode ? 'text-blue-400' : currentSpecialtyConfig.accentColor) : 'text-[#8792a2]'}`} />
              Inicio
            </button>



            <div className={`mt-7 mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.14em] ${isDarkMode ? 'text-slate-500' : 'text-slate-400'}`}>Operativa</div>
            {[
              { id: 'agenda', label: 'Agenda', icon: Grid },
              { id: 'pacientes', label: 'Pacientes', icon: Users },
              { id: 'tratamientos', label: 'Servicios', icon: Package },
              { id: 'staff', label: 'Equipo', icon: User },
            ].map(item => (
              <button
                key={item.id}
                onClick={() => handleMenuClick(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg font-medium text-[13px] transition-colors ${activeView === item.id ? (isDarkMode ? 'bg-teal-900/30 text-teal-100' : 'bg-teal-50 text-teal-800') : (isDarkMode ? 'text-slate-400 hover:text-white hover:bg-slate-800' : 'text-slate-600 hover:text-slate-950 hover:bg-slate-100')}`}
              >
                <item.icon className={`h-4 w-4 ${activeView === item.id ? 'text-teal-600' : 'text-slate-400'}`} />
                {item.label}
              </button>
            ))}

            <div className={`mt-7 mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.14em] ${isDarkMode ? 'text-slate-500' : 'text-slate-400'}`}>Canales</div>
            <button
              onClick={() => handleMenuClick('whatsapp_bot')}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg font-medium text-[13px] transition-colors ${activeView === 'whatsapp_bot' ? (isDarkMode ? 'bg-teal-900/30 text-teal-100' : 'bg-teal-50 text-teal-800') : (isDarkMode ? 'text-slate-400 hover:text-white hover:bg-slate-800' : 'text-slate-600 hover:text-slate-950 hover:bg-slate-100')}`}
            >
              <Phone className="h-4 w-4 text-slate-400" />
              Recepción por WhatsApp
              <span className="ml-auto rounded-full bg-amber-100 px-2 py-0.5 text-[9px] font-bold text-amber-800">DEMO</span>
            </button>

            <div className={`mt-7 mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.14em] ${isDarkMode ? 'text-slate-500' : 'text-slate-400'}`}>Centro</div>
            <button
              onClick={() => handleMenuClick('configuracion')}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg font-medium text-[13px] transition-colors ${activeView === 'configuracion' ? (isDarkMode ? 'bg-teal-900/30 text-teal-100' : 'bg-teal-50 text-teal-800') : (isDarkMode ? 'text-slate-400 hover:text-white hover:bg-slate-800' : 'text-slate-600 hover:text-slate-950 hover:bg-slate-100')}`}
            >
              <Settings className="h-4 w-4 text-slate-400" />
              Configuración
            </button>
          </nav>

          <div className="mt-auto border-t border-slate-200/70 px-5 py-4 dark:border-slate-800">
            <p className={`text-[11px] font-medium ${isDarkMode ? 'text-slate-500' : 'text-slate-400'}`}>Nexora · Gestión de clínica</p>
          </div>
        </aside>

        <main ref={mainRef} className={`flex-1 overflow-y-auto shadow-[-4px_0_24px_rgba(0,0,0,0.02)] relative z-10 transition-colors ${isDarkMode ? 'bg-[#111827]' : 'bg-white'}`}>
          <header className={`flex items-center justify-between px-4 md:px-8 py-4 border-b sticky top-0 z-30 transition-colors ${isDarkMode ? 'bg-[#111827] border-[#1f2937]' : 'bg-white border-[#e3e8ee] md:border-b-0'}`}>
            <div className="flex items-center gap-3 flex-1 md:flex-none">
              <button
                className={`md:hidden p-2 -ml-2 rounded-[4px] transition-colors ${isDarkMode ? 'text-gray-400 hover:bg-[#1f2937]' : 'text-[#4f566b] hover:bg-[#f6f9fc]'}`}
                onClick={() => setIsSidebarOpen(true)}
              >
                <Menu className={`w-5 h-5 ${isDarkMode ? 'text-white' : 'text-[#1a1f36]'}`} />
              </button>

              <button onClick={() => handleMenuClick('pacientes')} className="hidden md:flex w-72 items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[13px] font-medium text-slate-500 transition-colors hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-slate-600">
                <Search className="h-4 w-4" />
                <span>Buscar pacientes</span>
                <span className="ml-auto text-[10px] text-slate-400">Abrir</span>
              </button>
            </div>

            <div className={`flex items-center gap-3 md:gap-4 ${isDarkMode ? 'text-[#94a3b8]' : 'text-[#4f566b]'}`}>
              <button
                onClick={() => setIsDarkMode(!isDarkMode)}
                className={`p-2 rounded-full transition-all hover:scale-110 ${isDarkMode ? 'bg-[#1f2937] text-yellow-400' : 'bg-[#f1f5f9] text-[#5469d4]'}`}
                title={isDarkMode ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
              >
                {isDarkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
              <button onClick={() => handleMenuClick('pacientes')} className={`md:hidden rounded-lg p-2 ${isDarkMode ? 'hover:bg-slate-800' : 'hover:bg-slate-100'}`} aria-label="Buscar pacientes">
                <Search className="h-[18px] w-[18px]" />
              </button>
              <button onClick={() => handleMenuClick('configuracion')} className={`hidden sm:inline-flex rounded-lg p-2 ${isDarkMode ? 'hover:bg-slate-800' : 'hover:bg-slate-100'}`} aria-label="Abrir configuración">
                <Settings className="h-[18px] w-[18px]" />
              </button>

              <div ref={globalAddRef} className="relative">
                <button
                  type="button"
                  aria-label="Abrir accesos rápidos"
                  aria-haspopup="menu"
                  aria-expanded={isGlobalAddOpen}
                  onClick={() => setIsGlobalAddOpen(!isGlobalAddOpen)}
                  className={`hidden md:flex w-[28px] h-[28px] ${currentSpecialtyConfig.secondaryColor} text-white rounded-full items-center justify-center shadow-sm hover:opacity-90 ml-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600`}
                >
                  <Plus className={`w-4 h-4 transition-transform ${isGlobalAddOpen ? 'rotate-45' : ''}`} />
                </button>
                {isGlobalAddOpen && (
                  <div className={`absolute top-full right-0 mt-3 w-48 rounded-lg shadow-xl border z-50 py-1 transition-all animate-in fade-in zoom-in-95 ${isDarkMode ? 'bg-[#1f2937] border-[#374151]' : 'bg-white border-[#e3e8ee]'}`}>
                    <button onClick={() => { setIsGlobalAddOpen(false); handleNavigate('pacientes'); }} className={`w-full text-left px-4 py-2 text-sm flex items-center gap-2 ${isDarkMode ? 'text-white hover:bg-[#374151]' : 'text-gray-700 hover:bg-gray-50'}`}>
                      <Users className="w-4 h-4" /> Pacientes
                    </button>
                    <button onClick={() => { setIsGlobalAddOpen(false); handleNavigate('agenda'); }} className={`w-full text-left px-4 py-2 text-sm flex items-center gap-2 ${isDarkMode ? 'text-white hover:bg-[#374151]' : 'text-gray-700 hover:bg-gray-50'}`}>
                      <Grid className="w-4 h-4" /> Agenda
                    </button>
                    <div className={`my-1 border-t ${isDarkMode ? 'border-[#374151]' : 'border-gray-100'}`}></div>
                    <button onClick={() => { setIsGlobalAddOpen(false); handleNavigate('tratamientos'); }} className={`w-full text-left px-4 py-2 text-sm flex items-center gap-2 ${isDarkMode ? 'text-white hover:bg-[#374151]' : 'text-gray-700 hover:bg-gray-50'}`}>
                      <Package className="w-4 h-4" /> Servicios
                    </button>
                  </div>
                )}
              </div>

              <div ref={userMenuRef} className="relative">
                <button
                  onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                  className={`ml-2 w-9 h-9 rounded-full flex items-center justify-center text-[13px] font-bold shadow-sm cursor-pointer border-2 transition-all hover:scale-105 ${
                    isDarkMode
                      ? 'bg-[#334155] text-white border-[#475569] hover:border-blue-400'
                      : 'bg-[#1a1f36] text-white border-[#e3e8ee] hover:border-[#5469d4]'
                  }`}
                >
                  {userInitials}
                </button>
                {isUserMenuOpen && (
                  <div className={`absolute top-full right-0 mt-2 w-56 rounded-xl shadow-xl border z-50 py-2 transition-all animate-in fade-in zoom-in-95 ${isDarkMode ? 'bg-[#1e293b] border-[#334155]' : 'bg-white border-[#e3e8ee]'}`}>
                    <div className={`px-4 py-3 border-b ${isDarkMode ? 'border-[#334155]' : 'border-[#e3e8ee]'}`}>
                      <div className={`text-[14px] font-bold ${isDarkMode ? 'text-white' : 'text-[#1a1f36]'}`}>{userInfo?.name || clinicConfig.owner}</div>
                      <div className={`text-[12px] mt-0.5 ${isDarkMode ? 'text-gray-400' : 'text-[#4f566b]'}`}>{userInfo?.email || clinicConfig.email || 'Cuenta de usuario'}</div>
                    </div>
                    <div className="py-1">
                      <button onClick={() => { navigate('/tenants'); setIsUserMenuOpen(false); }} className={`w-full text-left px-4 py-2.5 text-[13px] font-medium flex items-center gap-3 transition-colors ${isDarkMode ? 'text-gray-300 hover:bg-[#334155] hover:text-white' : 'text-[#4f566b] hover:bg-[#f6f9fc] hover:text-[#1a1f36]'}`}>
                        <Grid className="w-4 h-4" /> Cambiar de clínica
                      </button>
                      <button onClick={() => { handleNavigate('configuracion'); setIsUserMenuOpen(false); }} className={`w-full text-left px-4 py-2.5 text-[13px] font-medium flex items-center gap-3 transition-colors ${isDarkMode ? 'text-gray-300 hover:bg-[#334155] hover:text-white' : 'text-[#4f566b] hover:bg-[#f6f9fc] hover:text-[#1a1f36]'}`}>
                        <Settings className="w-4 h-4" /> Configuración
                      </button>
                      <button onClick={() => { navigate('/suscripcion'); setIsUserMenuOpen(false); }} className={`w-full text-left px-4 py-2.5 text-[13px] font-medium flex items-center gap-3 transition-colors ${isDarkMode ? 'text-gray-300 hover:bg-[#334155] hover:text-white' : 'text-[#4f566b] hover:bg-[#f6f9fc] hover:text-[#1a1f36]'}`}>
                        <Package className="w-4 h-4" /> Plan y facturación
                      </button>
                    </div>
                    <div className={`py-1 border-t ${isDarkMode ? 'border-[#334155]' : 'border-[#e3e8ee]'}`}>
                      <button
                        onClick={async () => {
                          try { await api.post('/api/auth/logout'); } catch {}
                          localStorage.removeItem('clinic_token');
                          localStorage.removeItem('active_tenant_id');
                          localStorage.removeItem('user_info');
                          navigate('/login');
                        }}
                        className={`w-full text-left px-4 py-2.5 text-[13px] font-medium flex items-center gap-3 text-red-500 hover:bg-red-50 transition-colors`}
                      >
                        <LogOut className="w-4 h-4" /> Cerrar sesión
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </header>

          {dashboardError && <div role="alert" className="mx-4 mt-4 flex flex-wrap items-center gap-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
            <span>No se pudieron actualizar todos los datos del panel.</span>
            <button type="button" onClick={() => void refreshData()} className="font-semibold underline">Reintentar</button>
          </div>}
          {renderView}

        </main>
      </div>

      <OnboardingTour />

      {toast && (
        <div className={`fixed bottom-8 left-1/2 -translate-x-1/2 z-[1000] px-6 py-3 rounded-lg shadow-2xl flex items-center gap-3 animate-in fade-in slide-in-from-bottom-4 duration-300 ${toast.type === 'success' ? 'bg-[#1b4d3e] text-white' : 'bg-red-600 text-white'}`}>
          {toast.type === 'success' ? <CheckCircle2 className="w-5 h-5 text-green-400" /> : <X className="w-5 h-5 text-white" />}
          <span className="text-[14px] font-medium">{toast.message}</span>
        </div>
      )}
    </div>
  );
}
