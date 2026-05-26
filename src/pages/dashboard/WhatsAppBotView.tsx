import { useState } from 'react';
import { Phone, Info, Rocket, Check, Loader2 } from 'lucide-react';
import { apiHeaders } from '../../services/api';
import type { ClinicConfig } from './types';

interface Props {
  isDarkMode: boolean;
  clinicConfig: ClinicConfig;
}

export default function WhatsAppBotView({ isDarkMode, clinicConfig }: Props) {
  const [instructions, setInstructions] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  async function handleSave() {
    setSaving(true);
    setSaved(false);
    try {
      await fetch('/api/tenant', {
        method: 'POST',
        headers: apiHeaders(),
        body: JSON.stringify({ whatsappInstructions: instructions }),
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch {
      setSaving(false);
    } finally {
      setSaving(false);
    }
  }

  const card = `${isDarkMode ? 'bg-[#1e293b] border-[#334155]' : 'bg-white border-[#e3e8ee]'} rounded-[12px] border p-8 transition-colors`;
  const text = `${isDarkMode ? 'text-white' : 'text-[#1a1f36]'}`;

  return (
    <div className="px-4 sm:px-6 lg:px-8 xl:px-12 pb-24 mt-8 transition-colors">
      <div className="mb-8">
        <h1 className={`text-[24px] font-bold tracking-tight flex items-center gap-2 ${text}`}>
          <Phone className="w-6 h-6 text-[#25D366]" /> Gestión WhatsApp AI Bot
        </h1>
        <p className={`text-[14px] mt-1 ${isDarkMode ? 'text-gray-400' : 'text-[#4f566b]'}`}>Configura tu asistente automático para agendar citas por WhatsApp.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className={card}>
            <div className="flex items-center justify-between mb-6">
              <h3 className={`text-[17px] font-bold flex items-center gap-2 ${text}`}>Estado del Bot</h3>
              <span className="px-3 py-1 bg-green-100 text-green-700 text-xs font-bold rounded-full">ACTIVO</span>
            </div>
            <div className="p-4 bg-blue-50 dark:bg-blue-900/10 border border-blue-100 dark:border-blue-800 rounded-xl">
              <p className="text-sm font-bold text-blue-800 dark:text-blue-300 mb-1 flex items-center gap-2">
                <Info className="w-4 h-4" /> ¿Cómo funciona?
              </p>
              <p className="text-xs text-blue-700 dark:text-blue-400">
                Cuando un paciente escribe a tu número de WhatsApp, Nexora AI entiende si quiere una cita y le ofrece los huecos libres según tu calendario de "Agenda".
              </p>
            </div>
          </div>

          <div className={card}>
            <h3 className={`text-[17px] font-bold mb-4 ${text}`}>Instrucciones de Personalización</h3>
            <p className="text-sm text-gray-500 mb-4">Instrucciones extra para que el bot sepa cómo responder a ciertas preguntas.</p>
            <textarea
              value={instructions}
              onChange={e => setInstructions(e.target.value)}
              className={`w-full p-4 border rounded-xl text-sm outline-none ${isDarkMode ? 'bg-[#0f172a] border-slate-700 text-white' : 'bg-gray-50 border-gray-200'}`}
              placeholder="Ej. Si preguntan por seguros, diles que solo trabajamos con Sanitas y Mapfre..."
              rows={4}
            />
            <button
              onClick={handleSave}
              disabled={saving}
              className="mt-4 inline-flex items-center gap-2 px-6 py-2 bg-[#25D366] text-white rounded-xl font-bold hover:brightness-90 transition-all disabled:opacity-60"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : saved ? <Check className="w-4 h-4" /> : null}
              {saving ? 'Guardando...' : saved ? 'Guardado' : 'Guardar Instrucciones'}
            </button>
          </div>
        </div>

        <div className="bg-gradient-to-br from-[#075e54] to-[#128c7e] p-6 rounded-[20px] text-white shadow-xl shadow-green-900/10">
          <h4 className="font-bold mb-2 flex items-center gap-2"><Rocket className="w-5 h-5" /> Pruébalo ahora</h4>
          <p className="text-xs opacity-90 mb-6">Demo interactiva para simular ser un paciente escribiéndole a tu clínica.</p>
          <button
            onClick={() => window.open(`/whatsapp-demo?slug=${clinicConfig.slug || 'demo'}`)}
            className="w-full py-3 bg-white text-[#075e54] rounded-xl font-bold hover:bg-gray-100 transition-colors flex items-center justify-center gap-2"
          >
            <Phone className="w-4 h-4" /> Abrir Chat Demo
          </button>
        </div>
      </div>
    </div>
  );
}
