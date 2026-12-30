import { useState, useCallback } from 'react';
import { api } from '../services/httpClient';

export interface StaffUser {
  id: string;
  name: string;
  role: string;
  email?: string;
}

export interface StaffRoom {
  id: string;
  name: string;
}

export interface StaffShift {
  id: string;
  userId: string;
  roomId?: string;
  startTime: string;
  endTime: string;
  type: string;
  notes?: string;
}

export function useStaffData() {
  const [users, setUsers] = useState<StaffUser[]>([]);
  const [rooms, setRooms] = useState<StaffRoom[]>([]);
  const [shifts, setShifts] = useState<StaffShift[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStaffData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [usersData, roomsData, shiftsData] = await Promise.all([
        api.get<StaffUser[]>('/api/staff/users'),
        api.get<StaffRoom[]>('/api/staff/rooms'),
        api.get<StaffShift[]>('/api/staff/shifts'),
      ]);
      if (usersData) setUsers(Array.isArray(usersData) ? usersData : []);
      if (roomsData) setRooms(Array.isArray(roomsData) ? roomsData : []);
      if (shiftsData) setShifts(Array.isArray(shiftsData) ? shiftsData : []);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Error al cargar datos del personal';
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  return { users, rooms, shifts, isLoading, error, refreshStaffData: fetchStaffData };
}

async function apiPost(path: string, body: Record<string, unknown>) {
  return api.post(path, body);
}

async function apiDelete(path: string) {
  return api.delete(path);
}

async function apiPut(path: string, body: Record<string, unknown>) {
  return api.put(path, body);
}

export async function createShiftApi(data: Record<string, unknown>) {
  const res = await apiPost('/api/staff/shifts', data);
  if (!res) throw new Error('Error al crear el turno');
  return res;
}

export async function deleteShiftApi(id: string) {
  const res = await apiDelete(`/api/staff/shifts/${id}`);
  if (!res) throw new Error('Error al eliminar el turno');
  return res;
}

export async function updateShiftApi(id: string, data: Record<string, unknown>) {
  const res = await apiPut(`/api/staff/shifts/${id}`, data);
  if (!res) throw new Error('Error al actualizar el turno');
  return res;
}

export async function createRoomApi(data: Record<string, unknown>) {
  const res = await apiPost('/api/staff/rooms', data);
  if (!res) throw new Error('Error al crear la sala');
  return res;
}

export async function updateRoomApi(id: string, data: Record<string, unknown>) {
  const res = await apiPut(`/api/staff/rooms/${id}`, data);
  if (!res) throw new Error('Error al actualizar la sala');
  return res;
}

export async function deleteRoomApi(id: string) {
  const res = await apiDelete(`/api/staff/rooms/${id}`);
  if (!res) throw new Error('Error al eliminar la sala');
  return res;
}
