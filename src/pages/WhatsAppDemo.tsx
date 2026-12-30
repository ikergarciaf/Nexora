import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Phone, CheckCheck, Send, ArrowLeft, MoreVertical } from 'lucide-react';
import { api } from '../services/httpClient';

interface ClinicInfo {
  id: string;
  name?: string;
  specialty?: string;
  logoUrl?: string;
  slug?: string;
}

interface DemoMessage {
  id: string;
  text: string;
  isMe: boolean;
  time: string;
}

export default function WhatsAppDemo() {
  const [searchParams] = useSearchParams();
  const slug = searchParams.get('slug') || '';
  const [clinic, setClinic] = useState<ClinicInfo | null>(null);
  const [messages, setMessages] = useState<DemoMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [isConfigured, setIsConfigured] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingClinic, setLoadingClinic] = useState(true);
  const [error, setError] = useState('');
  const endOfMessagesRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    const loadClinic = async () => {
      if (!slug) {
        setError('Abre esta demostración desde el panel de una clínica.');
        setLoadingClinic(false);
        return;
      }
      try {
        const data = await api.get<ClinicInfo>('/api/tenant/config');
        if (cancelled) return;
        if (data.slug !== slug && data.id !== slug) {
          setError('La clínica seleccionada no coincide con la sesión actual. Vuelve al panel y abre la demo desde allí.');
          return;
        }
        setClinic(data);
      } catch {
        if (!cancelled) setError('No se pudo cargar la clínica. Inicia sesión y vuelve a abrir la demostración desde su panel.');
      } finally {
        if (!cancelled) setLoadingClinic(false);
      }
    };
    void loadClinic();
    return () => { cancelled = true; };
  }, [slug]);

  useEffect(() => {
    endOfMessagesRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleStart = (event: FormEvent) => {
    event.preventDefault();
    if (!clinic) return;
    setIsConfigured(true);
    setMessages([{
      id: 'welcome',
      text: `¡Hola! Soy el asistente virtual de demostración de ${clinic.name || 'la clínica'}. Puedo mostrarte cómo sería una conversación de recepción. Esta demo no confirma citas ni envía mensajes.`,
      isMe: false,
      time: new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }),
    }]);
  };

  const handleSendMessage = async (event: FormEvent) => {
    event.preventDefault();
    const message = inputText.trim();
    if (!message || !clinic || loading) return;

    const sent: DemoMessage = {
      id: `user-${Date.now()}`,
      text: message,
      isMe: true,
      time: new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }),
    };
    setMessages((previous) => [...previous, sent]);
    setInputText('');
    setLoading(true);

    try {
      const result = await api.post<{ response?: string; action?: string }>('/api/ai-receptionist/interpret', {
        message,
        tenantId: clinic.id,
      });
      const reply = result.response || 'Esta demostración no ha podido generar una respuesta.';
      const safeReply = result.action === 'show_slots'
        ? `${reply}\n\nRecuerda: son horarios orientativos de la demo. No se crea ni se confirma ninguna cita.`
        : reply;
      setMessages((previous) => [...previous, {
        id: `bot-${Date.now()}`,
        text: safeReply,
        isMe: false,
        time: new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }),
      }]);
    } catch {
      setMessages((previous) => [...previous, {
        id: `error-${Date.now()}`,
        text: 'No se pudo completar la simulación. Comprueba la conexión e inténtalo de nuevo.',
        isMe: false,
        time: new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }),
      }]);
    } finally {
      setLoading(false);
    }
  };

  if (loadingClinic || error || !clinic) {
    return (
      <div className="min-h-screen bg-slate-100 p-6 flex items-center justify-center">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xl">
          <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-teal-700"><Phone className="h-7 w-7" /></div>
          <h1 className="text-xl font-semibold text-slate-950">Demostración de recepción</h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">{loadingClinic ? 'Cargando la configuración de la clínica…' : error}</p>
          {!loadingClinic && <button onClick={() => window.location.assign('/dashboard')} className="mt-6 rounded-xl bg-slate-950 px-5 py-3 text-sm font-semibold text-white hover:bg-teal-700">Volver al panel</button>}
        </div>
      </div>
    );
  }

  if (!isConfigured) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
        <form onSubmit={handleStart} className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xl">
          <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-teal-50 text-teal-700"><Phone className="h-8 w-8" /></div>
          <span className="rounded-full bg-amber-50 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-amber-800">Simulación · No conectado</span>
          <h1 className="mt-4 text-2xl font-semibold text-slate-950">Demo de recepción</h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">Prueba una conversación de ejemplo para {clinic.name || 'tu clínica'}. No se utiliza el teléfono de ningún paciente ni se envían mensajes reales.</p>
          <button type="submit" className="mt-7 w-full rounded-xl bg-teal-700 py-3 text-sm font-semibold text-white transition hover:bg-teal-800">Iniciar simulación</button>
          <button type="button" onClick={() => window.location.assign('/dashboard')} className="mt-3 w-full rounded-xl border border-slate-200 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50">Volver al panel</button>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 sm:p-4 flex items-center justify-center font-sans relative">
      <div className="w-full sm:max-w-md h-[100dvh] sm:h-[800px] bg-[#efeae2] sm:rounded-2xl shadow-2xl flex flex-col overflow-hidden relative">
        <div className="bg-[#075e54] text-white px-4 py-3 flex items-center justify-between shadow-md">
          <div className="flex items-center gap-3">
            <button onClick={() => setIsConfigured(false)} className="sm:hidden" aria-label="Volver"><ArrowLeft size={24} /></button>
            <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center overflow-hidden">
              {clinic.logoUrl ? <img src={clinic.logoUrl} alt="" className="h-full w-full object-cover" /> : <Phone size={20} className="text-white" />}
            </div>
            <div>
              <h2 className="font-semibold text-[15px] leading-tight">{clinic.name}</h2>
              <p className="text-[11px] text-white/80 leading-tight">Simulación de conversación</p>
            </div>
          </div>
          <MoreVertical size={20} aria-hidden="true" />
        </div>

        <div className="bg-amber-50 px-4 py-2 text-center text-[11px] leading-relaxed text-amber-900">
          Demo interna de Nexora. No es WhatsApp real, no envía mensajes y no reserva ni confirma citas.
        </div>

        <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-2 bg-[#efeae2]">
          {messages.map((msg) => (
            <div key={msg.id} className={`flex ${msg.isMe ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[85%] px-3 py-2 rounded-lg relative shadow-sm text-[14px] whitespace-pre-line ${msg.isMe ? 'bg-[#d9fdd3] rounded-tr-none text-gray-800' : 'bg-white rounded-tl-none text-gray-800'}`}>
                <p>{msg.text}</p>
                <div className="flex items-center justify-end gap-1 mt-1">
                  <span className="text-[10px] text-gray-500">{msg.time}</span>
                  {msg.isMe && <CheckCheck size={14} className="text-sky-600" />}
                </div>
              </div>
            </div>
          ))}
          {loading && <div className="self-start rounded-lg bg-white px-4 py-3 text-xs text-slate-500 shadow-sm">Preparando respuesta de demostración…</div>}
          <div ref={endOfMessagesRef} />
        </div>

        <form onSubmit={handleSendMessage} className="flex items-center gap-2 bg-[#f0f2f5] p-3">
          <input
            type="text"
            value={inputText}
            onChange={(event) => setInputText(event.target.value)}
            placeholder="Escribe un mensaje de prueba…"
            className="min-w-0 flex-1 rounded-full border-0 bg-white px-4 py-3 text-sm text-slate-800 outline-none focus:ring-2 focus:ring-teal-600"
            disabled={loading}
            aria-label="Mensaje de demostración"
          />
          <button type="submit" disabled={!inputText.trim() || loading} aria-label="Enviar mensaje de prueba" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-teal-700 text-white transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50">
            <Send size={18} />
          </button>
        </form>
      </div>
    </div>
  );
}
