import { Info, Phone, Rocket } from 'lucide-react';
import type { ClinicConfig } from './types';

interface Props {
  isDarkMode: boolean;
  clinicConfig: ClinicConfig;
}

export default function WhatsAppBotView({ isDarkMode, clinicConfig }: Props) {
  const card = `${isDarkMode ? 'bg-[#1e293b] border-[#334155]' : 'bg-white border-[#e3e8ee]'} rounded-[12px] border p-8 transition-colors`;
  const text = isDarkMode ? 'text-white' : 'text-[#1a1f36]';

  return (
    <div className="px-4 sm:px-6 lg:px-8 xl:px-12 pb-24 mt-8 transition-colors">
      <div className="mb-8">
        <h1 className={`text-[24px] font-bold tracking-tight flex items-center gap-2 ${text}`}>
          <Phone className="w-6 h-6 text-[#25D366]" /> Recepción por WhatsApp
        </h1>
        <p className={`text-[14px] mt-1 ${isDarkMode ? 'text-gray-400' : 'text-[#4f566b]'}`}>
          Consulta la demostración del asistente y el estado de la conexión de tu clínica.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className={`${card} lg:col-span-2`}>
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <h2 className={`text-[17px] font-bold ${text}`}>Conexión de WhatsApp</h2>
            <span className="px-3 py-1 bg-amber-100 text-amber-800 text-xs font-bold rounded-full">
              NO CONECTADO
            </span>
          </div>

          <div className="p-4 bg-blue-50 dark:bg-blue-900/10 border border-blue-100 dark:border-blue-800 rounded-xl">
            <p className="text-sm font-bold text-blue-800 dark:text-blue-300 mb-1 flex items-center gap-2">
              <Info className="w-4 h-4" /> Antes de activarlo
            </p>
            <p className="text-xs leading-relaxed text-blue-700 dark:text-blue-400">
              La vista de prueba permite simular una conversación dentro de Nexora. Todavía no conecta
              mensajes reales de WhatsApp Business ni envía respuestas a pacientes. Para activar ese
              servicio hacen falta una cuenta de WhatsApp Business Platform, credenciales verificadas
              y configurar el webhook de la clínica.
            </p>
          </div>

          <div className="mt-6 space-y-3">
            <h3 className={`text-sm font-semibold ${text}`}>Estado de la puesta en marcha</h3>
            <div className="flex items-center justify-between text-sm gap-4">
              <span className={isDarkMode ? 'text-gray-300' : 'text-gray-600'}>Demostración interna</span>
              <span className="text-emerald-600 font-medium">Disponible</span>
            </div>
            <div className="flex items-center justify-between text-sm gap-4">
              <span className={isDarkMode ? 'text-gray-300' : 'text-gray-600'}>Número de WhatsApp conectado</span>
              <span className="text-amber-600 font-medium">Pendiente</span>
            </div>
            <div className="flex items-center justify-between text-sm gap-4">
              <span className={isDarkMode ? 'text-gray-300' : 'text-gray-600'}>Recepción automática de mensajes</span>
              <span className="text-amber-600 font-medium">Pendiente</span>
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-[#075e54] to-[#128c7e] p-6 rounded-[20px] text-white shadow-xl shadow-green-900/10">
          <h2 className="font-bold mb-2 flex items-center gap-2">
            <Rocket className="w-5 h-5" /> Probar demostración
          </h2>
          <p className="text-xs opacity-90 mb-6">
            Simula la experiencia de un paciente y revisa el flujo de conversación de {clinicConfig.name || 'tu clínica'}.
            Esta prueba no envía mensajes reales.
          </p>
          <button
            type="button"
            onClick={() => window.open(`/whatsapp-demo?slug=${encodeURIComponent(clinicConfig.slug || 'demo')}`, '_blank', 'noopener,noreferrer')}
            className="w-full py-3 bg-white text-[#075e54] rounded-xl font-bold hover:bg-gray-100 transition-colors flex items-center justify-center gap-2"
          >
            <Phone className="w-4 h-4" /> Abrir Chat Demo
          </button>
        </div>
      </div>
    </div>
  );
}
