import { Router } from 'express';
import prisma from '../db.ts';
import { requireAuth, getTenantId, requireRole, validateUuidParam } from '../middlewares/auth.ts';
import logger from '../services/logger.ts';
import { validate, roomSchema, shiftSchema, shiftUpdateSchema } from '../validation.ts';

export const staffRouter = Router();

async function validateShiftReferences(tenantId: string, userId: string, roomId: string | null | undefined): Promise<string | null> {
  const membership = await prisma.tenantUser.findUnique({
    where: { userId_tenantId: { userId, tenantId } },
    select: { id: true },
  });
  if (!membership) return 'El profesional no pertenece a esta clínica';

  if (roomId) {
    const room = await prisma.room.findFirst({
      where: { id: roomId, tenantId },
      select: { id: true },
    });
    if (!room) return 'La sala no pertenece a esta clínica';
  }
  return null;
}

function parseShiftRange(startValue: unknown, endValue: unknown): { startTime: Date; endTime: Date } | null {
  if (typeof startValue !== 'string' || typeof endValue !== 'string') return null;
  const startTime = new Date(startValue);
  const endTime = new Date(endValue);
  if (!Number.isFinite(startTime.getTime()) || !Number.isFinite(endTime.getTime()) || endTime <= startTime) return null;
  if (endTime.getTime() - startTime.getTime() > 24 * 60 * 60 * 1000) return null;
  return { startTime, endTime };
}

staffRouter.use(requireAuth);

