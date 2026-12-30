import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Users, Plus, Search, Mail, Phone, MoreHorizontal, Pencil, Trash2, X, ChevronLeft, ChevronRight, Loader2 } from 'lucide-react';
import { createPatientApi, updatePatientApi, deletePatientApi } from '../../hooks/useDashboardData';
import { api } from '../../services/httpClient';
import type { DashboardViewProps } from './types';

interface PatientRow {
  id: string;
  fullName: string;
  email?: string;
  phone?: string;
  tags?: string;
  dob?: string;
  lastVisit?: string;
  createdAt?: string;
}

interface PaginatedResponse {
  data: PatientRow[];
  total: number;
  page: number;
  limit: number;
}

function patientTags(value?: string): string[] {
  if (!value) return [];
  try {
    const parsed: unknown = JSON.parse(value);
    if (Array.isArray(parsed)) return parsed.filter((tag): tag is string => typeof tag === 'string' && tag !== 'new');
  } catch {
    return [value];
  }
  return [];
}

export default function PatientsView({ isDarkMode, startCreating = false }: DashboardViewProps & { startCreating?: boolean }) {
  const [patients, setPatients] = useState<PatientRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [search, setSearch] = useState('');
  const [submittedSearch, setSubmittedSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const searchTimeout = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const requestSequence = useRef(0);

  const [isAddPatientModalOpen, setIsAddPatientModalOpen] = useState(startCreating);
  const [newPatientForm, setNewPatientForm] = useState({ fullName: '', email: '', phone: '' });
  const [isSubmittingPatient, setIsSubmittingPatient] = useState(false);
  const [isEditPatientModalOpen, setIsEditPatientModalOpen] = useState(false);
  const [editingPatient, setEditingPatient] = useState<PatientRow | null>(null);
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (!isAddPatientModalOpen && !isEditPatientModalOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || isSubmittingPatient) return;
      setIsAddPatientModalOpen(false);
      setIsEditPatientModalOpen(false);
      setEditingPatient(null);
      setErrorMessage('');
    };
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [isAddPatientModalOpen, isEditPatientModalOpen, isSubmittingPatient]);

  const totalPages = Math.ceil(total / limit);

  const fetchPatients = useCallback(async (p: number, s: string) => {
    const requestId = ++requestSequence.current;
    setLoading(true);
    setErrorMessage('');
    try {
      const params = new URLSearchParams({ page: String(p), limit: String(limit) });
      if (s) params.set('search', s);
      const json = await api.get<PaginatedResponse>(`/api/patients?${params}`);
      if (json && requestId === requestSequence.current) {
        setPatients(json.data);
        setTotal(json.total);
        setPage(json.page);
      }
    } catch (err) {
      if (requestId === requestSequence.current) {
        setErrorMessage(err instanceof Error ? err.message : 'Error al cargar pacientes');
      }
    } finally {
      if (requestId === requestSequence.current) setLoading(false);
    }
  }, [limit]);

  useEffect(() => {
    fetchPatients(page, submittedSearch);
  }, [page, submittedSearch, fetchPatients]);

  useEffect(() => () => {
    clearTimeout(searchTimeout.current);
    requestSequence.current++;
  }, []);

  const handleSearch = (val: string) => {
    setSearch(val);
    requestSequence.current++;
    setLoading(true);
    clearTimeout(searchTimeout.current);
    searchTimeout.current = setTimeout(() => {
      if (page === 1 && submittedSearch === val.trim()) {
        void fetchPatients(1, val.trim());
        return;
      }
      setPage(1);
      setSubmittedSearch(val.trim());
    }, 300);
  };

  const handleAddPatientSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPatientForm.fullName) return;
    setIsSubmittingPatient(true);
    setErrorMessage('');
    try {
      await createPatientApi(newPatientForm);
      clearTimeout(searchTimeout.current);
      if (page === 1 && submittedSearch === '') {
        await fetchPatients(1, '');
      } else {
        setPage(1);
        setSubmittedSearch('');
      }
      setSearch('');
      setNewPatientForm({ fullName: '', email: '', phone: '' });
      setIsAddPatientModalOpen(false);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'No se pudo crear el paciente. Inténtalo de nuevo.');
    } finally {
      setIsSubmittingPatient(false);
    }
  };

  const handleEditPatientSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPatient || !editingPatient.fullName) return;
    setIsSubmittingPatient(true);
    setErrorMessage('');
    try {
      await updatePatientApi(editingPatient.id, {
        fullName: editingPatient.fullName,
        email: editingPatient.email,
        phone: editingPatient.phone
      });
      await fetchPatients(page, submittedSearch);
      setIsEditPatientModalOpen(false);
      setEditingPatient(null);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'No se pudo actualizar el paciente. Inténtalo de nuevo.');
    } finally {
      setIsSubmittingPatient(false);
    }
  };

  const handleDeletePatient = async (id: string) => {
    if (!window.confirm('¿Seguro que quieres eliminar este paciente? Esta acción no se puede deshacer.')) return;
    setErrorMessage('');
    try {
      await deletePatientApi(id);
      await fetchPatients(page, submittedSearch);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'No se pudo eliminar el paciente. Inténtalo de nuevo.');
    }
  };


  return (
    <div className="px-4 sm:px-6 lg:px-8 xl:px-12  pb-24 mt-8">
      {errorMessage && !isAddPatientModalOpen && !isEditPatientModalOpen && (
        <div className={`mb-4 px-4 py-2 rounded-lg text-sm font-medium ${isDarkMode ? 'bg-red-900/30 text-red-400 border border-red-800' : 'bg-red-50 text-red-700 border border-red-200'}`}>
          {errorMessage}
          <button onClick={() => setErrorMessage('')} className="ml-2 font-bold">&times;</button>
        </div>
      )}
      <div className="nx-workspace-heading mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className={`text-2xl font-semibold tracking-tight ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>Pacientes</h1>
          <p className={`mt-1 text-sm ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>Consulta y gestiona los datos administrativos de contacto.</p>
        </div>
        <button 
          onClick={() => { setErrorMessage(''); setIsAddPatientModalOpen(true); }}
          className="flex min-h-11 items-center gap-1.5 px-4 py-2 bg-[#008477] text-white rounded-xl font-semibold text-sm hover:bg-[#006f65] transition-colors shadow-sm"
        >
          <Plus className="w-4 h-4" /> Añadir paciente
        </button>
      </div>

      <div className={`border rounded-2xl overflow-hidden shadow-sm transition-colors ${isDarkMode ? 'bg-[#1e293b] border-[#334155]' : 'bg-white border-[#e3e8ee]'}`}>
        <div className={`flex items-center gap-3 px-4 py-3 border-b relative text-[13px] font-medium transition-colors focus-within:border-[#5469d4] focus-within:ring-1 focus-within:ring-[#5469d4] ${isDarkMode ? 'bg-[#0f172a] border-[#334155]' : 'bg-[#f6f9fc] border-[#e3e8ee]'}`}>
          <Search className="w-4 h-4 text-[#8792a2]" />
          <input
            type="text"
            aria-label="Buscar pacientes por nombre, correo o teléfono"
            placeholder="Filtrar pacientes por nombre, email o teléfono..."
            value={search}
            onChange={(e) => handleSearch(e.target.value)}
            className={`bg-transparent border-none outline-none w-full placeholder:text-[#8792a2] ${isDarkMode ? 'text-white' : 'text-[#1a1f36]'}`}
          />
          {loading && <Loader2 className="w-4 h-4 animate-spin text-[#5469d4] ml-auto" />}
        </div>

        <div className="overflow-x-auto min-h-[400px]">
          {!loading && patients.length > 0 && <div className="divide-y divide-slate-200 dark:divide-slate-700 sm:hidden">
            {patients.map(patient => <article key={patient.id} className="space-y-2 p-4">
              <h2 className="font-semibold text-slate-900 dark:text-white">{patient.fullName}</h2>
              {patient.email && <a className="block break-all text-sm text-teal-700 dark:text-teal-300" href={`mailto:${patient.email}`}>{patient.email}</a>}
              {patient.phone && <a className="block text-sm text-teal-700 dark:text-teal-300" href={`tel:${patient.phone}`}>{patient.phone}</a>}
              {!patient.email && !patient.phone && <p className="text-sm text-slate-500">Sin contacto</p>}
              <div className="flex flex-wrap gap-2">
                {patientTags(patient.tags).map((tag, index) => <span key={index} className="rounded-full bg-slate-100 px-2 py-1 text-xs text-slate-700 dark:bg-slate-700 dark:text-slate-200">{tag}</span>)}
              </div>
              <div className="flex gap-4 pt-1 text-sm font-semibold">
                <button onClick={() => { setErrorMessage(''); setEditingPatient(patient); setIsEditPatientModalOpen(true); }} className="text-teal-700 dark:text-teal-300">Editar</button>
                <button onClick={() => void handleDeletePatient(patient.id)} className="text-red-700 dark:text-red-300">Eliminar</button>
              </div>
            </article>)}
          </div>}
          <table className={`w-full text-left border-collapse ${!loading && patients.length > 0 ? 'hidden sm:table' : ''}`}>
            <thead>
              <tr className={`border-b transition-colors ${isDarkMode ? 'border-[#334155] bg-[#0f172a]' : 'border-[#e3e8ee] bg-white'}`}>
                <th className={`px-4 py-3 text-[12px] font-bold uppercase tracking-wider ${isDarkMode ? 'text-gray-400' : 'text-[#1a1f36]'}`}>Nombre Completo</th>
                <th className={`px-4 py-3 text-[12px] font-bold uppercase tracking-wider ${isDarkMode ? 'text-gray-400' : 'text-[#1a1f36]'}`}>Contacto</th>
                <th className={`px-4 py-3 text-[12px] font-bold uppercase tracking-wider ${isDarkMode ? 'text-gray-400' : 'text-[#1a1f36]'}`}>Etiquetas</th>
                <th className="px-4 py-3 text-[12px] font-semibold uppercase tracking-wider text-right"></th>
              </tr>
            </thead>
            <tbody className={`divide-y transition-colors ${isDarkMode ? 'divide-[#334155]' : 'divide-[#e3e8ee]'}`}>
              {loading ? (
                <tr>
                  <td colSpan={4} className="px-4 py-16 text-center">
                    <Loader2 className="w-8 h-8 animate-spin text-[#5469d4] mx-auto" />
                  </td>
                </tr>
              ) : patients.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-16 text-center">
                    <div className="flex flex-col items-center justify-center">
                      <Users className="w-8 h-8 text-[#8792a2] mb-3" />
                      <h3 className={`text-[14px] font-medium mb-1 ${isDarkMode ? 'text-white' : 'text-[#1a1f36]'}`}>{submittedSearch ? 'No hay resultados' : 'No hay pacientes todavía'}</h3>
                      <p className={`text-[13px] mb-4 ${isDarkMode ? 'text-gray-400' : 'text-[#4f566b]'}`}>{submittedSearch ? 'Prueba con otro nombre, correo o teléfono.' : 'Empieza añadiendo tu primer paciente.'}</p>
                      <button 
                        onClick={() => submittedSearch ? handleSearch('') : setIsAddPatientModalOpen(true)}
                        className="text-[#5469d4] font-semibold text-[13px] hover:underline dark:text-[#a5b4fc]"
                      >
                        {submittedSearch ? 'Limpiar búsqueda' : 'Añadir paciente'}
                      </button>
                    </div>
                  </td>
                </tr>
              ) : (
                patients.map((patient) => (
                  <tr 
                    key={patient.id} 
                    className={`transition-colors group ${isDarkMode ? 'hover:bg-[#334155]' : 'hover:bg-[#f6f9fc]'}`}
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center text-[12px] font-bold transition-colors ${isDarkMode ? 'bg-[#0f172a] text-gray-300' : 'bg-[#e3e8ee] text-[#1a1f36]'}`}>
                          {patient.fullName?.charAt(0).toUpperCase()}
                        </div>
                        <span className={`text-[13px] font-medium ${isDarkMode ? 'text-white' : 'text-[#1a1f36]'}`}>{patient.fullName}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className={`flex flex-col text-[12px] ${isDarkMode ? 'text-gray-400' : 'text-[#4f566b]'}`}>
                        {patient.email && (
                          <a href={`mailto:${patient.email}`} className="flex items-center gap-1.5 hover:text-[#008477] transition-all cursor-pointer">
                            <Mail className="w-3 h-3" /> {patient.email}
                          </a>
                        )}
                        {patient.phone ? <span className="flex items-center gap-1.5 mt-0.5"><Phone className="w-3 h-3" /> {patient.phone}</span> : null}
                        {!patient.email && !patient.phone && <span className="text-[#8792a2]">Sin contacto</span>}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {patientTags(patient.tags).map((tag, index) => <span key={index} className={`inline-flex items-center px-1.5 py-0.5 rounded-[4px] text-[11px] font-bold ${isDarkMode ? 'bg-blue-900/30 text-blue-400' : 'bg-[#e3e8ee] text-[#4f566b]'}`}>{tag}</span>)}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right relative">
                      <div className="relative action-menu-container flex justify-end">
                        <button aria-label={`Acciones para ${patient.fullName}`} aria-expanded={activeDropdown === `patient-${patient.id}`} onClick={(e) => { e.stopPropagation(); setActiveDropdown(activeDropdown === `patient-${patient.id}` ? null : `patient-${patient.id}`); }} className={`p-1.5 rounded-[4px] transition-all ${isDarkMode ? 'text-[#8792a2] hover:text-white hover:bg-[#334155]' : 'text-[#8792a2] hover:text-[#1a1f36] hover:bg-[#e3e8ee]'}`}>
                          <MoreHorizontal className="w-4 h-4" />
                        </button>
                        {activeDropdown === `patient-${patient.id}` && (
                          <div className={`absolute right-8 top-0 w-32 border rounded-[6px] shadow-[0_4px_12px_rgba(0,0,0,0.1)] py-1 z-50 animate-in fade-in zoom-in-95 duration-100 ${isDarkMode ? 'bg-[#1e293b] border-[#334155]' : 'bg-white border-[#e3e8ee]'}`}>
                            <button onClick={(e) => { e.stopPropagation(); setActiveDropdown(null); setEditingPatient(patient); setIsEditPatientModalOpen(true); }} className={`w-full text-left px-3 py-1.5 text-[13px] flex items-center gap-2 transition-colors ${isDarkMode ? 'text-gray-300 hover:text-white hover:bg-[#334155]' : 'text-[#4f566b] hover:text-[#1a1f36] hover:bg-[#f6f9fc]'}`}>
                              <Pencil className="w-3.5 h-3.5" /> Editar
                            </button>
                            <button onClick={(e) => { e.stopPropagation(); setActiveDropdown(null); handleDeletePatient(patient.id); }} className={`w-full text-left px-3 py-1.5 text-[13px] text-[#e53935] flex items-center gap-2 transition-colors ${isDarkMode ? 'hover:bg-red-900/20' : 'hover:bg-[#ffebee]'}`}>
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

        <div className={`px-4 py-3 border-t transition-colors text-[12px] flex items-center justify-between ${isDarkMode ? 'bg-[#0f172a] border-[#334155] text-gray-500' : 'bg-[#f6f9fc] border-[#e3e8ee] text-[#4f566b]'}`}>
          <span>Mostrando {total} resultados (pág. {page} de {totalPages || 1})</span>
          <div className="flex items-center gap-2">
            <button
              aria-label="Página anterior"
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page <= 1 || loading}
              className={`p-1.5 rounded transition-colors disabled:opacity-30 ${isDarkMode ? 'hover:bg-[#334155]' : 'hover:bg-[#e3e8ee]'}`}
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="font-medium text-[13px]">{page}</span>
            <button
              aria-label="Página siguiente"
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages || loading}
              className={`p-1.5 rounded transition-colors disabled:opacity-30 ${isDarkMode ? 'hover:bg-[#334155]' : 'hover:bg-[#e3e8ee]'}`}
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Edit Patient Modal */}
      {isEditPatientModalOpen && editingPatient && (
        <div className="fixed inset-0 bg-[#1a1f36]/40 z-[200] flex items-center justify-center p-4">
          <div role="dialog" aria-modal="true" aria-labelledby="edit-patient-title" className="bg-white rounded-xl shadow-lg w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-[#e3e8ee] flex items-center justify-between">
              <h3 id="edit-patient-title" className="text-[16px] font-bold text-[#1a1f36]">Editar paciente</h3>
              <button type="button" aria-label="Cerrar formulario" onClick={() => { setIsEditPatientModalOpen(false); setEditingPatient(null); setErrorMessage(''); }} className="text-[#8792a2] hover:text-[#1a1f36]">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleEditPatientSubmit} className="p-6">
              {errorMessage && <p role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{errorMessage}</p>}
              <div className="space-y-4">
                <div>
                  <label htmlFor="edit-patient-name" className="block text-[13px] font-medium text-[#1a1f36] mb-1.5">Nombre completo *</label>
                  <input 
                    id="edit-patient-name"
                    autoFocus
                    type="text" 
                    required
                    value={editingPatient.fullName}
                    onChange={(e) => setEditingPatient({...editingPatient, fullName: e.target.value})}
                    className="w-full px-3 py-2 border border-[#e3e8ee] rounded-[4px] text-[13px] text-[#1a1f36] focus:border-[#5469d4] focus:ring-1 focus:ring-[#5469d4] outline-none shadow-sm transition-all"
                  />
                </div>
                <div>
                  <label htmlFor="edit-patient-email" className="block text-[13px] font-medium text-[#1a1f36] mb-1.5">Correo electrónico</label>
                  <input 
                    id="edit-patient-email"
                    type="email" 
                    value={editingPatient.email}
                    onChange={(e) => setEditingPatient({...editingPatient, email: e.target.value})}
                    className="w-full px-3 py-2 border border-[#e3e8ee] rounded-[4px] text-[13px] text-[#1a1f36] focus:border-[#5469d4] focus:ring-1 focus:ring-[#5469d4] outline-none shadow-sm transition-all"
                  />
                </div>
                <div>
                  <label htmlFor="edit-patient-phone" className="block text-[13px] font-medium text-[#1a1f36] mb-1.5">Teléfono</label>
                  <input 
                    id="edit-patient-phone"
                    type="tel" 
                    value={editingPatient.phone || ''}
                    onChange={(e) => setEditingPatient({...editingPatient, phone: e.target.value})}
                    className="w-full px-3 py-2 border border-[#e3e8ee] rounded-[4px] text-[13px] text-[#1a1f36] focus:border-[#5469d4] focus:ring-1 focus:ring-[#5469d4] outline-none shadow-sm transition-all"
                  />
                </div>
              </div>
              <div className="mt-8 flex items-center justify-end gap-3">
                <button 
                  type="button" 
                  onClick={() => { setIsEditPatientModalOpen(false); setEditingPatient(null); setErrorMessage(''); }}
                  className="px-4 py-2 text-[13px] font-medium text-[#4f566b] hover:text-[#1a1f36] transition-colors"
                >
                  Cancelar
                </button>
                <button 
                  type="submit" 
                  disabled={isSubmittingPatient}
                  className="px-4 py-2 bg-[#5469d4] text-white rounded-[4px] font-semibold text-[13px] hover:opacity-90 transition-opacity shadow-sm disabled:opacity-50"
                >
                  {isSubmittingPatient ? 'Guardando...' : 'Guardar cambios'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Patient Modal */}
      {isAddPatientModalOpen && (
        <div className="fixed inset-0 bg-[#1a1f36]/40 z-[200] flex items-center justify-center p-4">
          <div role="dialog" aria-modal="true" aria-labelledby="add-patient-title" className="bg-white rounded-xl shadow-lg w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-[#e3e8ee] flex items-center justify-between">
              <h3 id="add-patient-title" className="text-[16px] font-bold text-[#1a1f36]">Añadir paciente</h3>
              <button type="button" aria-label="Cerrar formulario" onClick={() => { setIsAddPatientModalOpen(false); setErrorMessage(''); }} className="text-[#8792a2] hover:text-[#1a1f36]">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAddPatientSubmit} className="p-6">
              {errorMessage && <p role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{errorMessage}</p>}
              <div className="space-y-4">
                <div>
                  <label htmlFor="new-patient-name" className="block text-[13px] font-medium text-[#1a1f36] mb-1.5">Nombre completo *</label>
                  <input 
                    id="new-patient-name"
                    autoFocus
                    type="text" 
                    required
                    value={newPatientForm.fullName}
                    onChange={(e) => setNewPatientForm({...newPatientForm, fullName: e.target.value})}
                    className="w-full px-3 py-2 border border-[#e3e8ee] rounded-[4px] text-[13px] text-[#1a1f36] focus:border-[#5469d4] focus:ring-1 focus:ring-[#5469d4] outline-none shadow-sm transition-all"
                    placeholder="Ej. Jane Doe"
                  />
                </div>
                <div>
                  <label htmlFor="new-patient-email" className="block text-[13px] font-medium text-[#1a1f36] mb-1.5">Correo electrónico</label>
                  <input 
                    id="new-patient-email"
                    type="email" 
                    value={newPatientForm.email}
                    onChange={(e) => setNewPatientForm({...newPatientForm, email: e.target.value})}
                    className="w-full px-3 py-2 border border-[#e3e8ee] rounded-[4px] text-[13px] text-[#1a1f36] focus:border-[#5469d4] focus:ring-1 focus:ring-[#5469d4] outline-none shadow-sm transition-all"
                    placeholder="Ej. jane@example.com"
                  />
                </div>
                <div>
                  <label htmlFor="new-patient-phone" className="block text-[13px] font-medium text-[#1a1f36] mb-1.5">Teléfono</label>
                  <input 
                    id="new-patient-phone"
                    type="tel" 
                    value={newPatientForm.phone}
                    onChange={(e) => setNewPatientForm({...newPatientForm, phone: e.target.value})}
                    className="w-full px-3 py-2 border border-[#e3e8ee] rounded-[4px] text-[13px] text-[#1a1f36] focus:border-[#5469d4] focus:ring-1 focus:ring-[#5469d4] outline-none shadow-sm transition-all"
                    placeholder="+34 600..."
                  />
                </div>
              </div>
              <div className="mt-8 flex items-center justify-end gap-3">
                <button 
                  type="button" 
                  onClick={() => { setIsAddPatientModalOpen(false); setErrorMessage(''); }}
                  className="px-4 py-2 text-[13px] font-medium text-[#4f566b] hover:text-[#1a1f36] transition-colors"
                >
                  Cancelar
                </button>
                <button 
                  type="submit" 
                  disabled={isSubmittingPatient}
                  className="px-4 py-2 bg-[#5469d4] text-white rounded-[4px] font-semibold text-[13px] hover:opacity-90 transition-opacity shadow-sm disabled:opacity-50"
                >
                  {isSubmittingPatient ? 'Guardando...' : 'Guardar paciente'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
