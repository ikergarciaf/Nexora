import { Router } from 'express';
import { writeFile, mkdir, unlink } from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { requireAuth, requireRole, getTenantId } from '../middlewares/auth.ts';
import logger from '../services/logger.ts';
import prisma from '../db.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const uploadRouter = Router();

uploadRouter.use(requireAuth);

uploadRouter.post('/logo', requireRole(['OWNER', 'ADMIN']), async (req, res) => {
  try {
    const tenantId = getTenantId(req);

    const rawBody = req.body;
    if (!rawBody || typeof rawBody.image !== 'string' || !rawBody.image) return res.status(400).json({ error: 'No image provided' });
    if (rawBody.image.length > 7 * 1024 * 1024) return res.status(400).json({ error: 'La imagen codificada supera el límite permitido' });

    const allowedExtensions = ['png', 'jpeg', 'jpg', 'gif', 'webp'];
    const match = rawBody.image.match(/^data:image\/(png|jpeg|jpg|gif|webp);base64,/);
    if (!match) return res.status(400).json({ error: 'Formato de imagen no válido. Usa PNG, JPG, GIF o WebP' });

    if (!allowedExtensions.includes(match[1])) {
      return res.status(400).json({ error: 'Extensión de imagen no permitida' });
    }

    const extMap: Record<string, string> = { png: 'png', jpeg: 'jpg', jpg: 'jpg', gif: 'gif', webp: 'webp' };
    const ext = extMap[match[1]] || 'jpg';
    const base64Data = rawBody.image.replace(/^data:image\/\w+(;base64)?,/, '');
    const buffer = Buffer.from(base64Data, 'base64');
    if (buffer.length > 5 * 1024 * 1024) return res.status(400).json({ error: 'La imagen no puede superar 5MB' });

    const validSignature =
      (match[1] === 'png' && buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) ||
      ((match[1] === 'jpeg' || match[1] === 'jpg') && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) ||
      (match[1] === 'gif' && ['GIF87a', 'GIF89a'].includes(buffer.toString('ascii', 0, 6))) ||
      (match[1] === 'webp' && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP');
    if (!validSignature) return res.status(400).json({ error: 'El contenido del archivo no coincide con el formato de imagen declarado' });

    const filename = `logo-${tenantId}-${Date.now()}.${ext}`;
    const uploadDir = path.resolve(__dirname, '..', '..', 'public', 'uploads');

    await mkdir(uploadDir, { recursive: true });
    await writeFile(path.join(uploadDir, filename), buffer);

    const logoUrl = `/uploads/${filename}`;

    await prisma.tenant.update({
      where: { id: tenantId },
      data: { logoUrl },
    });

    logger.info({ tenantId, filename }, 'Logo uploaded');

    res.json({ logoUrl });
  } catch (error) {
    logger.error({ error }, 'Logo upload failed');
    res.status(500).json({ error: 'Upload failed' });
  }
});

uploadRouter.delete('/logo', requireRole(['OWNER', 'ADMIN']), async (req, res) => {
  try {
    const tenantId = getTenantId(req);

    const tenant = await prisma.tenant.findUnique({ where: { id: tenantId } });
    if (tenant?.logoUrl?.startsWith('/uploads/')) {
      const filename = path.basename(tenant.logoUrl);
      const uploadDir = path.resolve(__dirname, '..', '..', 'public', 'uploads');
      const filePath = path.join(uploadDir, filename);
      if (filePath.startsWith(uploadDir)) {
        await unlink(filePath).catch(() => {});
      } else {
        logger.warn({ tenantId, logoUrl: tenant.logoUrl }, 'Attempt to delete file outside uploads dir');
      }
    }

    await prisma.tenant.update({
      where: { id: tenantId },
      data: { logoUrl: null },
    });

    res.json({ success: true });
  } catch (error) {
    logger.error({ error }, 'Logo delete failed');
    res.status(500).json({ error: 'Delete failed' });
  }
});
