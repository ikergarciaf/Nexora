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
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [tenantConfig, setTenantConfig] = useState<Record<string, unknown> | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [statsRes, configRes] = await Promise.allSettled([
        api.get<DashboardStats>('/api/dashboard/stats'),
        api.get<Record<string, unknown>>('/api/tenant/config'),
      ]);
      if (configRes.status === 'fulfilled') setTenantConfig(configRes.value);
      if (statsRes.status === 'fulfilled') setStats(statsRes.value);
      const failure = configRes.status === 'rejected' ? configRes : statsRes.status === 'rejected' ? statsRes : null;
      if (failure) setError(failure.reason instanceof Error ? failure.reason.message : 'No se pudieron cargar todos los datos del panel.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al cargar los datos del dashboard');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return { stats, tenantConfig, isLoading, error, refreshData: fetchData };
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
