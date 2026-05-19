import { api } from './httpClient.ts';

async function apiPost(path: string, body: any): Promise<any> {
  return api.post(`/api/ai${path}`, body);
}

export class AiService {
  async summarizePatientHistory(notes: string): Promise<string> {
    const data = await apiPost('/summarize', { notes });
    return data?.result || '';
  }

  async generateWhatsAppDraft(patientName: string, appointmentType: string, time: string, goal: 'reminder' | 'follow_up' | 'reactivation'): Promise<string> {
    const data = await apiPost('/whatsapp-draft', { patientName, appointmentType, time, goal });
    return data?.result || '';
  }

  async predictNoShowRisk(patientHistoryTags: string[]): Promise<{ riskLevel: string; score: number; reason: string }> {
    const data = await apiPost('/no-show-risk', { tags: patientHistoryTags });
    if (!data) throw new Error('No se pudo determinar el riesgo de inasistencia');
    return data;
  }

  async generateChatbotReply(message: string, context: string): Promise<string> {
    const data = await apiPost('/chat', { message, context });
    return data?.result || '';
  }
}

export const aiService = new AiService();
