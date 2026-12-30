import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import PatientsView from '../../pages/dashboard/PatientsView';
import AgendaView from '../../pages/dashboard/AgendaView';
import TreatmentsView from '../../pages/dashboard/TreatmentsView';
import { api } from '../../services/httpClient';

vi.mock('../../services/httpClient', () => ({
  api: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}));
vi.mock('../../hooks/useDashboardData', async importOriginal => ({
  ...await importOriginal<typeof import('../../hooks/useDashboardData')>(),
  useDashboardData: () => ({ patients: [], refreshData: vi.fn() }),
}));
vi.mock('../../hooks/useStaffData', () => ({
  useStaffData: () => ({ users: [], rooms: [], refreshStaffData: vi.fn() }),
}));

type Row = { id: string; [key: string]: unknown };
let patients: Row[];
let appointments: Row[];
let services: Row[];

beforeEach(() => {
  patients = [];
  appointments = [];
  services = [];
  vi.mocked(api.get).mockImplementation(async (url: string) => {
    if (url.startsWith('/api/patients?')) return { data: patients, total: patients.length, page: 1, limit: 20 } as never;
    if (url.startsWith('/api/appointments?')) return {
      data: appointments.map(row => ({ ...row, patient: patients.find(p => p.id === row.patientId), status: row.status || 'SCHEDULED' })),
      total: appointments.length,
    } as never;
    if (url === '/api/treatments') return services as never;
    throw new Error('Ruta de prueba no prevista: ' + url);
  });
  vi.mocked(api.post).mockImplementation(async (url: string, data: Record<string, unknown> = {}) => {
    const list = url === '/api/patients' ? patients : url === '/api/appointments' ? appointments : url === '/api/treatments' ? services : null;
    if (!list) throw new Error('Ruta de prueba no prevista: ' + url);
    const row = { ...data, id: String(list.length + 1) };
    list.push(row);
    return row as never;
  });
  vi.mocked(api.put).mockImplementation(async (url: string, data: Record<string, unknown> = {}) => {
    const list = url.startsWith('/api/patients/') ? patients : url.startsWith('/api/appointments/') ? appointments : url.startsWith('/api/treatments/') ? services : null;
    const row = list?.find(item => item.id === url.split('/').pop());
    if (!row) throw new Error('Registro de prueba no encontrado');
    Object.assign(row, data);
    return row as never;
  });
  vi.mocked(api.delete).mockImplementation(async (url: string) => {
    const list = url.startsWith('/api/patients/') ? patients : url.startsWith('/api/appointments/') ? appointments : url.startsWith('/api/treatments/') ? services : null;
    const index = list?.findIndex(item => item.id === url.split('/').pop()) ?? -1;
    if (!list || index < 0) throw new Error('Registro de prueba no encontrado');
    list.splice(index, 1);
    return {} as never;
  });
});

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
  vi.restoreAllMocks();
});

describe('Recorrido de recepción con datos ficticios', () => {
  it('crea y modifica un paciente y lo selecciona al crear una cita', async () => {
    const onNavigate = vi.fn();
    const view = render(<PatientsView isDarkMode={false} onNavigate={onNavigate} />);
    await screen.findByText('No hay pacientes todavía');
    fireEvent.click(screen.getAllByRole('button', { name: 'Añadir paciente' })[0]);
    fireEvent.change(screen.getByLabelText(/nombre completo/i), { target: { value: 'Ana Prueba' } });
    fireEvent.change(screen.getByLabelText(/correo electrónico/i), { target: { value: 'ana@example.test' } });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar paciente' }));
    await waitFor(() => expect(patients).toHaveLength(1));
    await screen.findByRole('button', { name: 'Acciones para Ana Prueba' });
    fireEvent.click(screen.getByRole('button', { name: 'Acciones para Ana Prueba' }));
    fireEvent.click(screen.getAllByRole('button', { name: 'Editar' }).at(-1)!);
    const dialog = screen.getByRole('dialog', { name: 'Editar paciente' });
    fireEvent.change(within(dialog).getByLabelText(/nombre completo/i), { target: { value: 'Ana Recepción' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Guardar cambios' }));
    await screen.findByRole('button', { name: 'Acciones para Ana Recepción' });
    view.unmount();

    render(<AgendaView isDarkMode={false} onNavigate={onNavigate} onDataChanged={async () => {}} clinicConfig={{ specialty: 'Fisioterapia', timezone: 'Europe/Madrid' }} />);
    await screen.findByText('No hay citas para este día');
    fireEvent.click(screen.getByRole('button', { name: 'Nueva cita' }));
    await screen.findByRole('option', { name: 'Ana Recepción' });
    fireEvent.change(screen.getByLabelText(/paciente \*/i), { target: { value: '1' } });
    fireEvent.change(screen.getByLabelText('Hora (24h) *'), { target: { value: '10:30' } });
    fireEvent.click(screen.getByRole('button', { name: /confirmar cita/i }));
    await waitFor(() => expect(appointments).toHaveLength(1));
    expect(appointments[0].patientId).toBe('1');
    expect(appointments[0].durationMinutes).toBe(30);
    await screen.findByRole('cell', { name: 'Ana Recepción' });
    fireEvent.click(screen.getByRole('button', { name: 'Acciones para la cita de Ana Recepción' }));
    fireEvent.click(screen.getByRole('button', { name: 'Editar' }));
    const appointmentDialog = screen.getByRole('dialog', { name: 'Editar cita' });
    fireEvent.change(within(appointmentDialog).getByLabelText('Estado'), { target: { value: 'CONFIRMED' } });
    fireEvent.click(within(appointmentDialog).getByRole('button', { name: 'Guardar cita' }));
    await screen.findByText('Confirmada');
    expect(appointments[0].status).toBe('CONFIRMED');
  });

  it('añade un servicio y lo muestra en el catálogo', async () => {
    render(<TreatmentsView isDarkMode={false} onNavigate={vi.fn()} />);
    await screen.findByText('No hay servicios todavía');
    fireEvent.click(screen.getAllByRole('button', { name: /añadir servicio/i })[0]);
    fireEvent.change(screen.getAllByRole('textbox')[1], { target: { value: 'Sesión inicial' } });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar servicio' }));
    await screen.findByText('Sesión inicial');
    expect(services[0].name).toBe('Sesión inicial');
  });

  it('elimina un paciente ficticio solo después de confirmar', async () => {
    patients.push({ id: '1', fullName: 'Paciente de prueba' });
    const confirm = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true);
    render(<PatientsView isDarkMode={false} onNavigate={vi.fn()} />);
    await screen.findByRole('button', { name: 'Acciones para Paciente de prueba' });
    fireEvent.click(screen.getByRole('button', { name: 'Acciones para Paciente de prueba' }));
    fireEvent.click(screen.getAllByRole('button', { name: 'Eliminar' }).at(-1)!);
    expect(patients).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: 'Acciones para Paciente de prueba' }));
    fireEvent.click(screen.getAllByRole('button', { name: 'Eliminar' }).at(-1)!);
    await screen.findByText('No hay pacientes todavía');
    expect(patients).toHaveLength(0);
    expect(confirm).toHaveBeenCalledTimes(2);
  });
});
