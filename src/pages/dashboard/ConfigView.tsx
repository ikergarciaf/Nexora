import React, { useCallback, useRef, useState } from 'react';
interface ExtendedClinicConfig {
  name?: string;
  owner?: string;
  themeColor?: string;
  address?: string;
  contactPhone?: string;
  contactEmail?: string;
  logoUrl?: string;
  specialty: string;
  appointmentInterval?: number;
  timezone?: string;
  locale?: string;
  trialEndsAt?: string | null;
  subscriptionStatus?: string | null;
  publicBookingEnabled?: boolean;
  aiEnabled?: boolean;
  autoSummaries?: boolean;
  [key: string]: unknown;
}
import { User, Phone, Clock, Brain, Rocket, Package, Upload, Trash2, Download, X, Loader2, Check } from 'lucide-react';
import { apiHeaders, apiFetch } from '../../services/httpClient';
import { updateTenantConfigApi } from '../../hooks/useDashboardData';
import { DashboardViewWithConfigProps } from './types';

interface ConfigViewProps extends DashboardViewWithConfigProps {
  onUpdateConfig: (config: Record<string, unknown>) => void;
  tenantConfig?: Record<string, unknown>;
}

export default function ConfigView({ isDarkMode, clinicConfig, onUpdateConfig }: ConfigViewProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [savingConfig, setSavingConfig] = useState(false);
  const [saveMessage, setSaveMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [exporting, setExporting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [showPlanModal, setShowPlanModal] = useState(false);
  const [planLoading, setPlanLoading] = useState(false);
  const [billingError, setBillingError] = useState('');

  const [planBilling, setPlanBilling] = useState<'monthly' | 'yearly'>('monthly');

  const PLANS = [
    { key: 'STARTER', name: 'Starter', price: '29€', priceYearly: '24€', features: ['Agenda y gestión de citas', 'Gestión administrativa de pacientes', 'Configuración de servicios y zona horaria', 'Acceso desde navegador'], popular: false },
    { key: 'PRO', name: 'Pro', price: '59€', priceYearly: '49€', features: ['Gestión de equipo y permisos', 'Herramientas de seguimiento administrativo', 'Solicitudes de reserva con revisión manual', 'Acompañamiento de puesta en marcha'], popular: true },
    { key: 'PREMIUM', name: 'Premium', price: '89€', priceYearly: '75€', features: ['Todo lo incluido en Pro', 'Diseño web para clínica bajo proyecto', 'Configuración de solicitudes de cita', 'Soporte según propuesta'], popular: false },
  ];

  const handleUpgradePlan = async (planKey: string) => {
    setPlanLoading(true);
    setBillingError('');
    try {
      const response = await apiFetch('/api/billing/checkout', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json', ...apiHeaders() },
        body: JSON.stringify({ planKey, interval: planBilling === 'yearly' ? 'year' : 'month' }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'No se pudo iniciar el proceso de pago.');
      if (typeof data.url !== 'string' || !data.url) {
        throw new Error('La pasarela no ha devuelto un enlace de pago válido.');
      }
      window.location.href = data.url;
    } catch (error) {
      setBillingError(error instanceof Error ? error.message : 'No se pudo conectar con la pasarela de pago.');
    } finally {
      setPlanLoading(false);
    }
  };

  const configData = clinicConfig as ExtendedClinicConfig;

  const updateClinicConfig = useCallback((newConfig: Partial<ExtendedClinicConfig>) => {
    setSaveMessage(null);
    onUpdateConfig({ ...configData, ...newConfig });
  }, [configData, onUpdateConfig]);

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.currentTarget;
    const file = input.files?.[0];
    if (!file) return;

    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      alert('Selecciona una imagen PNG, JPG o WebP.');
      input.value = '';
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      alert('La imagen debe ser menor de 2 MB.');
      input.value = '';
      return;
    }

    setUploading(true);
    try {
      const image = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result === 'string') resolve(reader.result);
          else reject(new Error('No se pudo leer la imagen.'));
        };
        reader.onerror = () => reject(new Error('No se pudo leer la imagen.'));
        reader.readAsDataURL(file);
      });

      const res = await apiFetch('/api/upload/logo', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json', ...apiHeaders() },
        body: JSON.stringify({ image }),
      });
      if (!res.ok) throw new Error('No se pudo subir el logotipo.');
      const data = await res.json();
      if (!data.logoUrl) throw new Error('El servidor no ha devuelto la dirección del logotipo.');
      updateClinicConfig({ logoUrl: data.logoUrl });
    } catch (error) {
      console.error('Error al subir el logotipo:', error);
      alert(error instanceof Error ? error.message : 'No se pudo subir el logotipo. Inténtalo de nuevo.');
    } finally {
      setUploading(false);
      input.value = '';
    }
  };

  const handleLogoDelete = async () => {
    try {
      const response = await apiFetch('/api/upload/logo', { method: 'DELETE' });
      if (!response.ok) throw new Error('No se pudo eliminar el logotipo.');
      updateClinicConfig({ logoUrl: '' });
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Error al eliminar el logotipo.');
    }
  };

  const handleSaveConfig = async () => {
    setSavingConfig(true);
    setSaveMessage(null);
    try {
      const ok = await updateTenantConfigApi({
        name: configData.name,
        slug: configData.slug,
        address: configData.address,
        owner: configData.owner,
        specialty: configData.specialty,
        description: configData.description,
        themeColor: configData.themeColor,
        logoUrl: configData.logoUrl,
        contactPhone: configData.contactPhone,
        contactEmail: configData.contactEmail,
        publicBookingEnabled: configData.publicBookingEnabled,
        locale: configData.locale,
        appointmentInterval: configData.appointmentInterval,
        timezone: configData.timezone,
      });
      setSaveMessage(ok
        ? { type: 'success', text: 'Los cambios se han guardado correctamente.' }
        : { type: 'error', text: 'No se pudieron guardar los cambios. Revisa los datos e inténtalo de nuevo.' });
    } catch {
      setSaveMessage({ type: 'error', text: 'No se pudo conectar con el servidor. Inténtalo de nuevo.' });
    } finally {
      setSavingConfig(false);
    }
  };

  return (
    <div className="px-4 md:px-8 xl:px-12 max-w-4xl mx-auto pb-24 mt-8">
      <div className="mb-10 flex items-center justify-between">
        <div>
          <h1 className={`text-[28px] font-bold tracking-tight ${isDarkMode ? 'text-white' : 'text-[#1a1f36]'}`}>Configuración</h1>
          <p className={`text-[14px] ${isDarkMode ? 'text-gray-400' : 'text-[#4f566b]'}`}>Gestiona los detalles de tu clínica y las preferencias del sistema.</p>
        </div>
        <div className="flex flex-col items-end gap-2">
          <button
            onClick={handleSaveConfig}
            disabled={savingConfig}
            className="px-6 py-2.5 bg-[#5469d4] text-white rounded-xl font-bold shadow-md hover:bg-[#4c5ed1] transition-colors disabled:opacity-60 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {savingConfig && <Loader2 className="w-4 h-4 animate-spin" />}
            {savingConfig ? 'Guardando...' : 'Guardar configuración'}
          </button>
          {saveMessage && (
            <p role="status" className={`text-xs ${saveMessage.type === 'success' ? 'text-emerald-600' : 'text-red-600'}`}>
              {saveMessage.text}
            </p>
          )}
        </div>
      </div>

      <div className="space-y-8">
        {/* General Info */}
        <div className={`rounded-[12px] border p-8 transition-colors ${isDarkMode ? 'bg-[#1e293b] border-[#334155]' : 'bg-white border-[#e3e8ee]'}`}>
          <h3 className={`text-[17px] font-bold mb-6 flex items-center gap-2 ${isDarkMode ? 'text-white' : 'text-[#1a1f36]'}`}>
            <User className="w-5 h-5 text-[#5469d4]" /> Información General de la Clínica
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-1.5">
              <label className={`text-[13px] font-bold ${isDarkMode ? 'text-gray-400' : 'text-[#4f566b]'}`}>Nombre de la Clínica</label>
              <input 
                type="text" 
                value={configData.name}
                onChange={(e) => updateClinicConfig({ name: e.target.value as string })}
                className={`w-full px-4 py-2 rounded-[6px] border text-[14px] outline-none transition-all ${isDarkMode ? 'bg-[#0f172a] border-[#334155] text-white focus:border-[#5469d4]' : 'bg-white border-[#e3e8ee] text-[#1a1f36] focus:border-[#5469d4]'}`}
              />
            </div>
            <div className="space-y-1.5">
              <label className={`text-[13px] font-bold ${isDarkMode ? 'text-gray-400' : 'text-[#4f566b]'}`}>Titular / Director</label>
              <input 
                type="text" 
                value={configData.owner}
                onChange={(e) => updateClinicConfig({ owner: e.target.value })}
                className={`w-full px-4 py-2 rounded-[6px] border text-[14px] outline-none transition-all ${isDarkMode ? 'bg-[#0f172a] border-[#334155] text-white focus:border-[#5469d4]' : 'bg-white border-[#e3e8ee] text-[#1a1f36] focus:border-[#5469d4]'}`}
              />
            </div>
            <div className="space-y-1.5">
              <label className={`text-[13px] font-bold ${isDarkMode ? 'text-gray-400' : 'text-[#4f566b]'}`}>Color Corporativo (Hex)</label>
              <input 
                type="text" 
                value={configData.themeColor || '#008477'}
                onChange={(e) => updateClinicConfig({ themeColor: e.target.value })}
                className={`w-full px-4 py-2 rounded-[6px] border text-[14px] outline-none transition-all ${isDarkMode ? 'bg-[#0f172a] border-[#334155] text-white focus:border-[#5469d4]' : 'bg-white border-[#e3e8ee] text-[#1a1f36] focus:border-[#5469d4]'}`}
              />
            </div>
            <div className="space-y-1.5 md:col-span-2">
              <label className={`text-[13px] font-bold ${isDarkMode ? 'text-gray-400' : 'text-[#4f566b]'}`}>Dirección Física</label>
              <input 
                type="text" 
                value={configData.address}
                onChange={(e) => updateClinicConfig({ address: e.target.value })}
                className={`w-full px-4 py-2 rounded-[6px] border text-[14px] outline-none transition-all ${isDarkMode ? 'bg-[#0f172a] border-[#334155] text-white focus:border-[#5469d4]' : 'bg-white border-[#e3e8ee] text-[#1a1f36] focus:border-[#5469d4]'}`}
              />
            </div>
            <div className="space-y-1.5">
              <label className={`text-[13px] font-bold ${isDarkMode ? 'text-gray-400' : 'text-[#4f566b]'}`}>Teléfono de Contacto</label>
              <input 
                type="text" 
                value={configData.contactPhone || ''}
                onChange={(e) => updateClinicConfig({ contactPhone: e.target.value })}
                className={`w-full px-4 py-2 rounded-[6px] border text-[14px] outline-none transition-all ${isDarkMode ? 'bg-[#0f172a] border-[#334155] text-white focus:border-[#5469d4]' : 'bg-white border-[#e3e8ee] text-[#1a1f36] focus:border-[#5469d4]'}`}
              />
            </div>
            <div className="space-y-1.5">
              <label className={`text-[13px] font-bold ${isDarkMode ? 'text-gray-400' : 'text-[#4f566b]'}`}>Email de Contacto</label>
              <input 
                type="email" 
                value={configData.contactEmail || ''}
                onChange={(e) => updateClinicConfig({ contactEmail: e.target.value })}
                className={`w-full px-4 py-2 rounded-[6px] border text-[14px] outline-none transition-all ${isDarkMode ? 'bg-[#0f172a] border-[#334155] text-white focus:border-[#5469d4]' : 'bg-white border-[#e3e8ee] text-[#1a1f36] focus:border-[#5469d4]'}`}
              />
            </div>

            <div className="space-y-1.5">
              <label className={`text-[13px] font-bold ${isDarkMode ? 'text-gray-400' : 'text-[#4f566b]'}`}>Logo de la Clínica</label>
              <div className="flex items-center gap-3">
                {configData.logoUrl ? (
                  <div className="relative group">
                    <img src={configData.logoUrl} alt="Logo" className="w-16 h-16 rounded-lg object-cover ring-1 ring-slate-200" />
                    <button onClick={handleLogoDelete} className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ) : (
                  <div className="w-16 h-16 rounded-lg bg-slate-100 ring-1 ring-slate-200 flex items-center justify-center text-slate-400">
                    <Upload className="w-5 h-5" />
                  </div>
                )}
                <div className="flex-1">
                  <input ref={fileInputRef} type="file" accept="image/png,image/jpeg,image/webp" onChange={handleLogoUpload} className="hidden" />
                  <button onClick={() => fileInputRef.current?.click()} disabled={uploading} className="px-4 py-2 rounded-lg bg-slate-100 text-slate-700 text-[13px] font-medium hover:bg-slate-200 transition-colors disabled:opacity-50">
                    {uploading ? 'Subiendo...' : (configData.logoUrl ? 'Cambiar logo' : 'Subir logo')}
                  </button>
                  <p className="text-[11px] text-gray-500 mt-1">PNG, JPG o WebP. Máximo 2 MB.</p>
                </div>
              </div>
            </div>
            <div className="space-y-1.5 md:col-span-2">
              <label className={`text-[13px] font-bold ${isDarkMode ? 'text-gray-400' : 'text-[#4f566b]'}`}>Especialidad Clínica Principal</label>
              <select 
                value={configData.specialty}
                onChange={(e) => updateClinicConfig({ specialty: e.target.value })}
                className={`w-full px-4 py-2 rounded-[6px] border text-[14px] outline-none transition-all ${isDarkMode ? 'bg-[#0f172a] border-[#334155] text-white focus:border-[#5469d4]' : 'bg-white border-[#e3e8ee] text-[#1a1f36] focus:border-[#5469d4]'}`}
              >
                <option value="Odontología">Odontología (Odontograma)</option>
                <option value="Fisioterapia">Fisioterapia (Mapa de Dolor)</option>
                <option value="General">Medicina General / Otros</option>
                <option value="Nutrición">Nutrición</option>
                <option value="Psicología">Psicología</option>
                <option value="Estética">Estética</option>
              </select>
              <p className="text-[11px] text-gray-500 mt-1">La especialidad ayuda a identificar el tipo de centro; no activa funciones clínicas ni modifica registros médicos.</p>
            </div>
            <div className="space-y-1.5">
              <label className={`text-[13px] font-bold ${isDarkMode ? 'text-gray-400' : 'text-[#4f566b]'}`}>Duración predeterminada de la cita (minutos)</label>
              <input
                type="number"
                min={5}
                max={240}
                step={5}
                value={configData.appointmentInterval ?? 30}
                onChange={(e) => updateClinicConfig({ appointmentInterval: Math.min(240, Math.max(5, Number(e.target.value) || 30)) })}
                className={`w-full px-4 py-2 rounded-[6px] border text-[14px] outline-none transition-all ${isDarkMode ? 'bg-[#0f172a] border-[#334155] text-white focus:border-[#5469d4]' : 'bg-white border-[#e3e8ee] text-[#1a1f36] focus:border-[#5469d4]'}`}
              />
            </div>
            <div className="space-y-1.5">
              <label className={`text-[13px] font-bold ${isDarkMode ? 'text-gray-400' : 'text-[#4f566b]'}`}>Zona horaria</label>
              <select
                value={configData.timezone || 'Europe/Madrid'}
                onChange={(e) => updateClinicConfig({ timezone: e.target.value })}
                className={`w-full px-4 py-2 rounded-[6px] border text-[14px] outline-none transition-all ${isDarkMode ? 'bg-[#0f172a] border-[#334155] text-white focus:border-[#5469d4]' : 'bg-white border-[#e3e8ee] text-[#1a1f36] focus:border-[#5469d4]'}`}
              >
                <option value="Europe/Madrid">España peninsular (Europe/Madrid)</option>
                <option value="Atlantic/Canary">Islas Canarias (Atlantic/Canary)</option>
                <option value="UTC">UTC</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label className={`text-[13px] font-bold ${isDarkMode ? 'text-gray-400' : 'text-[#4f566b]'}`}>Idioma</label>
              <select
                value={configData.locale || 'es'}
                onChange={(e) => updateClinicConfig({ locale: e.target.value })}
                className={`w-full px-4 py-2 rounded-[6px] border text-[14px] outline-none transition-all ${isDarkMode ? 'bg-[#0f172a] border-[#334155] text-white focus:border-[#5469d4]' : 'bg-white border-[#e3e8ee] text-[#1a1f36] focus:border-[#5469d4]'}`}
              >
                <option value="es">Español</option>
                <option value="en">English</option>
                <option value="pt">Português</option>
              </select>
            </div>
          </div>
        </div>

        {/* Disponibilidad de la agenda */}
        <div className={`rounded-[12px] border p-8 transition-colors ${isDarkMode ? 'bg-[#1e293b] border-[#334155]' : 'bg-white border-[#e3e8ee]'}`}>
          <h3 className={`text-[17px] font-bold mb-2 flex items-center gap-2 ${isDarkMode ? 'text-white' : 'text-[#1a1f36]'}`}>
            <Clock className="w-5 h-5 text-[#5469d4]" /> Disponibilidad de la agenda
          </h3>
          <p className={`text-sm leading-relaxed ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
            Puedes definir la duración predeterminada de las citas y la zona horaria del centro. La disponibilidad pública todavía utiliza una franja genérica de 09:00 a 20:00 todos los días. No tiene horarios semanales por clínica, festivos ni bloqueos por profesional. Mantén las reservas online desactivadas hasta validar cada solicitud manualmente.
          </p>
        </div>

        {/* Public Links */}
        <div className={`rounded-[12px] border p-8 transition-colors flex flex-col gap-4 ${isDarkMode ? 'bg-[#1e293b] border-[#334155]' : 'bg-white border-[#e3e8ee]'}`}>
          <h3 className={`text-[17px] font-bold flex items-center gap-2 ${isDarkMode ? 'text-white' : 'text-[#1a1f36]'}`}>
            <Rocket className="w-5 h-5 text-[#5469d4]" /> Conexiones Públicas
          </h3>
          <p className={`text-[14px] ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Enlaces y herramientas públicas para tus pacientes.</p>

          <div className="flex items-center justify-between p-4 rounded-xl border border-dashed border-gray-200 dark:border-gray-700">
            <div>
              <div className={`text-[14px] font-bold ${isDarkMode ? 'text-white' : 'text-[#1a1f36]'}`}>Reservas online</div>
              <div className="text-[12px] text-gray-400">Permite solicitar una cita desde la web. <span className="text-[#008477] font-medium">/book/{String(configData.slug ?? 'tu-slug')}</span></div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={Boolean(configData.publicBookingEnabled)}
              aria-label={configData.publicBookingEnabled ? "Desactivar las solicitudes de reserva online" : "Reservas online desactivadas mientras se completa el horario semanal"}
              disabled={!configData.publicBookingEnabled}
              onClick={() => updateClinicConfig({ publicBookingEnabled: false })}
              className={`w-12 h-6 rounded-full transition-colors relative ${configData.publicBookingEnabled ? 'bg-[#008477]' : 'bg-gray-300'} ${!configData.publicBookingEnabled ? 'cursor-not-allowed opacity-70' : 'cursor-pointer'}`}
            >
              <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${configData.publicBookingEnabled ? 'left-7' : 'left-1'}`} />
            </button>
          </div>

          <p className="text-xs leading-5 text-amber-700 dark:text-amber-300">La activación está bloqueada en esta versión: falta configurar horarios semanales, festivos y disponibilidad por profesional. Si ya estaba activa, puedes desactivarla aquí.</p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <a href={window.location.origin + '/whatsapp-demo?slug=' + String(configData.slug || localStorage.getItem('active_tenant_id') || '')} target="_blank" rel="noreferrer" className="p-4 border rounded-xl hover:border-[#25D366] transition-all flex flex-col gap-2 bg-gray-50 dark:bg-gray-800 dark:border-gray-700">
              <div className="font-bold text-[#25D366] flex items-center gap-2"><Phone className="w-4 h-4"/> Demostración de recepción</div>
              <div className={`text-[12px] ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Demo interna: no conecta con WhatsApp Business, no envía mensajes y no reserva citas.</div>
            </a>
          </div>
        </div>

        {/* Integrations status */}
        <div className={`rounded-[12px] border p-8 transition-colors ${isDarkMode ? 'bg-[#1e293b] border-[#334155]' : 'bg-white border-[#e3e8ee]'}`}>
          <h3 className={`text-[17px] font-bold mb-2 flex items-center gap-2 ${isDarkMode ? 'text-white' : 'text-[#1a1f36]'}`}>
            <Brain className="w-5 h-5 text-[#5469d4]" /> Integraciones y automatizaciones
          </h3>
          <p className={`text-[13px] mb-5 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
            Consulta qué funciones están disponibles realmente. No actives servicios que todavía no estén conectados.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className={`rounded-xl border p-4 ${isDarkMode ? 'border-emerald-900 bg-emerald-950/20' : 'border-emerald-200 bg-emerald-50'}`}>
              <div className="text-sm font-semibold text-emerald-700 dark:text-emerald-300">Demo de recepción disponible</div>
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">Simulación interna basada en reglas. No es un asistente de IA conectado.</p>
            </div>
            <div className={`rounded-xl border p-4 ${isDarkMode ? 'border-amber-900 bg-amber-950/20' : 'border-amber-200 bg-amber-50'}`}>
              <div className="text-sm font-semibold text-amber-700 dark:text-amber-300">WhatsApp Business · No conectado</div>
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">No se envían ni reciben mensajes reales.</p>
            </div>
            <div className={`rounded-xl border p-4 ${isDarkMode ? 'border-amber-900 bg-amber-950/20' : 'border-amber-200 bg-amber-50'}`}>
              <div className="text-sm font-semibold text-amber-700 dark:text-amber-300">IA generativa · No conectada</div>
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">No se generan notas, resúmenes ni recomendaciones clínicas.</p>
            </div>
            <div className={`rounded-xl border p-4 ${isDarkMode ? 'border-amber-900 bg-amber-950/20' : 'border-amber-200 bg-amber-50'}`}>
              <div className="text-sm font-semibold text-amber-700 dark:text-amber-300">Recordatorios por correo · Requieren SMTP</div>
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">El trabajador horario está preparado; necesita credenciales SMTP válidas y despliegue para activarse. No envía WhatsApp.</p>
            </div>
          </div>
        </div>

        {/* Plan & Billing */}
        <div className={`rounded-[12px] border p-8 transition-colors ${isDarkMode ? 'bg-[#1e293b] border-[#334155]' : 'bg-white border-[#e3e8ee]'}`}>
          <h3 className={`text-[17px] font-bold mb-6 flex items-center gap-2 ${isDarkMode ? 'text-white' : 'text-[#1a1f36]'}`}>
            <Package className="w-5 h-5 text-amber-500" /> Plan y Suscripción
          </h3>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-500">
                <Rocket className="w-6 h-6" />
              </div>
              <div>
                <div className={`text-[15px] font-bold ${isDarkMode ? 'text-white' : 'text-[#1a1f36]'}`}>Plan {String(configData.plan ?? 'sin asignar')}</div>
                <div className="text-[12px] text-gray-400">
                  {configData.subscriptionStatus === 'trialing' && configData.trialEndsAt
                    ? `Periodo de prueba hasta el ${new Date(configData.trialEndsAt).toLocaleDateString('es-ES')}`
                    : configData.subscriptionStatus
                      ? `Estado de suscripción: ${String(configData.subscriptionStatus)}`
                      : 'Consulta aquí el estado de tu suscripción.'}
                </div>
              </div>
            </div>
            <button 
              onClick={() => { setBillingError(''); setShowPlanModal(true); }}
              className="px-4 py-2 bg-[#5469d4] text-white rounded-lg text-[13px] font-bold hover:opacity-90 transition-all"
            >
              Mejorar Plan
            </button>
          </div>
        </div>

        {/* Plan Upgrade Modal */}
        {showPlanModal && (
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm"
            onClick={() => {
              if (!planLoading) {
                setShowPlanModal(false);
                setBillingError('');
              }
            }}
          >
            <div className={`relative w-full max-w-lg rounded-[16px] border shadow-2xl p-8 transition-colors ${isDarkMode ? 'bg-[#1e293b] border-[#334155]' : 'bg-white border-[#e3e8ee]'}`} onClick={(e) => e.stopPropagation()}>
              <button onClick={() => { setShowPlanModal(false); setBillingError(''); }} className="absolute top-4 right-4 p-1 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
                <X className="w-5 h-5 text-gray-400" />
              </button>
              <h3 className={`text-[20px] font-bold mb-2 ${isDarkMode ? 'text-white' : 'text-[#1a1f36]'}`}>Cambiar de Plan</h3>
              <p className="text-[13px] text-gray-400 mb-6">Elige el plan que mejor se adapte a tu clínica.</p>

              <div className="flex items-center justify-center gap-2 bg-gray-100 rounded-xl p-1 mb-6 w-fit mx-auto">
                <button
                  onClick={() => setPlanBilling('monthly')}
                  className={`px-5 py-2 rounded-lg text-sm font-semibold transition-all ${planBilling === 'monthly' ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500 hover:text-gray-700'}`}
                >
                  Mensual
                </button>
                <button
                  onClick={() => setPlanBilling('yearly')}
                  className={`px-5 py-2 rounded-lg text-sm font-semibold transition-all ${planBilling === 'yearly' ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500 hover:text-gray-700'}`}
                >
                  Anual <span className="text-emerald-600 text-xs ml-1 font-normal">-20%</span>
                </button>
              </div>

              {billingError && (
                <div role="alert" className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
                  {billingError}
                </div>
              )}

              <div className="space-y-3">
                {PLANS.map((plan) => (
                  <button
                    key={plan.key}
                    disabled={planLoading || plan.key === configData.plan}
                    onClick={() => handleUpgradePlan(plan.key)}
                    className={`w-full text-left p-4 rounded-[12px] border transition-all relative ${plan.key === configData.plan ? 'opacity-50 cursor-not-allowed border-gray-200 dark:border-gray-600' : plan.popular ? 'border-[#5469d4] bg-[#5469d4]/5 hover:bg-[#5469d4]/10' : 'border-gray-200 dark:border-gray-600 hover:border-[#5469d4] dark:hover:border-[#5469d4]'}`}
                  >
                    {plan.popular && <span className="absolute -top-2.5 right-4 px-2.5 py-0.5 bg-[#5469d4] text-white text-[10px] font-bold rounded-full">MÁS POPULAR</span>}
                    <div className="flex items-center justify-between">
                      <div>
                        <div className={`text-[15px] font-bold ${isDarkMode ? 'text-white' : 'text-[#1a1f36]'}`}>{plan.name}</div>
                        <div className="text-[12px] text-gray-400 mt-1">{plan.features.join(' · ')}</div>
                      </div>
                      <div className="text-right">
                        <div className={`text-[18px] font-bold ${isDarkMode ? 'text-white' : 'text-[#1a1f36]'}`}>{planBilling === 'yearly' ? plan.priceYearly : plan.price}</div>
                        <div className="text-[11px] text-gray-400">/mes</div>
                      </div>
                    </div>
                    {plan.key === configData.plan && (
                      <div className="mt-2 flex items-center gap-1 text-[12px] text-green-600 font-medium">
                        <Check className="w-3.5 h-3.5" /> Plan actual
                      </div>
                    )}
                  </button>
                ))}
              </div>
              {planLoading && (
                <div className="flex items-center justify-center gap-2 mt-4 text-[13px] text-gray-400">
                  <Loader2 className="w-4 h-4 animate-spin" /> Redirigiendo a pago seguro...
                </div>
              )}
            </div>
          </div>
        )}

        {/* Privacidad y gestión de datos */}
        <div className={`rounded-[12px] border p-8 transition-colors ${isDarkMode ? 'bg-[#1e293b] border-[#334155]' : 'bg-white border-[#e3e8ee]'}`}>
          <h3 className={`text-[17px] font-bold mb-2 flex items-center gap-2 ${isDarkMode ? 'text-white' : 'text-[#1a1f36]'}`}>
            <Download className="w-5 h-5 text-purple-500" /> Privacidad y tus datos
          </h3>
          <p className={`text-[13px] leading-6 mb-5 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
            Puedes descargar los datos personales asociados a tu cuenta. Antes de eliminarla, ten en cuenta que debes transferir la propiedad de cualquier clínica de la que seas el único propietario para conservar sus datos.
          </p>
          <div className="flex flex-wrap gap-3">
            <button
              onClick={async () => {
                setExporting(true);
                try {
                  const response = await apiFetch('/api/gdpr/export', {
                    method: 'POST',
                    credentials: 'include',
                    headers: { 'Content-Type': 'application/json', ...apiHeaders() },
                  });
                  if (!response.ok) {
                    const error = await response.json().catch(() => ({}));
                    throw new Error(error.error || 'No se pudieron exportar los datos.');
                  }
                  const data = await response.json();
                  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
                  const url = URL.createObjectURL(blob);
                  const link = document.createElement('a');
                  link.href = url;
                  link.download = 'nexora-datos-personales.json';
                  document.body.appendChild(link);
                  link.click();
                  link.remove();
                  URL.revokeObjectURL(url);
                } catch (error) {
                  alert(error instanceof Error ? error.message : 'Error al exportar los datos.');
                } finally {
                  setExporting(false);
                }
              }}
              disabled={exporting || deletingAccount}
              className="px-5 py-2.5 bg-purple-600 text-white rounded-lg text-[13px] font-medium hover:bg-purple-700 transition-colors disabled:opacity-50 flex items-center gap-2"
            >
              {exporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
              {exporting ? 'Preparando exportación...' : 'Exportar mis datos'}
            </button>
            <button
              onClick={() => setShowDeleteConfirm(true)}
              disabled={exporting || deletingAccount}
              className="px-5 py-2.5 bg-red-600 text-white rounded-lg text-[13px] font-medium hover:bg-red-700 transition-colors disabled:opacity-50 flex items-center gap-2"
            >
              <Trash2 className="w-4 h-4" /> Eliminar mi cuenta
            </button>
          </div>
          {showDeleteConfirm && (
            <div className={`mt-5 p-4 rounded-xl border ${isDarkMode ? 'bg-red-950/30 border-red-900' : 'bg-red-50 border-red-200'}`}>
              <p className={`text-[13px] font-semibold mb-2 ${isDarkMode ? 'text-red-200' : 'text-red-800'}`}>
                Esta acción es irreversible. Si eres el único propietario de una clínica, solicita a Nexora la transferencia de propiedad antes de eliminar tu cuenta. La eliminación de tu cuenta no debe borrar los datos de una clínica compartida.
              </p>
              <p className={`text-[12px] mb-3 ${isDarkMode ? 'text-red-300/80' : 'text-red-700'}`}>
                Confirma con tu contraseña. Las cuentas que utilizan únicamente Google deben solicitar la eliminación mediante el canal de privacidad de Nexora.
              </p>
              <input
                type="password"
                autoComplete="current-password"
                placeholder="Contraseña de tu cuenta"
                value={deletePassword}
                onChange={(event) => setDeletePassword(event.target.value)}
                className="w-full max-w-sm px-4 py-2 rounded-lg border border-red-300 text-[14px] outline-none mb-3 dark:bg-slate-900 dark:text-white dark:border-red-900"
              />
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={async () => {
                    setDeletingAccount(true);
                    try {
                      const response = await apiFetch('/api/gdpr/delete', {
                        method: 'POST',
                        credentials: 'include',
                        headers: { 'Content-Type': 'application/json', ...apiHeaders() },
                        body: JSON.stringify({ password: deletePassword }),
                      });
                      const data = await response.json().catch(() => ({}));
                      if (!response.ok) throw new Error(data.error || 'No se pudo eliminar la cuenta.');
                      localStorage.clear();
                      window.location.href = '/';
                    } catch (error) {
                      alert(error instanceof Error ? error.message : 'Error al eliminar la cuenta.');
                    } finally {
                      setDeletingAccount(false);
                    }
                  }}
                  disabled={deletingAccount || !deletePassword}
                  className="px-4 py-2 bg-red-600 text-white rounded-lg text-[13px] font-medium hover:bg-red-700 disabled:opacity-50 flex items-center gap-2"
                >
                  {deletingAccount && <Loader2 className="w-4 h-4 animate-spin" />}
                  Confirmar eliminación
                </button>
                <button
                  onClick={() => { setShowDeleteConfirm(false); setDeletePassword(''); }}
                  disabled={deletingAccount}
                  className="px-4 py-2 bg-white text-slate-700 rounded-lg text-[13px] font-medium ring-1 ring-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:ring-slate-700"
                >
                  Cancelar
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
