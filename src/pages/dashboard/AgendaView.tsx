import React, { useEffect, useState } from 'react';
import { Grid, Plus, Search, CheckCircle2, MoreHorizontal, Pencil, Trash2, X } from 'lucide-react';
import { useDashboardData, createAppointmentApi, updateAppointmentApi, deleteAppointmentApi, Appointment } from '../../hooks/useDashboardData';
import { DashboardViewProps, type ClinicConfig } from './types';
import { useStaffData } from '../../hooks/useStaffData';

interface AppointmentData {
  id: string;
  patientName: string;
  patientId: string;
  durationMinutes: number;
  patient?: { id: string; fullName: string; email?: string; phone?: string };
  treatment?: { id: string; name: string; duration?: number; price?: number };
  type: string;
  startTime: string;
  date?: string;
  endTime?: string;
  room: string;
  status: string;
  doctorId?: string | null;
  roomId?: string | null;
  aiAlert?: boolean;
  aiScore?: number;
  aiAlertReason?: string | null;
}

function getSafeTimeZone(value: unknown): string {
  if (typeof value !== 'string') return 'Europe/Madrid';
  try {
    new Intl.DateTimeFormat('es-ES', { timeZone: value });
    return value;
  } catch {
    return 'Europe/Madrid';
  }
}

function getClinicDateTimeInputs(value: string, timeZone: string) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date(value));
  const part = (type: string) => parts.find(item => item.type === type)?.value || '';
  return {
    date: `${part('year')}-${part('month')}-${part('day')}`,
    time: `${part('hour')}:${part('minute')}`,
  };
}

function parseClinicDateTime(dateValue: string, timeValue: string, timeZone: string): Date {
  const [year, month, day] = dateValue.split('-').map(Number);
  const [hour, minute] = timeValue.split(':').map(Number);
  const localAsUtc = Date.UTC(year, month - 1, day, hour, minute);

  const getOffset = (instant: number) => {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
    }).formatToParts(new Date(instant));
    const part = (type: string) => Number(parts.find(item => item.type === type)?.value || 0);
    const representedAsUtc = Date.UTC(part('year'), part('month') - 1, part('day'), part('hour'), part('minute'), part('second'));
    return representedAsUtc - instant;
  };

  let utc = localAsUtc - getOffset(localAsUtc);
  utc = localAsUtc - getOffset(utc);
  return new Date(utc);
}

function formatClinicDateTime(value: string, timeZone: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('es-ES', { dateStyle: 'short', timeStyle: 'short', timeZone }).format(date);
}

interface AgendaViewProps extends DashboardViewProps {
  clinicConfig: ClinicConfig;
}

const APPOINTMENT_STATUS_LABELS: Record<string, string> = {
  SCHEDULED: 'Programada',
  CONFIRMED: 'Confirmada',
  IN_PROGRESS: 'En curso',
  COMPLETED: 'Completada',
  CANCELLED: 'Cancelada',
  NO_SHOW: 'No asistió',
};

interface PatientBasic {
  id: string;
  fullName: string;
}

interface EditAppointmentForm {
  id: string;
  patientId: string;
  durationMinutes: number;
  date: string;
  time: string;
  status: string;
  doctorId: string;
  roomId: string;
}

