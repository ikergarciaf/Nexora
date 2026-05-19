import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AiService } from '../../services/aiService';

describe('AiService', () => {
  const service = new AiService();

  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
  });

  it('throws on network error for summarize', async () => {
    vi.mocked(fetch).mockRejectedValue(new Error('Network error'));
    await expect(service.summarizePatientHistory('test notes')).rejects.toThrow('Network error');
  });

  it('throws on network error for risk prediction', async () => {
    vi.mocked(fetch).mockRejectedValue(new Error('Network error'));
    await expect(service.predictNoShowRisk(['tag1'])).rejects.toThrow('Network error');
  });
});
