import { Router } from 'express';
import { writeFile, mkdir, unlink } from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { requireAuth, getTenantId } from '../middlewares/auth.ts';
import logger from '../services/logger.ts';
import prisma from '../db.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const documentRouter = Router({ mergeParams: true });

documentRouter.use(requireAuth);

documentRouter.get('/', async (req, res) => {
  try {
    const tenantId = getTenantId(req);
    const patientId = (req.params as Record<string, string>).patientId;

    const docs = await prisma.patientDocument.findMany({
      where: { patientId, tenantId },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        originalName: true,
        mimeType: true,
        fileSize: true,
        filePath: true,
        createdAt: true,
      },
    });

    res.json(docs);
  } catch (error) {
    logger.error({ error }, 'Failed to fetch patient documents');
    res.status(500).json({ error: 'Failed to fetch documents' });
  }
});

documentRouter.post('/', async (req, res) => {
  try {
    const tenantId = getTenantId(req);
    const patientId = (req.params as Record<string, string>).patientId;
    const { file, fileName } = req.body;

    if (!file || !fileName) {
      return res.status(400).json({ error: 'file (base64) and fileName are required' });
    }

    const matches = file.match(/^data:([^;]+);base64,(.+)$/);
    if (!matches) {
      return res.status(400).json({ error: 'Invalid file format. Use base64 data URI.' });
    }

    const mimeType = matches[1];
    const base64Data = matches[2];
    const buffer = Buffer.from(base64Data, 'base64');

    const allowedMimes: Record<string, string[]> = {
      'application/pdf': ['.pdf'],
      'image/jpeg': ['.jpg', '.jpeg', '.jpe'],
      'image/jpg': ['.jpg', '.jpeg'],
      'image/png': ['.png'],
      'image/webp': ['.webp'],
      'image/gif': ['.gif'],
    };

    const allowedExt = path.extname(fileName).toLowerCase();
    const validExts = allowedMimes[mimeType];
    if (!validExts || !validExts.includes(allowedExt)) {
      return res.status(400).json({ error: `Tipo de archivo no permitido: ${mimeType} con extensión ${allowedExt}` });
    }

    const ext = allowedExt || (mimeType === 'application/pdf' ? '.pdf' : '.jpg');
    const storedName = `patient-${patientId}-${Date.now()}${ext}`;
    const uploadDir = path.resolve(__dirname, '..', '..', 'public', 'uploads', 'documents');

    await mkdir(uploadDir, { recursive: true });
    await writeFile(path.join(uploadDir, storedName), buffer);

    const filePath = `/uploads/documents/${storedName}`;

    const doc = await prisma.patientDocument.create({
      data: {
        tenantId,
        patientId,
        filePath,
        originalName: fileName,
        mimeType,
        fileSize: buffer.length,
      },
    });

    logger.info({ tenantId, patientId, fileName }, 'Patient document uploaded');

    res.status(201).json(doc);
  } catch (error) {
    logger.error({ error }, 'Patient document upload failed');
    res.status(500).json({ error: 'Upload failed' });
  }
});

documentRouter.delete('/:docId', async (req, res) => {
  try {
    const tenantId = getTenantId(req);
    const p = req.params as Record<string, string>;
    const patientId = p.patientId;
    const docId = p.docId;

    const doc = await prisma.patientDocument.findFirst({
      where: { id: docId, patientId, tenantId },
    });

    if (!doc) {
      return res.status(404).json({ error: 'Document not found' });
    }

    const filename = path.basename(doc.filePath);
    const uploadDir = path.resolve(__dirname, '..', '..', 'public', 'uploads', 'documents');
    const absolutePath = path.join(uploadDir, filename);
    if (absolutePath.startsWith(uploadDir)) {
      await unlink(absolutePath).catch(() => {});
    } else {
      logger.warn({ tenantId, docId, filePath: doc.filePath }, 'Attempt to delete file outside uploads dir');
    }

    await prisma.patientDocument.delete({
      where: { id: docId },
    });

    res.json({ success: true });
  } catch (error) {
    logger.error({ error }, 'Failed to delete patient document');
    res.status(500).json({ error: 'Delete failed' });
  }
});