staffRouter.get('/users', async (req, res) => {
  try {
    const tenantUsers = await prisma.tenantUser.findMany({
      where: { tenantId: getTenantId(req) },
      include: { user: { select: { id: true, name: true, email: true } } },
    });
    const users = tenantUsers.map((tu) => ({
      id: tu.user.id,
      name: tu.user.name,
      email: tu.user.email,
      role: tu.role,
    }));
    res.json(users);
  } catch (err) {
    logger.error({ error: err }, 'Failed to fetch staff users');
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

staffRouter.get('/rooms', async (req, res) => {
  try {
    const rooms = await prisma.room.findMany({
      where: { tenantId: getTenantId(req) },
      orderBy: { name: 'asc' },
    });
    res.json(rooms);
  } catch (err) {
    logger.error({ error: err }, 'Failed to fetch rooms');
    res.status(500).json({ error: 'Failed to fetch rooms' });
  }
});

staffRouter.post('/rooms', requireRole(['OWNER', 'ADMIN']), validate(roomSchema), async (req, res) => {
  try {
    const { name } = req.body;
    if (!name) return res.status(400).json({ error: 'Name is required' });

    const newRoom = await prisma.room.create({
      data: { tenantId: getTenantId(req), name },
    });
    res.status(201).json(newRoom);
  } catch (err) {
    logger.error({ error: err }, 'Failed to create room');
    res.status(500).json({ error: 'Failed to create room' });
  }
});

staffRouter.put('/rooms/:id', validateUuidParam('id'), requireRole(['OWNER', 'ADMIN']), validate(roomSchema), async (req, res) => {
  try {
    const { name } = req.body;
    const updatedRoom = await prisma.room.update({
      where: { id: req.params.id, tenantId: getTenantId(req) },
      data: { name },
    });
    res.json(updatedRoom);
  } catch (err) {
    logger.error({ error: err }, 'Failed to update room');
    res.status(500).json({ error: 'Failed to update room' });
  }
});

staffRouter.delete('/rooms/:id', validateUuidParam('id'), requireRole(['OWNER', 'ADMIN']), async (req, res) => {
  try {
    await prisma.room.delete({
      where: { id: req.params.id, tenantId: getTenantId(req) },
    });
    res.json({ success: true });
  } catch (err) {
    logger.error({ error: err }, 'Failed to delete room');
    res.status(500).json({ error: 'Failed to delete room' });
  }
});

staffRouter.get('/shifts', async (req, res) => {
  try {
    const shifts = await prisma.shift.findMany({
      where: { tenantId: getTenantId(req) },
      include: { room: { select: { id: true, name: true } }, user: { select: { id: true, name: true } } },
      orderBy: { startTime: 'asc' },
    });
    res.json(shifts);
  } catch (err) {
    logger.error({ error: err }, 'Failed to fetch shifts');
    res.status(500).json({ error: 'Failed to fetch shifts' });
  }
});

staffRouter.post('/shifts', requireRole(['OWNER', 'ADMIN']), validate(shiftSchema), async (req, res) => {
  try {
    const { userId, roomId, startTime, endTime, type, notes } = req.body;
    if (typeof userId !== 'string' || typeof startTime !== 'string' || typeof endTime !== 'string') {
      return res.status(400).json({ error: 'userId, startTime y endTime son obligatorios' });
    }
    const tenantId = getTenantId(req);
    const range = parseShiftRange(startTime, endTime);
    if (!range) return res.status(400).json({ error: 'El horario del turno no es válido' });
    const referenceError = await validateShiftReferences(tenantId, userId, roomId || null);
    if (referenceError) return res.status(400).json({ error: referenceError });

    const newShift = await prisma.shift.create({
      data: {
        tenantId,
        userId,
        roomId: roomId || null,
        ...range,
        type: type || 'WORK',
        notes,
      },
      include: { room: { select: { id: true, name: true } }, user: { select: { id: true, name: true } } },
    });
    res.status(201).json(newShift);
  } catch (err) {
    logger.error({ error: err }, 'Failed to create shift');
    res.status(500).json({ error: 'Failed to create shift' });
  }
});

staffRouter.put('/shifts/:id', validateUuidParam('id'), requireRole(['OWNER', 'ADMIN']), validate(shiftUpdateSchema), async (req, res) => {
  try {
    const { userId, roomId, startTime, endTime, type, notes } = req.body;
    const tenantId = getTenantId(req);
    const existing = await prisma.shift.findFirst({
      where: { id: req.params.id, tenantId },
      select: { userId: true, roomId: true, startTime: true, endTime: true },
    });
    if (!existing) return res.status(404).json({ error: 'Turno no encontrado' });

    const effectiveUserId = userId ?? existing.userId;
    const effectiveRoomId = roomId !== undefined ? (roomId || null) : existing.roomId;
    const effectiveStart = startTime ?? existing.startTime.toISOString();
    const effectiveEnd = endTime ?? existing.endTime.toISOString();
    const range = parseShiftRange(effectiveStart, effectiveEnd);
    if (!range) return res.status(400).json({ error: 'El horario del turno no es válido' });
    const referenceError = await validateShiftReferences(tenantId, effectiveUserId, effectiveRoomId);
    if (referenceError) return res.status(400).json({ error: referenceError });

    const data: Record<string, unknown> = { ...range };
    if (userId !== undefined) data.userId = userId;
    if (roomId !== undefined) data.roomId = roomId || null;
    if (type) data.type = type;
    if (notes !== undefined) data.notes = notes;

    const updatedShift = await prisma.shift.update({
      where: { id: req.params.id, tenantId },
      data,
      include: { room: { select: { id: true, name: true } }, user: { select: { id: true, name: true } } },
    });
    res.json(updatedShift);
  } catch (err) {
    logger.error({ error: err }, 'Failed to update shift');
    res.status(500).json({ error: 'Failed to update shift' });
  }
});

staffRouter.delete('/shifts/:id', validateUuidParam('id'), requireRole(['OWNER', 'ADMIN']), async (req, res) => {
  try {
    await prisma.shift.delete({
      where: { id: req.params.id, tenantId: getTenantId(req) },
    });
    res.json({ success: true });
  } catch (err) {
    logger.error({ error: err }, 'Failed to delete shift');
    res.status(500).json({ error: 'Failed to delete shift' });
  }
});
