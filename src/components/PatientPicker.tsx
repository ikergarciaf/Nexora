import { useEffect, useState } from 'react';
import { api } from '../services/httpClient';

interface PatientOption { id: string; fullName: string }

export default function PatientPicker({ value, selectedName, onChange }: {
  value: string;
  selectedName?: string;
  onChange: (id: string) => void;
}) {
  const [search, setSearch] = useState('');
  const [options, setOptions] = useState<PatientOption[]>([]);
  const [selected, setSelected] = useState<PatientOption | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [creating, setCreating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [newPatient, setNewPatient] = useState({ fullName: '', email: '', phone: '' });

  const createPatient = async () => {
    if (newPatient.fullName.trim().length < 2) {
      setError('Introduce un nombre de al menos dos caracteres.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const patient = await api.post<PatientOption>('/api/patients', {
        fullName: newPatient.fullName.trim(),
        email: newPatient.email.trim(),
        phone: newPatient.phone.trim(),
      });
      if (!patient?.id) throw new Error('No se pudo confirmar el alta del paciente.');
      setSelected(patient);
      setOptions(previous => [patient, ...previous.filter(option => option.id !== patient.id)]);
      onChange(patient.id);
      setCreating(false);
      setSearch('');
      setNewPatient({ fullName: '', email: '', phone: '' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo crear el paciente.');
    } finally {
      setSaving(false);
    }
  };

  useEffect(() => {
    let active = true;
    setStatus('loading');
    const timer = setTimeout(() => {
      const params = new URLSearchParams({ page: '1', limit: '50' });
      if (search.trim()) params.set('search', search.trim());
      api.get<{ data: PatientOption[] }>(`/api/patients?${params}`)
        .then(result => {
          if (active) {
            setOptions(result?.data || []);
            setStatus('ready');
          }
        })
        .catch(() => { if (active) setStatus('error'); });
    }, 250);
    return () => { active = false; clearTimeout(timer); };
  }, [search]);

  const selectedOption = options.find(option => option.id === value)
    || (selected?.id === value ? selected : null)
    || (value && selectedName ? { id: value, fullName: selectedName } : null);

  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-slate-800">
        Buscar paciente
        <input type="search" value={search} onChange={event => setSearch(event.target.value)}
          placeholder="Nombre, correo o teléfono"
          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900" />
      </label>
      <label className="block text-sm font-medium text-slate-800">
        Paciente *
        <select required value={value} onChange={event => {
          setSelected(options.find(option => option.id === event.target.value) || null);
          onChange(event.target.value);
        }} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900">
          <option value="" disabled>Selecciona un paciente</option>
          {selectedOption && !options.some(option => option.id === value) && <option value={value}>{selectedOption.fullName}</option>}
          {options.map(option => <option key={option.id} value={option.id}>{option.fullName}</option>)}
        </select>
      </label>
      <p role="status" className="text-xs text-slate-600">
        {status === 'loading' ? 'Buscando pacientes…' : status === 'error' ? 'No se pudieron cargar los pacientes. Intenta buscar de nuevo.' : options.length === 0 ? 'No hay pacientes que coincidan.' : 'Si no aparece, afina la búsqueda.'}
      </p>
      {creating ? (
        <fieldset onKeyDown={event => {
          if (event.key === 'Enter' && event.target instanceof HTMLInputElement) event.preventDefault();
        }} className="space-y-2 rounded-xl border border-teal-200 bg-teal-50/50 p-3">
          <legend className="px-1 text-sm font-semibold text-slate-800">Nuevo paciente</legend>
          {([
            ['fullName', 'Nombre completo', 'text'],
            ['email', 'Correo electrónico', 'email'],
            ['phone', 'Teléfono', 'tel'],
          ] as const).map(([field, label, type]) => (
            <label key={field} className="block text-xs font-medium text-slate-700">
              {label}{field === 'fullName' ? ' *' : ' (opcional)'}
              <input type={type} value={newPatient[field]} onChange={event => setNewPatient(prev => ({ ...prev, [field]: event.target.value }))}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900" />
            </label>
          ))}
          {error && <p role="alert" className="text-xs text-red-700">{error}</p>}
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={saving} onClick={createPatient} className="rounded-lg bg-teal-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">
              {saving ? 'Guardando…' : 'Crear y seleccionar'}
            </button>
            <button type="button" disabled={saving} onClick={() => { setCreating(false); setError(''); }} className="px-3 py-2 text-sm font-semibold text-slate-700">Cancelar</button>
          </div>
        </fieldset>
      ) : (
        <button type="button" onClick={() => { setNewPatient({ fullName: search.trim(), email: '', phone: '' }); setCreating(true); }}
          className="text-sm font-semibold text-teal-700 underline underline-offset-2">Crear paciente aquí</button>
      )}
    </div>
  );
}
