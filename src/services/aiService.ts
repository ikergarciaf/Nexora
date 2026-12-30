import { api } from './httpClient.ts';

interface AiSummaryResponse {
  result?: string;
}

interface NoShowRiskResponse {
  riskLevel: string;
  score: number;
  reason: string;
}

export class AiService {
  async summarizePatientHistory(notes: string): Promise<string> {
    const data: AiSummaryResponse = await api.post('/api/ai/summarize', { notes });
    return data?.result || '';
  }

  async generateWhatsAppDraft(patientName: string, appointmentType: string, time: string, goal: 'reminder' | 'follow_up' | 'reactivation'): Promise<string> {
    const data: AiSummaryResponse = await api.post('/api/ai/whatsapp-draft', { patientName, appointmentType, time, goal });
    return data?.result || '';
  }

  async predictNoShowRisk(patientHistoryTags: string[]): Promise<NoShowRiskResponse> {
    const data: NoShowRiskResponse = await api.post('/api/ai/no-show-risk', { tags: patientHistoryTags });
    if (!data) throw new Error('No se pudo determinar el riesgo de inasistencia');
    return data;
  }

  async generateChatbotReply(message: string, context: string): Promise<string> {
    const data: AiSummaryResponse = await api.post('/api/ai/chat', { message, context });
    return data?.result || '';
  }
}

export const aiService = new AiService();
