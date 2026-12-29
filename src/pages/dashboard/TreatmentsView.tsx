import { useState, useEffect } from 'react';
import { Search, Plus, Package, MoreHorizontal, Pencil, Trash2, X, Loader2 } from 'lucide-react';
import { DashboardViewProps } from './types';
import { api } from '../../services/api';

interface ServiceItem {
  id: string;
  name: string;
  description: string;
  category: string;
  duration: number;
  price: number;
}

const formatCurrency = (val: number) => new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(val);

export default function TreatmentsView({ isDarkMode, startCreating = false }: DashboardViewProps & { startCreating?: boolean }) {
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAddModalOpen, setIsAddModalOpen] = useState(startCreating);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingService, setEditingService] = useState<ServiceItem | null>(null);
  const [newForm, setNewForm] = useState({ name: '', description: '', category: 'General', duration: 30, price: 0 });
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const fetchServices = async () => {
    try {
      const data = await api.get<any>('/api/treatments');
      setServices(data);
    } catch (err) {
      setErrorMessage('Error al cargar tratamientos');
      console.error('Error al cargar tratamientos', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchServices(); }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newForm.name) return;
    setFormError('');
    setSaving(true);
    try {
      await api.post('/api/treatments', newForm);
      setIsAddModalOpen(false);
      setNewForm({ name: '', description: '', category: 'General', duration: 30, price: 0 });
      fetchServices();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'No se pudo añadir el servicio.');
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingService || !editingService.name) return;
    setFormError('');
    setSaving(true);
    try {
      await api.put(`/api/treatments/${editingService.id}`, editingService as unknown as Record<string, unknown>);
      setIsEditModalOpen(false);
      setEditingService(null);
      fetchServices();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'No se pudo guardar el servicio.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('¿Seguro que quieres eliminar este servicio?')) return;
    try {
      await api.delete(`/api/treatments/${id}`);
      fetchServices();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'No se pudo eliminar el servicio.');
    }
  };

  const filtered = services.filter(s =>
    s.name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center py-32">
        <Loader2 className="w-8 h-8 animate-spin text-[#5469d4]" />
      </div>
    );
  }

  return (
    <div className="px-4 sm:px-6 lg:px-8 xl:px-12 pb-24 mt-8 transition-colors">
      {errorMessage && (
        <div className={`mb-4 px-4 py-2 rounded-lg text-sm font-medium ${isDarkMode ? 'bg-red-900/30 text-red-400 border border-red-800' : 'bg-red-50 text-red-700 border border-red-200'}`}>
          {errorMessage}
          <button onClick={() => setErrorMessage('')} className="ml-2 font-bold">&times;</button>
        </div>
      )}
      <div className="nx-workspace-heading mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className={`text-2xl font-semibold tracking-tight ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>Servicios</h1>
          <p className={`mt-1 text-sm ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>Gestiona el catálogo y la duración de los servicios del centro.</p>
        </div>
        <button
          onClick={() => { setFormError(''); setIsAddModalOpen(true); }}
          className="flex min-h-11 items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-teal-800"
        >
          <Plus className="w-4 h-4" /> Añadir Servicio
        </button>
      </div>

      <div className={`border rounded-[8px] overflow-hidden shadow-sm transition-colors ${isDarkMode ? 'bg-[#1e293b] border-[#334155]' : 'bg-white border-[#e3e8ee]'}`}>
        <div className={`flex items-center gap-3 px-4 py-3 border-b relative text-[13px] font-medium transition-colors ${isDarkMode ? 'bg-[#0f172a] border-[#334155]' : 'bg-[#f6f9fc] border-[#e3e8ee]'}`}>
          <Search className="w-4 h-4 text-[#8792a2]" />
          <input
            type="text"
            aria-label="Buscar servicios por nombre"
            placeholder="Buscar por nombre de servicio..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className={`bg-transparent border-none outline-none w-full placeholder:text-[#8792a2] transition-colors ${isDarkMode ? 'text-white' : 'text-[#1a1f36]'}`}
          />
        </div>

        <div className="overflow-x-auto min-h-[400px]">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className={`border-b transition-colors ${isDarkMode ? 'border-[#334155] bg-[#0f172a]' : 'border-[#e3e8ee] bg-white'}`}>
                <th className={`px-4 py-3 text-[12px] font-bold uppercase tracking-wider ${isDarkMode ? 'text-gray-400' : 'text-[#1a1f36]'}`}>Servicio</th>
                <th className={`px-4 py-3 text-[12px] font-bold uppercase tracking-wider ${isDarkMode ? 'text-gray-400' : 'text-[#1a1f36]'}`}>Categoría</th>
                <th className={`px-4 py-3 text-[12px] font-bold uppercase tracking-wider text-right ${isDarkMode ? 'text-gray-400' : 'text-[#1a1f36]'}`}>Duración</th>
                <th className={`px-4 py-3 text-[12px] font-bold uppercase tracking-wider text-right ${isDarkMode ? 'text-gray-400' : 'text-[#1a1f36]'}`}>Precio</th>
                <th></th>
              </tr>
            </thead>
            <tbody className={`divide-y transition-colors ${isDarkMode ? 'divide-[#334155]' : 'divide-[#e3e8ee]'}`}>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-16 text-center">
                    <div className="flex flex-col items-center justify-center">
                      <Package className="w-8 h-8 text-[#8792a2] mb-3" />
                      <h3 className={`text-[14px] font-medium mb-1 ${isDarkMode ? 'text-white' : 'text-[#1a1f36]'}`}>{searchTerm ? 'No hay resultados' : 'No hay servicios todavía'}</h3>
                      <p className={`text-[13px] mb-4 ${isDarkMode ? 'text-gray-400' : 'text-[#4f566b]'}`}>{searchTerm ? 'Prueba con otro nombre.' : 'Añade tu primer servicio.'}</p>
                      <button onClick={() => searchTerm ? setSearchTerm('') : (setFormError(''), setIsAddModalOpen(true))} className="text-teal-700 font-semibold text-[13px] hover:underline">
                        {searchTerm ? 'Limpiar búsqueda' : 'Añadir servicio'}
                      </button>
                    </div>
                  </td>
                </tr>
              ) : (
                filtered.map((service) => (
                  <tr key={service.id} className={`transition-colors cursor-pointer group ${isDarkMode ? 'hover:bg-[#334155]' : 'hover:bg-[#f6f9fc]'}`}>
                    <td className="px-4 py-3">
                      <span className={`text-[13px] font-medium transition-colors ${isDarkMode ? 'text-white' : 'text-[#1a1f36]'}`}>{service.name}</span>
                      {service.description && (
                        <div className={`text-[12px] mt-0.5 truncate max-w-[250px] transition-colors ${isDarkMode ? 'text-gray-500' : 'text-[#4f566b]'}`}>{service.description}</div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center px-1.5 py-0.5 rounded-[4px] text-[11px] font-bold transition-colors ${isDarkMode ? 'bg-gray-800 text-gray-400' : 'bg-[#e3e8ee] text-[#4f566b]'}`}>{service.category || 'General'}</span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span className={`text-[13px] transition-colors ${isDarkMode ? 'text-gray-400' : 'text-[#4f566b]'}`}>{service.duration} min</span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span className={`text-[13px] font-bold transition-colors ${isDarkMode ? 'text-white' : 'text-[#1a1f36]'}`}>{service.price === 0 ? 'Gratis' : formatCurrency(service.price)}</span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="relative action-menu-container flex justify-end">
                        <button
                          onClick={(e) => { e.stopPropagation(); setActiveDropdown(activeDropdown === service.id ? null : service.id); }}
                          className={`p-1.5 rounded-[4px] opacity-0 group-hover:opacity-100 transition-all ${isDarkMode ? 'text-[#8792a2] hover:text-white hover:bg-[#334155]' : 'text-[#8792a2] hover:text-[#1a1f36] hover:bg-[#e3e8ee]'}`}
                        >
                          <MoreHorizontal className="w-4 h-4" />
                        </button>
                        {activeDropdown === service.id && (
                          <div className={`absolute right-8 top-0 w-32 border rounded-[6px] shadow-[0_4px_12px_rgba(0,0,0,0.1)] py-1 z-50 animate-in fade-in zoom-in-95 duration-100 ${isDarkMode ? 'bg-[#1e293b] border-[#334155]' : 'bg-white border-[#e3e8ee]'}`}>
                            <button
                              onClick={(e) => { e.stopPropagation(); setActiveDropdown(null); setFormError(''); setEditingService(service); setIsEditModalOpen(true); }}
                              className={`w-full text-left px-3 py-1.5 text-[13px] flex items-center gap-2 transition-colors ${isDarkMode ? 'text-gray-300 hover:text-white hover:bg-[#334155]' : 'text-[#4f566b] hover:text-[#1a1f36] hover:bg-[#f6f9fc]'}`}
                            >
                              <Pencil className="w-3.5 h-3.5" /> Editar
                            </button>
                            <button
                              onClick={(e) => { e.stopPropagation(); setActiveDropdown(null); handleDelete(service.id); }}
                              className={`w-full text-left px-3 py-1.5 text-[13px] text-[#e53935] flex items-center gap-2 transition-colors ${isDarkMode ? 'hover:bg-red-900/20' : 'hover:bg-[#ffebee]'}`}
                            >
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
          <span>Mostrando {filtered.length} resultados</span>
        </div>
      </div>

      {/* Modals */}
      {isEditModalOpen && editingService && (
        <div className="fixed inset-0 bg-[#1a1f36]/40 z-[200] flex items-center justify-center p-4">
          <div className="bg-white rounded-[8px] shadow-lg w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-[#e3e8ee] flex items-center justify-between">
              <h3 className="text-[16px] font-bold text-[#1a1f36]">Editar servicio</h3>
              <button onClick={() => setIsEditModalOpen(false)} className="text-[#8792a2] hover:text-[#1a1f36]">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleEdit} className="p-6">
              {formError && <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{formError}</p>}
              <div className="space-y-4">
                <div>
                  <label className="block text-[13px] font-medium text-[#1a1f36] mb-1.5">Nombre *</label>
                  <input type="text" required value={editingService.name} onChange={(e) => setEditingService({ ...editingService, name: e.target.value })}
                    className="w-full px-3 py-2 border border-[#e3e8ee] rounded-[4px] text-[13px] focus:border-[#5469d4] focus:ring-1 focus:ring-[#5469d4] outline-none" />
                </div>
                <div>
                  <label className="block text-[13px] font-medium text-[#1a1f36] mb-1.5">Descripción</label>
                  <input type="text" value={editingService.description} onChange={(e) => setEditingService({ ...editingService, description: e.target.value })}
                    className="w-full px-3 py-2 border border-[#e3e8ee] rounded-[4px] text-[13px] focus:border-[#5469d4] focus:ring-1 focus:ring-[#5469d4] outline-none" />
                </div>
                <div>
                  <label className="block text-[13px] font-medium text-[#1a1f36] mb-1.5">Categoría</label>
                  <select value={editingService.category} onChange={(e) => setEditingService({ ...editingService, category: e.target.value })}
                    className="w-full px-3 py-2 border border-[#e3e8ee] rounded-[4px] text-[13px] focus:border-[#5469d4] focus:ring-1 focus:ring-[#5469d4] outline-none">
                    <option value="General">General</option>
                    <option value="Odontología">Odontología</option>
                    <option value="Fisioterapia">Fisioterapia</option>
                    <option value="Nutrición">Nutrición</option>
                    <option value="Psicología">Psicología</option>
                    <option value="Estética">Estética</option>
                    <option value="Otros">Otros</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[13px] font-medium text-[#1a1f36] mb-1.5">Duración (min)</label>
                    <input type="number" required value={editingService.duration} onChange={(e) => setEditingService({ ...editingService, duration: parseInt(e.target.value) })}
                      className="w-full px-3 py-2 border border-[#e3e8ee] rounded-[4px] text-[13px] focus:border-[#5469d4] focus:ring-1 focus:ring-[#5469d4] outline-none" />
                  </div>
                  <div>
                    <label className="block text-[13px] font-medium text-[#1a1f36] mb-1.5">Precio (€)</label>
                    <input type="number" required value={editingService.price} onChange={(e) => setEditingService({ ...editingService, price: parseFloat(e.target.value) })}
                      className="w-full px-3 py-2 border border-[#e3e8ee] rounded-[4px] text-[13px] focus:border-[#5469d4] focus:ring-1 focus:ring-[#5469d4] outline-none" />
                  </div>
                </div>
              </div>
              <div className="mt-8 flex items-center justify-end gap-3">
                <button type="button" onClick={() => setIsEditModalOpen(false)} className="px-4 py-2 text-[13px] font-medium text-[#4f566b]">Cancelar</button>
                <button type="submit" disabled={saving} className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{saving ? 'Guardando…' : 'Guardar cambios'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {isAddModalOpen && (
        <div className="fixed inset-0 bg-[#1a1f36]/40 z-[200] flex items-center justify-center p-4">
          <div className="bg-white rounded-[8px] shadow-lg w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-[#e3e8ee] flex items-center justify-between">
              <h3 className="text-[16px] font-bold text-[#1a1f36]">Añadir servicio</h3>
              <button onClick={() => setIsAddModalOpen(false)} className="text-[#8792a2] hover:text-[#1a1f36]">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAdd} className="p-6">
              {formError && <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{formError}</p>}
              <div className="space-y-4">
                <div>
                  <label className="block text-[13px] font-medium text-[#1a1f36] mb-1.5">Nombre *</label>
                  <input type="text" required value={newForm.name} onChange={(e) => setNewForm({ ...newForm, name: e.target.value })}
                    className="w-full px-3 py-2 border border-[#e3e8ee] rounded-[4px] text-[13px] focus:border-[#5469d4] focus:ring-1 focus:ring-[#5469d4] outline-none" />
                </div>
                <div>
                  <label className="block text-[13px] font-medium text-[#1a1f36] mb-1.5">Descripción</label>
                  <input type="text" value={newForm.description} onChange={(e) => setNewForm({ ...newForm, description: e.target.value })}
                    className="w-full px-3 py-2 border border-[#e3e8ee] rounded-[4px] text-[13px] focus:border-[#5469d4] focus:ring-1 focus:ring-[#5469d4] outline-none" />
                </div>
                <div>
                  <label className="block text-[13px] font-medium text-[#1a1f36] mb-1.5">Categoría</label>
                  <select value={newForm.category} onChange={(e) => setNewForm({ ...newForm, category: e.target.value })}
                    className="w-full px-3 py-2 border border-[#e3e8ee] rounded-[4px] text-[13px] focus:border-[#5469d4] focus:ring-1 focus:ring-[#5469d4] outline-none">
                    <option value="General">General</option>
                    <option value="Odontología">Odontología</option>
                    <option value="Fisioterapia">Fisioterapia</option>
                    <option value="Nutrición">Nutrición</option>
                    <option value="Psicología">Psicología</option>
                    <option value="Estética">Estética</option>
                    <option value="Otros">Otros</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[13px] font-medium text-[#1a1f36] mb-1.5">Duración (min)</label>
                    <input type="number" required value={newForm.duration} onChange={(e) => setNewForm({ ...newForm, duration: parseInt(e.target.value) })}
                      className="w-full px-3 py-2 border border-[#e3e8ee] rounded-[4px] text-[13px] focus:border-[#5469d4] focus:ring-1 focus:ring-[#5469d4] outline-none" />
                  </div>
                  <div>
                    <label className="block text-[13px] font-medium text-[#1a1f36] mb-1.5">Precio (€)</label>
                    <input type="number" required value={newForm.price} onChange={(e) => setNewForm({ ...newForm, price: parseFloat(e.target.value) })}
                      className="w-full px-3 py-2 border border-[#e3e8ee] rounded-[4px] text-[13px] focus:border-[#5469d4] focus:ring-1 focus:ring-[#5469d4] outline-none" />
                  </div>
                </div>
              </div>
              <div className="mt-8 flex items-center justify-end gap-3">
                <button type="button" onClick={() => setIsAddModalOpen(false)} className="px-4 py-2 text-[13px] font-medium text-[#4f566b]">Cancelar</button>
                <button type="submit" disabled={saving} className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{saving ? 'Guardando…' : 'Guardar servicio'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
