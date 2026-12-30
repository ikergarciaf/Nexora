import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, LogOut, ShieldCheck, ChevronDown, Trash2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { NexoraLogo } from '../components/NexoraLogo';
import { api, clearTokens, getToken } from '../services/httpClient';

const SPECIALTIES = [
  { value: 'Fisioterapia', desc: 'Nexora Fisioterapia', color: '#0f172a' },
  { value: 'Odontología', desc: 'Nexora Dental', color: '#008477' },
  { value: 'Nutrición', desc: 'Nexora Nutrición', color: '#059669' },
  { value: 'Psicología', desc: 'Nexora Psicología', color: '#7c3aed' },
  { value: 'Estética', desc: 'Nexora Estética', color: '#db2777' },
  { value: 'Medicina General', desc: 'Nexora Clinical', color: '#5469d4' },
];

export default function TenantSelector() {
  const navigate = useNavigate();
  interface TenantInfo { id: string; name: string; slug: string; specialty: string; subscriptionPlan: string; subscriptionStatus?: string; trialEndsAt: string | null; }
  interface UserInfo { email?: string; isSuperAdmin?: boolean; name?: string; }
  const [tenants, setTenants] = useState<TenantInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<UserInfo | null>(null);
  const [filterOpen, setFilterOpen] = useState(false);
  const [filterSpecialty, setFilterSpecialty] = useState<string | null>(null);
  const [tenantToDelete, setTenantToDelete] = useState<TenantInfo | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [showCreateClinic, setShowCreateClinic] = useState(false);
  const [newClinicName, setNewClinicName] = useState('');
  const [newClinicSpecialty, setNewClinicSpecialty] = useState('Medicina General');
  const [creatingClinic, setCreatingClinic] = useState(false);
  const [createError, setCreateError] = useState('');

  useEffect(() => {
    const token = getToken();
    if (!token) { navigate('/login'); return; }
    try { setUser(JSON.parse(localStorage.getItem('user_info') || '{}')); } catch { setUser(null); }
    fetchTenants();
  }, [navigate]);

  const fetchTenants = async () => {
    try {
      setLoading(true);
      const data = await api.get('/api/auth/tenants');
      setTenants(data as TenantInfo[]);
    } catch {
      navigate('/login');
    } finally {
      setLoading(false);
    }
  };

  const handleSelect = (tenantId: string, name: string, slug?: string) => {
    localStorage.setItem('active_tenant_id', tenantId);
    localStorage.setItem('clinic-name', name);
    if (slug) localStorage.setItem('tenant_slug', slug);
    navigate('/dashboard');
  };

  const handleCreateClinic = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const name = newClinicName.trim();
    if (name.length < 2) {
      setCreateError('Introduce un nombre de al menos 2 caracteres.');
      return;
    }

    try {
      setCreatingClinic(true);
      setCreateError('');
      const tenant = await api.post<TenantInfo>('/api/auth/tenants', { name, specialty: newClinicSpecialty });
      setTenants(prev => [tenant, ...prev]);
      setShowCreateClinic(false);
      setNewClinicName('');
      handleSelect(tenant.id, tenant.name, tenant.slug);
    } catch (error) {
      setCreateError(error instanceof Error ? error.message : 'No se pudo crear la clínica. Inténtalo de nuevo.');
    } finally {
      setCreatingClinic(false);
    }
  };

  const handleDeleteTenant = async () => {
    if (!tenantToDelete) return;
    try {
      setDeleting(true);
      setDeleteError('');
      await api.delete(`/api/tenant/${tenantToDelete.id}`);
      setTenants(prev => prev.filter(t => t.id !== tenantToDelete.id));
      setTenantToDelete(null);
    } catch {
      setDeleteError('No se pudo eliminar la clínica. Comprueba tus permisos e inténtalo de nuevo.');
    } finally {
      setDeleting(false);
    }
  };

  const logout = async () => {
    try {
      await api.post('/api/auth/logout');
    } catch {
      // ignore logout errors
    }
    clearTokens();
    localStorage.removeItem('user_info');
    localStorage.removeItem('active_tenant_id');
    localStorage.removeItem('tenant_slug');
    localStorage.removeItem('clinic-name');
    navigate('/login');
  };

  const grouped = SPECIALTIES.map(s => ({
    ...s,
    tenants: tenants.filter((t: TenantInfo) => (t.specialty || 'Fisioterapia') === s.value),
  })).filter(g => g.tenants.length > 0);

  const filteredGroups = filterSpecialty
    ? grouped.filter(g => g.value === filterSpecialty)
    : grouped;

  return (
    <div className="min-h-screen bg-[#f8f9fa]">
      <header className="border-b border-gray-200 bg-white">
        <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <NexoraLogo size={28} />
            <span className="text-lg font-semibold text-gray-900">Nexora</span>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-sm text-gray-500">{user?.email}</span>
            <button onClick={logout} className="text-sm text-gray-500 hover:text-red-500 transition-colors flex items-center gap-1.5">
              <LogOut className="w-4 h-4" /> Salir
            </button>
          </div>
        </div>
      </header>

      <main className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 py-12">
        <div className="mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-gray-900">Selecciona tu clínica</h1>
            <p className="text-gray-500 mt-1">Elige el centro que quieres gestionar</p>
          </div>

          <div className="relative shrink-0">
            <button
              type="button"
              aria-expanded={filterOpen}
              onClick={() => setFilterOpen(!filterOpen)}
              className="flex items-center gap-2 px-4 h-10 rounded-lg bg-white border border-gray-200 text-sm font-medium text-gray-700 hover:border-gray-300 transition-colors"
            >
              {filterSpecialty
                ? SPECIALTIES.find(s => s.value === filterSpecialty)?.desc
                : 'Todas las especialidades'}
              <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform ${filterOpen ? 'rotate-180' : ''}`} />
            </button>
            <AnimatePresence>
              {filterOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 4 }}
                  transition={{ duration: 0.12 }}
                  className="absolute top-full right-0 pt-2 z-50"
                >
                  <div className="w-56 bg-white rounded-xl shadow-lg ring-1 ring-slate-200/70 py-2">
                    <button
                      onClick={() => { setFilterSpecialty(null); setFilterOpen(false); }}
                      className={`w-full text-left px-4 py-2 text-[14px] transition-colors ${!filterSpecialty ? 'text-[#008477] font-semibold' : 'text-slate-600 hover:text-[#008477] hover:bg-slate-50'}`}
                    >
                      Todas las especialidades
                    </button>
                    {SPECIALTIES.map(s => (
                      <button
                        key={s.value}
                        onClick={() => { setFilterSpecialty(s.value); setFilterOpen(false); }}
                        className={`w-full text-left px-4 py-2 text-[14px] transition-colors flex items-center gap-2 ${filterSpecialty === s.value ? 'text-[#008477] font-semibold' : 'text-slate-600 hover:text-[#008477] hover:bg-slate-50'}`}
                      >
                        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: s.color }} />
                        {s.desc}
                      </button>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        <div className="mb-6 flex justify-end">
          <button
            type="button"
            onClick={() => { setCreateError(''); setShowCreateClinic(true); }}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-slate-950 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
          >
            <Building2 className="h-4 w-4" /> Crear clínica
          </button>
        </div>

        {user?.isSuperAdmin && (
          <div className="mb-6 bg-purple-50 text-purple-700 px-4 py-3 rounded-lg text-sm flex items-center gap-2 border border-purple-100">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            Administrador — tienes acceso a todos los entornos
          </div>
        )}

        {loading ? (
          <div className="flex justify-center py-20">
            <div className="w-6 h-6 border-2 border-gray-300 border-t-gray-600 rounded-full animate-spin" />
          </div>
        ) : (
          <div className="space-y-10">
            {filteredGroups.map(group => (
              <section key={group.value}>
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: group.color }} />
                  <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wider">{group.desc}</h2>
                  <span className="text-xs text-gray-400 ml-1">({group.tenants.length})</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {group.tenants.map(tenant => (
                    <div key={tenant.id} className="relative group">
                      <button
                        onClick={() => handleSelect(tenant.id, tenant.name, tenant.slug)}
                        className="w-full bg-white rounded-lg border border-gray-200 px-5 py-4 text-left hover:border-gray-300 hover:shadow-sm transition-all"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-lg bg-gray-100 flex items-center justify-center shrink-0">
                            <Building2 className="w-4 h-4 text-gray-500" />
                          </div>
                          <div className="min-w-0">
                            <div className="text-sm font-medium text-gray-900 truncate group-hover:text-[#008477] transition-colors">
                              {tenant.name}
                            </div>
                            <div className="text-xs text-gray-400 mt-0.5">
                              Plan {tenant.subscriptionPlan}
                              {tenant.trialEndsAt && new Date(tenant.trialEndsAt) > new Date() && (
                                <span className="ml-2 text-amber-500">· Trial</span>
                              )}
                            </div>
                          </div>
                        </div>
                      </button>
                      {user?.isSuperAdmin && (
                        <button
                          onClick={() => { setDeleteError(''); setTenantToDelete(tenant); }}
                          className="absolute top-2 right-2 w-7 h-7 flex items-center justify-center rounded-md text-gray-300 hover:text-red-500 hover:bg-red-50 opacity-0 group-hover:opacity-100 transition-all"
                          title="Eliminar esta clínica"
                          aria-label={`Eliminar ${tenant.name}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            ))}

            {filteredGroups.length === 0 && (
              <div className="text-center py-20">
                <Building2 className="w-10 h-10 text-gray-300 mx-auto mb-3" />
                <p className="text-gray-700 font-medium">Todavía no tienes ninguna clínica.</p>
                <p className="mt-1 text-sm text-gray-500">Crea tu primer centro para empezar a configurar Nexora.</p>
                <button type="button" onClick={() => { setCreateError(''); setShowCreateClinic(true); }} className="mt-4 inline-flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800">Crear mi clínica</button>
              </div>
            )}
          </div>
        )}
      </main>

      {showCreateClinic && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/45 p-4" onClick={() => !creatingClinic && setShowCreateClinic(false)}>
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="mb-5">
              <h3 className="text-xl font-semibold tracking-tight text-slate-950">Crear una clínica</h3>
              <p className="mt-1 text-sm leading-relaxed text-slate-500">Añade el centro que vas a gestionar desde Nexora.</p>
            </div>
            <form onSubmit={handleCreateClinic} className="space-y-4">
              <div>
                <label htmlFor="new-clinic-name" className="mb-1.5 block text-sm font-medium text-slate-700">Nombre de la clínica</label>
                <input id="new-clinic-name" required minLength={2} maxLength={200} value={newClinicName} onChange={e => setNewClinicName(e.target.value)} placeholder="Ej. Clínica Centro" className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm text-slate-900 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15" />
              </div>
              <div>
                <label htmlFor="new-clinic-specialty" className="mb-1.5 block text-sm font-medium text-slate-700">Especialidad principal</label>
                <select id="new-clinic-specialty" value={newClinicSpecialty} onChange={e => setNewClinicSpecialty(e.target.value)} className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-900 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15">
                  {SPECIALTIES.map(s => <option key={s.value} value={s.value}>{s.desc}</option>)}
                </select>
              </div>
              {createError && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">{createError}</p>}
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" disabled={creatingClinic} onClick={() => setShowCreateClinic(false)} className="rounded-xl px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-100 disabled:opacity-50">Cancelar</button>
                <button type="submit" disabled={creatingClinic || newClinicName.trim().length < 2} className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50">
                  {creatingClinic ? 'Creando…' : 'Crear clínica'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

            {tenantToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={() => !deleting && setTenantToDelete(null)}>
          <div className="bg-white rounded-xl shadow-xl max-w-sm w-full mx-4 p-6" onClick={e => e.stopPropagation()}>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Eliminar clínica</h3>
            <p className="text-sm text-gray-500 mb-6">
              ¿Estás seguro de que quieres eliminar <strong>{tenantToDelete.name}</strong>? Esta acción no se puede deshacer y eliminará todos los datos asociados.
            </p>
            {deleteError && (
              <p role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{deleteError}</p>
            )}
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setTenantToDelete(null)}
                disabled={deleting}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                onClick={handleDeleteTenant}
                disabled={deleting}
                className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50 flex items-center gap-2"
              >
                {deleting ? (
                  <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Eliminando...</>
                ) : (
                  'Eliminar'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
