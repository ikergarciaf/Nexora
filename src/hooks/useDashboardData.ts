import { useState, useEffect, useCallback } from 'react';
import { api } from '../services/httpClient';

export interface Patient {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  tags: string;
}

export interface Appointment {
  id: string;
  patientName: string;
  type: string;
  startTime: string;
  room: string;
  status: string;
  aiAlert?: boolean;
  aiScore?: number;
  patient?: { id: string; fullName: string; email?: string; phone?: string };
  treatment?: { id: string; name: string; duration?: number; price?: number };
}

export interface DashboardStats {
  monthlyRevenue: number;
  revenueGrowth: number;
  appointmentsThisWeek: number;
  activePatients: number;
  noShowRate: number;
  todayAppointments: number;
}

export function useDashboardData() {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [tenantConfig, setTenantConfig] = useState<Record<string, unknown> | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const token = localStorage.getItem('clinic_token');
      if (!token) { setIsLoading(false); return; }

      const [patientsRes, appointmentsRes, statsRes, configRes] = await Promise.all([
        api.get<Patient[] | { data: Patient[] }>('/api/patients'),
        api.get<Appointment[] | { data: Appointment[] }>('/api/appointments?limit=50'),
        api.get<DashboardStats>('/api/dashboard/stats'),
        api.get<Record<string, unknown>>('/api/tenant/config'),
      ]);

      if (patientsRes) setPatients(Array.isArray(patientsRes) ? patientsRes : (patientsRes as { data: Patient[] }).data || []);
      if (appointmentsRes) {
        const rawAppointments = Array.isArray(appointmentsRes) ? appointmentsRes : (appointmentsRes as { data: Appointment[] }).data || [];
        const mapped = (rawAppointments as unknown as Array<Record<string, unknown>>).map((apt) => ({
          id: apt.id as string,
          patientName: (apt.patient as { fullName?: string } | undefined)?.fullName || (apt.patientName as string) || '',
          type: (apt.treatment as { name?: string } | undefined)?.name || (apt.type as string) || '',
          startTime: apt.startTime as string,
          room: (apt.room as { name?: string } | undefined)?.name || (apt.room as string) || '',
          status: apt.status as string,
          aiAlert: apt.aiAlert as boolean | undefined,
          aiScore: apt.aiScore as number | undefined,
          patient: apt.patient as Appointment['patient'],
          treatment: apt.treatment as Appointment['treatment'],
        }));
        setAppointments(mapped);
      }
      if (statsRes) setStats(statsRes as DashboardStats);
      if (configRes) setTenantConfig(configRes as Record<string, unknown>);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al cargar los datos del dashboard');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return { patients, appointments, stats, tenantConfig, isLoading, error, refreshData: fetchData };
}

export async function createPatientApi(data: { fullName: string, email?: string, phone?: string }): Promise<Patient | null> {
  return api.post<Patient>('/api/patients', data);
}

export async function updatePatientApi(id: string, data: Partial<Patient>): Promise<boolean> {
  const res = await api.put(`/api/patients/${id}`, data as Record<string, unknown>);
  return res !== null;
}

export async function deletePatientApi(id: string): Promise<boolean> {
  const res = await api.delete(`/api/patients/${id}`);
  return res !== null;
}

export async function updateTenantConfigApi(data: Record<string, unknown>): Promise<boolean> {
  const res = await api.post('/api/tenant/config', data);
  return res !== null;
}

export async function createAppointmentApi(data: { patientId: string, doctorId?: string, roomId?: string, startTime: string, durationMinutes: number }): Promise<Appointment | null> {
  return api.post<Appointment>('/api/appointments', data as Record<string, unknown>);
}

export async function updateAppointmentApi(id: string, data: Partial<Appointment>): Promise<boolean> {
  const res = await api.put(`/api/appointments/${id}`, data as Record<string, unknown>);
  return res !== null;
}

export async function deleteAppointmentApi(id: string): Promise<boolean> {
  const res = await api.delete(`/api/appointments/${id}`);
  return res !== null;
}

export async function fetchPatientRecordApi(id: string): Promise<Record<string, unknown> | null> {
  return api.get<Record<string, unknown>>(`/api/patients/${id}`);
}

export async function savePatientRecordApi(id: string, record: Record<string, unknown>): Promise<boolean> {
  const res = await api.put(`/api/patients/${id}`, {
    medicalRecord: record,
    nutritionalPlan: (record as Record<string, unknown>).nutritionPlan,
  } as Record<string, unknown>);
  return res !== null;
}

export async function generatePatientSummary(notes: string) {
  try {
    const { aiService } = await import('../services/aiService');
    return await aiService.summarizePatientHistory(notes);
  } catch {
    return null;
  }
}

export interface PatientDocument {
  id: string;
  originalName: string;
  mimeType: string;
  fileSize: number;
  filePath: string;
  createdAt: string;
}

export async function fetchPatientDocumentsApi(patientId: string): Promise<PatientDocument[]> {
  const res = await api.get<PatientDocument[]>(`/api/patients/${patientId}/documents`);
  return Array.isArray(res) ? res : [];
}

export async function uploadPatientDocumentApi(patientId: string, file: File): Promise<PatientDocument | null> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = async () => {
      const base64 = reader.result as string;
      const doc = await api.post<PatientDocument>(`/api/patients/${patientId}/documents`, {
        file: base64,
        fileName: file.name,
      });
      resolve(doc);
    };
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(file);
  });
}

export async function deletePatientDocumentApi(patientId: string, docId: string): Promise<boolean> {
  const res = await api.delete(`/api/patients/${patientId}/documents/${docId}`);
  return res !== null;
}