export default function AgendaView({ isDarkMode, clinicConfig }: AgendaViewProps) {
  const timeZone = getSafeTimeZone(clinicConfig.timezone);
  const { appointments, patients, refreshData } = useDashboardData();
  const { users, rooms, refreshStaffData } = useStaffData();

  useEffect(() => {
    refreshStaffData();
  }, [refreshStaffData]);

  const [isAddAppointmentModalOpen, setIsAddAppointmentModalOpen] = useState(false);
  const [newAppointmentForm, setNewAppointmentForm] = useState({ patientId: '', date: '', time: '', durationMinutes: 30, doctorId: '', roomId: '' });
  const [isSubmittingAppointment, setIsSubmittingAppointment] = useState(false);

  const [isEditAppointmentModalOpen, setIsEditAppointmentModalOpen] = useState(false);
  const [editingAppointment, setEditingAppointment] = useState<EditAppointmentForm | null>(null);

  const [copiedStates, setCopiedStates] = useState<{ [key: string]: boolean }>({});
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const handleCopyLink = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedStates(prev => ({ ...prev, [key]: true }));
      setTimeout(() => {
        setCopiedStates(prev => ({ ...prev, [key]: false }));
      }, 3000);
    } catch (err) {
      setErrorMessage('Error al copiar al portapapeles');
      console.error('Error al copiar', err);
    }
  };

  const handleAddAppointmentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAppointmentForm.patientId || !newAppointmentForm.date || !newAppointmentForm.time) return;
    setIsSubmittingAppointment(true);
    setErrorMessage('');
    try {
      const startDateTime = parseClinicDateTime(newAppointmentForm.date, newAppointmentForm.time, timeZone);
      await createAppointmentApi({
        patientId: newAppointmentForm.patientId,
        doctorId: newAppointmentForm.doctorId || undefined,
        startTime: startDateTime.toISOString(),
        durationMinutes: newAppointmentForm.durationMinutes,
        roomId: newAppointmentForm.roomId || undefined
      });
      await refreshData();
      setNewAppointmentForm({ patientId: '', date: '', time: '', durationMinutes: 30, doctorId: '', roomId: '' });
      setIsAddAppointmentModalOpen(false);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'No se pudo crear la cita. Inténtalo de nuevo.');
    } finally {
      setIsSubmittingAppointment(false);
    }
  };

  const handleEditAppointmentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAppointment || !editingAppointment.patientId) return;
    setIsSubmittingAppointment(true);
    setErrorMessage('');
    try {
      const updateData: Record<string, unknown> = {
        patientId: editingAppointment.patientId,
        durationMinutes: editingAppointment.durationMinutes,
        status: editingAppointment.status,
        doctorId: editingAppointment.doctorId || null,
        roomId: editingAppointment.roomId || null
      };
      if (editingAppointment.date && editingAppointment.time) {
        const startDateTime = parseClinicDateTime(editingAppointment.date, editingAppointment.time, timeZone);
        updateData.startTime = startDateTime.toISOString();
      }
      await updateAppointmentApi(editingAppointment.id, updateData as Partial<Appointment>);
      await refreshData();
      setIsEditAppointmentModalOpen(false);
      setEditingAppointment(null);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'No se pudo actualizar la cita. Inténtalo de nuevo.');
    } finally {
      setIsSubmittingAppointment(false);
    }
  };

  const handleDeleteAppointment = async (id: string) => {
    if (!window.confirm('¿Seguro que quieres eliminar esta cita? Esta acción no se puede deshacer.')) return;
    setErrorMessage('');
    try {
      await deleteAppointmentApi(id);
      await refreshData();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'No se pudo eliminar la cita. Inténtalo de nuevo.');
    }
  };

  return (
    <div className="px-4 sm:px-6 lg:px-8 xl:px-12  pb-24 mt-8">
      {errorMessage && (
        <div className={`mb-4 px-4 py-2 rounded-lg text-sm font-medium ${isDarkMode ? 'bg-red-900/30 text-red-400 border border-red-800' : 'bg-red-50 text-red-700 border border-red-200'}`}>
          {errorMessage}
          <button onClick={() => setErrorMessage('')} className="ml-2 font-bold">&times;</button>
        </div>
      )}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <h1 className={`text-[24px] font-bold tracking-tight ${isDarkMode ? 'text-white' : 'text-[#1a1f36]'}`}>Agenda de Citas</h1>
        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              const tenantSlug = localStorage.getItem('tenant_slug') || 'demo-clinic';
              const url = `${window.location.origin}/book/${tenantSlug}`;
              handleCopyLink(url, 'agenda-link');
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 border rounded-[4px] font-semibold text-[13px] transition-colors shadow-sm ${copiedStates['agenda-link'] ? 'bg-green-50 border-green-200 text-green-700 dark:bg-green-900/30 dark:border-green-800/50 dark:text-green-400' : isDarkMode ? 'bg-[#1e293b] border-[#334155] text-white hover:bg-[#334155]' : 'bg-white border-[#e3e8ee] text-[#1a1f36] hover:bg-[#f6f9fc]'}`}
          >
            {copiedStates['agenda-link'] ? <CheckCircle2 className="w-4 h-4" /> : <Plus className="w-4 h-4 rotate-45" />}
            {copiedStates['agenda-link'] ? '¡Copiado!' : 'Compartir Link Cliente'}
          </button>
          <button
            onClick={() => setIsAddAppointmentModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-[#5469d4] text-white rounded-[4px] font-semibold text-[13px] hover:opacity-90 transition-opacity shadow-sm"
          >
            <Plus className="w-4 h-4" /> Nueva Cita Int.
          </button>
        </div>
      </div>

      <div className={`border rounded-[8px] overflow-hidden shadow-sm transition-colors ${isDarkMode ? 'bg-[#1e293b] border-[#334155]' : 'bg-white border-[#e3e8ee]'}`}>
        <div className={`flex items-center gap-3 px-4 py-3 border-b relative text-[13px] font-medium transition-colors focus-within:border-[#5469d4] focus-within:ring-1 focus-within:ring-[#5469d4] ${isDarkMode ? 'bg-[#0f172a] border-[#334155]' : 'bg-[#f6f9fc] border-[#e3e8ee]'}`}>
          <Search className="w-4 h-4 text-[#8792a2]" />
          <input
            type="text"
            placeholder="Filtrar citas por paciente o servicio..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className={`bg-transparent border-none outline-none w-full placeholder:text-[#8792a2] ${isDarkMode ? 'text-white' : 'text-[#1a1f36]'}`}
          />
        </div>

        <div className="overflow-x-auto min-h-[400px]">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className={`border-b transition-colors ${isDarkMode ? 'border-[#334155] bg-[#0f172a]' : 'border-[#e3e8ee] bg-white'}`}>
                <th className={`px-4 py-3 text-[12px] font-bold uppercase tracking-wider ${isDarkMode ? 'text-gray-400' : 'text-[#1a1f36]'}`}>Fecha / Hora</th>
                <th className={`px-4 py-3 text-[12px] font-bold uppercase tracking-wider ${isDarkMode ? 'text-gray-400' : 'text-[#1a1f36]'}`}>Paciente</th>
                <th className={`px-4 py-3 text-[12px] font-bold uppercase tracking-wider ${isDarkMode ? 'text-gray-400' : 'text-[#1a1f36]'}`}>Servicio</th>
                <th className={`px-4 py-3 text-[12px] font-bold uppercase tracking-wider ${isDarkMode ? 'text-gray-400' : 'text-[#1a1f36]'}`}>Estado</th>
                <th className="px-4 py-3 text-[12px] font-semibold uppercase tracking-wider text-right"></th>
              </tr>
            </thead>
            <tbody className={`divide-y transition-colors ${isDarkMode ? 'divide-[#334155]' : 'divide-[#e3e8ee]'}`}>
              {(searchTerm
                ? appointments.filter((apt: AppointmentData) =>
                    (apt.patientName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                    (apt.type || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                    (apt.status || '').toLowerCase().includes(searchTerm.toLowerCase())
                  )
                : appointments
              ).length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-16 text-center">
                    <div className="flex flex-col items-center justify-center">
                      <Grid className="w-8 h-8 text-[#8792a2] mb-3" />
                      <h3 className={`text-[14px] font-medium mb-1 ${isDarkMode ? 'text-white' : 'text-[#1a1f36]'}`}>No hay citas todavía</h3>
                      <p className={`text-[13px] mb-4 ${isDarkMode ? 'text-gray-400' : 'text-[#4f566b]'}`}>Empieza agendando tu primera cita.</p>
                      <button
                        onClick={() => setIsAddAppointmentModalOpen(true)}
                        className="text-[#5469d4] font-semibold text-[13px] hover:underline dark:text-[#a5b4fc]"
                      >
                        Añadir cita
                      </button>
                    </div>
                  </td>
                </tr>
              ) : (
                (searchTerm
                  ? appointments.filter((apt: AppointmentData) =>
                      (apt.patientName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                      (apt.type || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                      (apt.status || '').toLowerCase().includes(searchTerm.toLowerCase())
                    )
                  : appointments
                ).map((apt: AppointmentData) => (
                  <tr key={apt.id} className={`transition-colors cursor-pointer group ${isDarkMode ? 'hover:bg-[#334155]' : 'hover:bg-[#f6f9fc]'}`}>
                    <td className="px-4 py-3">
                      <div className="flex flex-col">
                        <span className={`text-[13px] font-medium ${isDarkMode ? 'text-white' : 'text-[#1a1f36]'}`}>{apt.date}</span>
                        <span className={`text-[12px] ${isDarkMode ? 'text-gray-400' : 'text-[#4f566b]'}`}>{formatClinicDateTime(apt.startTime, timeZone)}</span>
                      </div>
                    </td>
                    <td className={`px-4 py-3 text-[13px] font-medium ${isDarkMode ? 'text-white' : 'text-[#1a1f36]'}`}>
                      {apt.patientName}
                    </td>
                    <td className={`px-4 py-3 text-[13px] ${isDarkMode ? 'text-gray-400' : 'text-[#4f566b]'}`}>
                      {apt.type}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-2">
                        {apt.aiAlert && (
                          <span title={apt.aiAlertReason || 'Posible conflicto de horario detectado'} className={`inline-flex items-center rounded-full px-2 py-1 text-[10px] font-semibold ${isDarkMode ? 'bg-red-900/30 text-red-300' : 'bg-red-50 text-red-700'}`}>
                            Conflicto
                          </span>
                        )}
                        <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                          apt.status === 'SCHEDULED' ? (isDarkMode ? 'bg-amber-900/30 text-amber-300' : 'bg-amber-50 text-amber-800') :
                          apt.status === 'CONFIRMED' ? (isDarkMode ? 'bg-blue-900/30 text-blue-300' : 'bg-blue-50 text-blue-800') :
                          apt.status === 'IN_PROGRESS' ? (isDarkMode ? 'bg-green-900/30 text-green-300' : 'bg-green-50 text-green-800') :
                          apt.status === 'COMPLETED' ? (isDarkMode ? 'bg-slate-700 text-slate-200' : 'bg-slate-100 text-slate-700') :
                          apt.status === 'CANCELLED' ? (isDarkMode ? 'bg-red-900/30 text-red-300' : 'bg-red-50 text-red-700') :
                          (isDarkMode ? 'bg-orange-900/30 text-orange-300' : 'bg-orange-50 text-orange-800')
                        }`}>
                          {APPOINTMENT_STATUS_LABELS[apt.status] || 'Programada'}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right relative">
                      <div className="relative action-menu-container flex justify-end">
                        <button onClick={(e) => { e.stopPropagation(); setActiveDropdown(activeDropdown === `apt-${apt.id}` ? null : `apt-${apt.id}`); }} className={`p-1.5 rounded-[4px] opacity-0 group-hover:opacity-100 transition-all ${isDarkMode ? 'text-[#8792a2] hover:text-white hover:bg-[#334155]' : 'text-[#8792a2] hover:text-[#1a1f36] hover:bg-[#e3e8ee]'}`}>
                          <MoreHorizontal className="w-4 h-4" />
                        </button>
                        {activeDropdown === `apt-${apt.id}` && (
                          <div className={`absolute right-8 top-0 w-32 border rounded-[6px] shadow-[0_4px_12px_rgba(0,0,0,0.1)] py-1 z-50 animate-in fade-in zoom-in-95 duration-100 ${isDarkMode ? 'bg-[#1e293b] border-[#334155]' : 'bg-white border-[#e3e8ee]'}`}>
                            <button onClick={(e) => {
                              e.stopPropagation();
                              setActiveDropdown(null);
                              const { date: dateStr, time: timeStr } = getClinicDateTimeInputs(apt.startTime, timeZone);
                              setEditingAppointment({
                                id: apt.id,
                                patientId: apt.patientId,
                                durationMinutes: apt.durationMinutes || 30,
                                date: dateStr,
                                time: timeStr,
                                status: apt.status,
                                doctorId: apt.doctorId || '',
                                roomId: apt.roomId || '',
                              });
                              setIsEditAppointmentModalOpen(true);
                            }} className={`w-full text-left px-3 py-1.5 text-[13px] flex items-center gap-2 transition-colors ${isDarkMode ? 'text-gray-300 hover:text-white hover:bg-[#334155]' : 'text-[#4f566b] hover:text-[#1a1f36] hover:bg-[#f6f9fc]'}`}>
                              <Pencil className="w-3.5 h-3.5" /> Editar
                            </button>
                            <button onClick={(e) => { e.stopPropagation(); setActiveDropdown(null); handleDeleteAppointment(apt.id); }} className={`w-full text-left px-3 py-1.5 text-[13px] text-[#e53935] flex items-center gap-2 transition-colors ${isDarkMode ? 'hover:bg-red-900/20' : 'hover:bg-[#ffebee]'}`}>
                              <Trash2 className="w-3.5 h-3.5" /> Eliminar
                            </button>
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className={`px-4 py-3 border-t transition-colors text-[12px] ${isDarkMode ? 'bg-[#0f172a] border-[#334155] text-gray-500' : 'bg-[#f6f9fc] border-[#e3e8ee] text-[#4f566b]'}`}>
          <span>Mostrando {(searchTerm
            ? appointments.filter((apt: AppointmentData) =>
                (apt.patientName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                (apt.type || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                (apt.status || '').toLowerCase().includes(searchTerm.toLowerCase())
              )
            : appointments
          ).length} resultados</span>
        </div>
      </div>

      {isEditAppointmentModalOpen && editingAppointment && (
        <div className="fixed inset-0 bg-[#1a1f36]/40 z-[200] flex items-center justify-center p-4">
          <div className="bg-white rounded-[8px] shadow-lg w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-[#e3e8ee] flex items-center justify-between">
              <h3 className="text-[16px] font-bold text-[#1a1f36]">Editar cita</h3>
              <button onClick={() => setIsEditAppointmentModalOpen(false)} className="text-[#8792a2] hover:text-[#1a1f36]">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleEditAppointmentSubmit} className="p-6">
              <div className="space-y-4">
                <div>
                  <label className="block text-[13px] font-medium text-[#1a1f36] mb-1.5">Paciente/Cliente</label>
                  <select
                    required
                    value={editingAppointment.patientId}
                    onChange={(e) => setEditingAppointment({...editingAppointment, patientId: e.target.value})}
                    className="w-full px-3 py-2 border border-[#e3e8ee] rounded-[4px] text-[13px] text-[#1a1f36] focus:border-[#5469d4] focus:ring-1 focus:ring-[#5469d4] outline-none shadow-sm transition-all"
                  >
                    <option value="" disabled>Selecciona un paciente</option>
                    {patients.map((p: PatientBasic) => (
                      <option key={p.id} value={p.id}>{p.fullName}</option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[13px] font-medium text-[#1a1f36] mb-1.5">Fecha</label>
                    <input
                      type="date"
                      required
                      value={editingAppointment.date}
                      onChange={(e) => setEditingAppointment({...editingAppointment, date: e.target.value})}
                      className="w-full px-3 py-2 border border-[#e3e8ee] rounded-[4px] text-[13px] text-[#1a1f36] focus:border-[#5469d4] focus:ring-1 focus:ring-[#5469d4] outline-none shadow-sm transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-[13px] font-medium text-[#1a1f36] mb-1.5">Hora</label>
                    <input
                      type="time"
                      required
                      value={editingAppointment.time}
                      onChange={(e) => setEditingAppointment({...editingAppointment, time: e.target.value})}
                      className="w-full px-3 py-2 border border-[#e3e8ee] rounded-[4px] text-[13px] text-[#1a1f36] focus:border-[#5469d4] focus:ring-1 focus:ring-[#5469d4] outline-none shadow-sm transition-all"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[13px] font-medium text-[#1a1f36] mb-1.5">Estado</label>
                  <select
                    value={editingAppointment.status}
                    onChange={(e) => setEditingAppointment({...editingAppointment, status: e.target.value})}
                    className="w-full px-3 py-2 border border-[#e3e8ee] rounded-[4px] text-[13px] text-[#1a1f36] focus:border-[#5469d4] focus:ring-1 focus:ring-[#5469d4] outline-none shadow-sm transition-all"
                  >
                    <option value="SCHEDULED">Programada</option>
                    <option value="CONFIRMED">Confirmada</option>
                    <option value="IN_PROGRESS">En curso</option>
                    <option value="COMPLETED">Completada</option>
                    <option value="CANCELLED">Cancelada</option>
                    <option value="NO_SHOW">No asistió</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[13px] font-medium text-[#1a1f36] mb-1.5">Profesional asignado</label>
                    <select value={editingAppointment.doctorId} onChange={(e) => setEditingAppointment({...editingAppointment, doctorId: e.target.value})} className="w-full px-3 py-2 border border-[#e3e8ee] rounded-[4px] bg-white text-[13px] text-[#1a1f36] focus:border-[#008477] focus:ring-1 focus:ring-[#008477] outline-none">
                      <option value="">Sin asignar</option>
                      {users.map(user => <option key={user.id} value={user.id}>{user.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[13px] font-medium text-[#1a1f36] mb-1.5">Sala</label>
                    <select value={editingAppointment.roomId} onChange={(e) => setEditingAppointment({...editingAppointment, roomId: e.target.value})} className="w-full px-3 py-2 border border-[#e3e8ee] rounded-[4px] bg-white text-[13px] text-[#1a1f36] focus:border-[#008477] focus:ring-1 focus:ring-[#008477] outline-none">
                      <option value="">Sin sala asignada</option>
                      {rooms.map(room => <option key={room.id} value={room.id}>{room.name}</option>)}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-[13px] font-medium text-[#1a1f36] mb-1.5">Duración (minutos)</label>
                  <select
                    value={editingAppointment.durationMinutes}
                    onChange={(e) => setEditingAppointment({...editingAppointment, durationMinutes: parseInt(e.target.value)})}
                    className="w-full px-3 py-2 border border-[#e3e8ee] rounded-[4px] text-[13px] text-[#1a1f36] focus:border-[#5469d4] focus:ring-1 focus:ring-[#5469d4] outline-none shadow-sm transition-all"
                  >
                    <option value={15}>15 minutos</option>
                    <option value={30}>30 minutos</option>
                    <option value={45}>45 minutos</option>
                    <option value={60}>1 hora</option>
                    <option value={90}>1.5 horas</option>
                  </select>
                </div>
              </div>
              <div className="mt-8 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsEditAppointmentModalOpen(false)}
                  className="px-4 py-2 text-[13px] font-medium text-[#4f566b] hover:text-[#1a1f36] transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingAppointment}
                  className="px-4 py-2 bg-[#5469d4] text-white rounded-[4px] font-semibold text-[13px] hover:opacity-90 transition-opacity shadow-sm disabled:opacity-50"
                >
                  {isSubmittingAppointment ? 'Guardando...' : 'Guardar cita'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {isAddAppointmentModalOpen && (
        <div className="fixed inset-0 bg-[#1a1f36]/40 z-[200] flex items-center justify-center p-4">
          <div className="bg-white rounded-[8px] shadow-lg w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-[#e3e8ee] flex items-center justify-between">
              <h3 className="text-[16px] font-bold text-[#1a1f36]">Nueva cita</h3>
              <button onClick={() => setIsAddAppointmentModalOpen(false)} className="text-[#8792a2] hover:text-[#1a1f36]">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAddAppointmentSubmit} className="p-6">
              {patients.length === 0 ? (
                <div className="text-center py-6">
                  <p className="text-[14px] text-[#4f566b] mb-4">Debes dar de alta a un cliente/paciente antes de poder agendar una cita.</p>
                  <button
                    type="button"
                    onClick={() => {
                      setIsAddAppointmentModalOpen(false);
                    }}
                    className="text-[#5469d4] font-semibold text-[13px] hover:underline"
                  >
                    Crear mi primer cliente
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div>
                    <label className="block text-[13px] font-medium text-[#1a1f36] mb-1.5">Paciente/Cliente *</label>
                    <select
                      required
                      value={newAppointmentForm.patientId}
                      onChange={(e) => setNewAppointmentForm({...newAppointmentForm, patientId: e.target.value})}
                      className="w-full px-3 py-2 border border-[#e3e8ee] rounded-[4px] text-[13px] text-[#1a1f36] focus:border-[#5469d4] focus:ring-1 focus:ring-[#5469d4] outline-none shadow-sm transition-all"
                    >
                      <option value="" disabled>Selecciona un paciente</option>
                      {patients.map((p: PatientBasic) => (
                        <option key={p.id} value={p.id}>{p.fullName}</option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[13px] font-medium text-[#1a1f36] mb-1.5">Fecha *</label>
                      <input
                        type="date"
                        required
                        value={newAppointmentForm.date}
                        onChange={(e) => setNewAppointmentForm({...newAppointmentForm, date: e.target.value})}
                        className="w-full px-3 py-2 border border-[#e3e8ee] rounded-[4px] text-[13px] text-[#1a1f36] focus:border-[#5469d4] focus:ring-1 focus:ring-[#5469d4] outline-none shadow-sm transition-all"
                      />
                    </div>
                    <div>
                      <label className="block text-[13px] font-medium text-[#1a1f36] mb-1.5">Hora (24h) *</label>
                      <input
                        type="time"
                        required
                        value={newAppointmentForm.time}
                        onChange={(e) => setNewAppointmentForm({...newAppointmentForm, time: e.target.value})}
                        className="w-full px-3 py-2 border border-[#e3e8ee] rounded-[4px] text-[13px] text-[#1a1f36] focus:border-[#5469d4] focus:ring-1 focus:ring-[#5469d4] outline-none shadow-sm transition-all"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[13px] font-medium text-[#1a1f36] mb-1.5">Duración (minutos)</label>
                    <select
                      value={newAppointmentForm.durationMinutes}
                      onChange={(e) => setNewAppointmentForm({...newAppointmentForm, durationMinutes: parseInt(e.target.value)})}
                      className="w-full px-3 py-2 border border-[#e3e8ee] rounded-[4px] text-[13px] text-[#1a1f36] focus:border-[#5469d4] focus:ring-1 focus:ring-[#5469d4] outline-none shadow-sm transition-all"
                    >
                      <option value={15}>15 minutos</option>
                      <option value={30}>30 minutos</option>
                      <option value={45}>45 minutos</option>
                      <option value={60}>1 hora</option>
                      <option value={90}>1.5 horas</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[13px] font-medium text-[#1a1f36] mb-1.5">Profesional asignado</label>
                    <select
                      value={newAppointmentForm.doctorId}
                      onChange={(e) => setNewAppointmentForm({...newAppointmentForm, doctorId: e.target.value})}
                      className="w-full px-3 py-2 border border-[#e3e8ee] rounded-[4px] bg-white text-[13px] text-[#1a1f36] focus:border-[#008477] focus:ring-1 focus:ring-[#008477] outline-none shadow-sm transition-all"
                    >
                      <option value="">Sin asignar</option>
                      {users.map(user => <option key={user.id} value={user.id}>{user.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[13px] font-medium text-[#1a1f36] mb-1.5">Sala</label>
                    <select
                      value={newAppointmentForm.roomId}
                      onChange={(e) => setNewAppointmentForm({...newAppointmentForm, roomId: e.target.value})}
                      className="w-full px-3 py-2 border border-[#e3e8ee] rounded-[4px] bg-white text-[13px] text-[#1a1f36] focus:border-[#008477] focus:ring-1 focus:ring-[#008477] outline-none shadow-sm transition-all"
                    >
                      <option value="">Sin sala asignada</option>
                      {rooms.map(room => <option key={room.id} value={room.id}>{room.name}</option>)}
                    </select>
                  </div>
                </div>
              )}
              <div className="mt-8 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsAddAppointmentModalOpen(false)}
                  className="px-4 py-2 text-[13px] font-medium text-[#4f566b] hover:text-[#1a1f36] transition-colors"
                >
                  Cancelar
                </button>
                {patients.length > 0 && (
                  <button
                    type="submit"
                    disabled={isSubmittingAppointment}
                    className="px-4 py-2 bg-[#5469d4] text-white rounded-[4px] font-semibold text-[13px] hover:opacity-90 transition-opacity shadow-sm disabled:opacity-50"
                  >
                    {isSubmittingAppointment ? 'Guardando...' : 'Confirmar Cita'}
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
