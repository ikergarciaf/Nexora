import { useState, useEffect } from 'react';
import { useParams, Link, useSearchParams } from 'react-router-dom';
import { Calendar, Clock, ChevronLeft, XCircle, Loader2, Phone, Mail, Repeat } from 'lucide-react';

export default function PatientPortal() {
  const { slug, patientId } = useParams<{ slug: string; patientId: string }>();
  const [searchParams] = useSearchParams();
  const portalToken = searchParams.get('token') || '';
  interface PortalData { patient: { fullName: string; email?: string; phone?: string }; clinicName: string; timezone: string; upcomingAppointments: AppointmentData[]; pastAppointments: AppointmentData[]; }
  interface AppointmentData { id: string; startTime: string; status: string; }
  const [data, setData] = useState<PortalData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [cancelling, setCancelling] = useState<string | null>(null);
  const [rescheduling, setRescheduling] = useState<string | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [rescheduleTime, setRescheduleTime] = useState('');
  const [resubmitting, setResubmitting] = useState(false);
  const [rescheduleError, setRescheduleError] = useState('');

  useEffect(() => {
    if (!slug || !patientId) return;
    setLoading(true);
    fetch(`/api/public/${slug}/portal/${patientId}?token=${encodeURIComponent(portalToken)}`)
      .then(r => r.json())
      .then(d => { if (d.error) setError(d.error); else setData(d); })
      .catch(() => setError('Error al cargar portal'))
      .finally(() => setLoading(false));
  }, [slug, patientId, portalToken]);

  const handleCancel = async (appointmentId: string) => {
    if (!confirm('¿Estás seguro de cancelar esta cita?')) return;
    setCancelling(appointmentId);
    try {
      const res = await fetch(`/api/public/${slug}/portal/${patientId}/cancel`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ appointmentId, token: portalToken }),
      });
      if (res.ok) {
        setData((prev: PortalData | null) => prev ? ({
          ...prev,
          upcomingAppointments: prev.upcomingAppointments.filter(a => a.id !== appointmentId),
        }) : prev);
      } else {
        const result = await res.json().catch(() => ({}));
        setActionError(result.error || 'No se pudo cancelar la cita.');
      }
    } catch {
      setActionError('No se pudo conectar para cancelar la cita.');
    } finally {
      setCancelling(null);
    }
  };

  const openReschedule = (apt: AppointmentData) => {
    const timeZone = data?.timezone || 'Europe/Madrid';
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    }).formatToParts(new Date(apt.startTime));
    const values = Object.fromEntries(parts.map(part => [part.type, part.value]));
    setRescheduleDate(`${values.year}-${values.month}-${values.day}`);
    setRescheduleTime(`${values.hour}:${values.minute}`);
    setRescheduling(apt.id);
    setRescheduleError('');
  };

  const handleReschedule = async () => {
    if (!rescheduleDate || !rescheduleTime) { setRescheduleError('Selecciona una fecha y hora'); return; }
    setResubmitting(true);
    setRescheduleError('');
    try {
      const [year, month, day] = rescheduleDate.split('-').map(Number);
      const [hour, minute] = rescheduleTime.split(':').map(Number);
      const target = Date.UTC(year, month - 1, day, hour, minute);
      let utcGuess = target;
      const timeZone = data?.timezone || 'Europe/Madrid';
      for (let attempt = 0; attempt < 4; attempt++) {
        const local = new Intl.DateTimeFormat('en-US', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(utcGuess));
        const values = Object.fromEntries(local.map(part => [part.type, part.value]));
        const represented = Date.UTC(Number(values.year), Number(values.month) - 1, Number(values.day), Number(values.hour), Number(values.minute));
        const difference = target - represented;
        if (difference === 0) break;
        utcGuess += difference;
      }
      const newStartTime = new Date(utcGuess).toISOString();
      const res = await fetch(`/api/public/${slug}/portal/${patientId}/reschedule`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ appointmentId: rescheduling, newStartTime, token: portalToken }),
      });
      if (!res.ok) { const err = await res.json(); setRescheduleError(err.error || 'Error al reprogramar'); return; }
      const updated = await res.json();
      setData((prev: PortalData | null) => prev ? ({
        ...prev,
        upcomingAppointments: prev.upcomingAppointments.map(a =>
          a.id === rescheduling ? { ...a, startTime: newStartTime } : a
        ),
      }) : prev);
      setRescheduling(null);
    } catch { setRescheduleError('Error de conexión'); }
    finally { setResubmitting(false); }
  };

  const formatDate = (d: string) => new Date(d).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: data?.timezone || 'Europe/Madrid' });
  const formatTime = (d: string) => new Date(d).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', timeZone: data?.timezone || 'Europe/Madrid' });

  if (!slug || !patientId) {
    return <div className="min-h-screen flex items-center justify-center text-gray-500">Enlace inválido</div>;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#f6f9fc] to-[#e8f4f8]">
      <div className="max-w-2xl mx-auto p-4 md:p-8">
        <Link to="/" className="inline-flex items-center gap-2 text-[#008477] font-medium text-sm mb-6 hover:underline">
          <ChevronLeft className="w-4 h-4" /> Nexora
        </Link>

        {loading ? (
          <div className="flex items-center justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-[#008477]" /></div>
        ) : error ? (
          <div className="bg-red-50 text-red-600 p-6 rounded-xl text-center">{error}</div>
        ) : data && (
          <div className="space-y-6">
            <div className="bg-white rounded-2xl shadow-sm p-6">
              <h2 className="text-xl font-bold text-gray-700 mb-1">Hola, {data.patient.fullName}</h2>
              <p className="text-sm text-gray-400">{data.clinicName}</p>
            </div>

            <div className="bg-white rounded-2xl shadow-sm p-6">
              {actionError && <div className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{actionError}</div>}
              <h3 className="font-bold text-gray-700 mb-4 flex items-center gap-2"><Calendar className="w-4 h-4 text-[#008477]" /> Próximas citas</h3>
              {data.upcomingAppointments.length === 0 ? (
                <p className="text-gray-400 text-sm">No tienes citas próximas</p>
              ) : (
                <div className="space-y-3">
                  {data.upcomingAppointments.map((apt: any) => (
                    <div key={apt.id} className="flex flex-col sm:flex-row sm:items-center justify-between p-4 border border-gray-100 rounded-xl gap-2">
                      <div>
                        <p className="font-semibold text-gray-700">{formatDate(apt.startTime)}</p>
                        <p className="text-sm text-gray-400 flex items-center gap-1"><Clock className="w-3.5 h-3.5" />{formatTime(apt.startTime)}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => openReschedule(apt)}
                          disabled={cancelling === apt.id}
                          className="flex items-center gap-1 text-sm text-[#008477] hover:text-[#006b5f] font-medium"
                        >
                          <Repeat className="w-4 h-4" />
                          Reprogramar
                        </button>
                        <button
                          onClick={() => handleCancel(apt.id)}
                          disabled={cancelling === apt.id}
                          className="flex items-center gap-1 text-sm text-red-500 hover:text-red-700 font-medium"
                        >
                          {cancelling === apt.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <XCircle className="w-4 h-4" />}
                          Cancelar
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white rounded-2xl shadow-sm p-6">
              <h3 className="font-bold text-gray-700 mb-4 flex items-center gap-2"><Clock className="w-4 h-4 text-gray-400" /> Historial de citas</h3>
              {data.pastAppointments.length === 0 ? (
                <p className="text-gray-400 text-sm">No hay citas pasadas</p>
              ) : (
                <div className="space-y-2">
                  {data.pastAppointments.map((apt: any) => (
                    <div key={apt.id} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                      <div>
                        <p className="text-sm text-gray-600">{formatDate(apt.startTime)}</p>
                        <p className="text-xs text-gray-400">{formatTime(apt.startTime)}</p>
                      </div>
                      <span className={`text-xs font-medium px-2 py-1 rounded-full ${apt.status === 'SCHEDULED' ? 'bg-yellow-100 text-yellow-700' : apt.status === 'COMPLETED' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`}>
                        {apt.status === 'SCHEDULED' ? 'Programada' : apt.status === 'COMPLETED' ? 'Completada' : apt.status === 'CANCELLED' ? 'Cancelada' : apt.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white rounded-2xl shadow-sm p-6">
              <h3 className="font-bold text-gray-700 mb-3">Tus datos</h3>
              <div className="space-y-2 text-sm">
                {data.patient.email && <p className="flex items-center gap-2 text-gray-500"><Mail className="w-3.5 h-3.5" />{data.patient.email}</p>}
                {data.patient.phone && <p className="flex items-center gap-2 text-gray-500"><Phone className="w-3.5 h-3.5" />{data.patient.phone}</p>}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Reschedule Modal */}
      {rescheduling && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => setRescheduling(null)}>
          <div className="bg-white rounded-2xl shadow-xl max-w-sm w-full p-6" onClick={e => e.stopPropagation()}>
            <h3 className="text-lg font-bold text-gray-700 mb-4">Reprogramar cita</h3>
            {rescheduleError && <div className="mb-4 p-3 bg-red-50 text-red-600 rounded-lg text-sm">{rescheduleError}</div>}
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">Nueva fecha</label>
                <input type="date" value={rescheduleDate} onChange={e => setRescheduleDate(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg p-3 text-sm focus:ring-2 focus:ring-[#008477] focus:border-transparent outline-none" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">Nueva hora</label>
                <input type="time" value={rescheduleTime} onChange={e => setRescheduleTime(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg p-3 text-sm focus:ring-2 focus:ring-[#008477] focus:border-transparent outline-none" />
              </div>
              <div className="flex gap-3 pt-2">
                <button onClick={() => setRescheduling(null)} className="flex-1 py-3 border border-gray-300 rounded-lg text-gray-600 font-medium hover:bg-gray-50">Cancelar</button>
                <button onClick={handleReschedule} disabled={resubmitting} className="flex-1 bg-[#008477] text-white py-3 rounded-lg font-semibold hover:bg-[#006b5f] disabled:opacity-50">
                  {resubmitting ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : 'Confirmar'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
