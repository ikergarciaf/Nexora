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
    </div>
  );
}
