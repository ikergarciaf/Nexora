import { useState, useEffect, useCallback } from 'react';
import { api } from '../services/httpClient';

export interface Patient {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  tags: string[];
  lastVisit?: string | null;
  createdAt?: string;
}

export interface Appointment {
  id: string;
  patientName: string;
  patientId: string;
  type: string;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  doctorId?: string | null;
  roomId?: string | null;
  room: string;
  status: string;
  aiAlert?: boolean;
  aiScore?: number;
  aiAlertReason?: string | null;
  patient?: { id: string; fullName: string; email?: string; phone?: string };
  treatment?: { id: string; name: string; duration?: number; price?: number };
}

export interface DashboardStats {
  appointmentsThisWeek: number;
  activePatients: number;
  noShowRate: number;
  todayAppointments: number;
  patientsNeedingFollowUp: number;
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
      const [patientsRes, appointmentsRes, statsRes, configRes] = await Promise.all([
        api.get<Patient[] | { data: Patient[] }>('/api/patients'),
        api.get<Appointment[] | { data: Appointment[] }>('/api/appointments?limit=100'),
        api.get<DashboardStats>('/api/dashboard/stats'),
        api.get<Record<string, unknown>>('/api/tenant/config'),
      ]);

      if (patientsRes) setPatients(Array.isArray(patientsRes) ? patientsRes : (patientsRes as { data: Patient[] }).data || []);
      if (appointmentsRes) {
        const rawAppointments = Array.isArray(appointmentsRes) ? appointmentsRes : (appointmentsRes as { data: Appointment[] }).data || [];
        const mapped = (rawAppointments as unknown as Array<Record<string, unknown>>).map((apt) => {
          const startTime = apt.startTime as string;
          const endTime = apt.endTime as string;
          const calculatedDuration = (new Date(endTime).getTime() - new Date(startTime).getTime()) / 60000;
          const aiScore = Number(apt.aiConflictScore) || 0;
          return {
            id: apt.id as string,
            patientId: apt.patientId as string,
            patientName: (apt.patient as { fullName?: string } | undefined)?.fullName || (apt.patientName as string) || '',
            type: (apt.treatment as { name?: string } | undefined)?.name || (apt.type as string) || '',
            startTime,
            endTime,
            durationMinutes: Number(apt.durationMinutes) || (Number.isFinite(calculatedDuration) && calculatedDuration > 0 ? calculatedDuration : 30),
            doctorId: (apt.doctorId as string | null | undefined) ?? null,
            roomId: (apt.roomId as string | null | undefined) ?? null,
            room: (apt.room as { name?: string } | undefined)?.name || (apt.room as string) || '',
            status: apt.status as string,
            aiAlert: aiScore > 0.5,
            aiScore,
            aiAlertReason: (apt.aiAlertReason as string | null | undefined) ?? null,
            patient: apt.patient as Appointment['patient'],
            treatment: apt.treatment as Appointment['treatment'],
          };
        });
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
