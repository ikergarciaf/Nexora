import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AiService } from '../../services/aiService';
import { api } from '../../services/httpClient';

vi.mock('../../services/httpClient', () => ({
  api: {
    post: vi.fn(),
  },
}));

describe('AiService', () => {
  const service = new AiService();
  const mockPost = vi.mocked(api.post);

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('throws when API returns error for summarize', async () => {
    mockPost.mockRejectedValue(new Error('API error'));
    await expect(service.summarizePatientHistory('test notes')).rejects.toThrow('API error');
    expect(mockPost).toHaveBeenCalledWith('/api/ai/summarize', { notes: 'test notes' });
  });

  it('returns result on successful summarize', async () => {
    mockPost.mockResolvedValue({ result: 'Summary text' });
    const result = await service.summarizePatientHistory('test notes');
    expect(result).toBe('Summary text');
  });

  it('throws when API returns error for risk prediction', async () => {
    mockPost.mockRejectedValue(new Error('API error'));
    await expect(service.predictNoShowRisk(['tag1', 'tag2'])).rejects.toThrow('API error');
    expect(mockPost).toHaveBeenCalledWith('/api/ai/no-show-risk', { tags: ['tag1', 'tag2'] });
  });

  it('returns risk data on successful prediction', async () => {
    const riskData = { riskLevel: 'Alto', score: 0.8, reason: 'Multiple cancellations' };
    mockPost.mockResolvedValue(riskData);
    const result = await service.predictNoShowRisk(['tag1']);
    expect(result).toEqual(riskData);
  });

  it('throws if risk data is empty', async () => {
    mockPost.mockResolvedValue(null);
    await expect(service.predictNoShowRisk(['tag1'])).rejects.toThrow('No se pudo determinar el riesgo de inasistencia');
  });

  it('calls whatsapp-draft endpoint', async () => {
    mockPost.mockResolvedValue({ result: 'Draft message' });
    const result = await service.generateWhatsAppDraft('John', 'Limpieza', '10:00', 'reminder');
    expect(result).toBe('Draft message');
    expect(mockPost).toHaveBeenCalledWith('/api/ai/whatsapp-draft', {
      patientName: 'John', appointmentType: 'Limpieza', time: '10:00', goal: 'reminder',
    });
  });

  it('calls chat endpoint', async () => {
    mockPost.mockResolvedValue({ result: 'Chat reply' });
    const result = await service.generateChatbotReply('Hola', 'Historial del paciente');
    expect(result).toBe('Chat reply');
    expect(mockPost).toHaveBeenCalledWith('/api/ai/chat', { message: 'Hola', context: 'Historial del paciente' });
  });
});
