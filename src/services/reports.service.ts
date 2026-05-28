import api from './api';

export const REPORT_REASONS = [
  { value: 'desnudos', label: 'Desnudos o contenido sexual' },
  { value: 'violencia', label: 'Violencia o contenido peligroso' },
  { value: 'ofensivo', label: 'Contenido ofensivo o de odio' },
  { value: 'contenido_ilegal', label: 'Contenido ilegal' },
  { value: 'spam', label: 'Spam o engaño' },
] as const;

export type ReportReason = typeof REPORT_REASONS[number]['value'];
export type ReportTargetType = 'product' | 'user' | 'store';
export type ReportStatus = 'pending' | 'reviewed' | 'dismissed';

export interface Report {
  _id: string;
  reporter: { _id: string; name: string; email: string; role: string };
  targetType: ReportTargetType;
  targetId: string;
  reason: ReportReason;
  description?: string;
  status: ReportStatus;
  createdAt: string;
}

export const reportsService = {
  create: async (data: {
    targetType: ReportTargetType;
    targetId: string;
    reason: ReportReason;
    description?: string;
  }): Promise<void> => {
    await api.post('/reports', data);
  },

  getAll: async (status?: ReportStatus): Promise<Report[]> => {
    const params = status ? { status } : {};
    const { data } = await api.get<{ reports: Report[] }>('/reports', { params });
    return data.reports ?? [];
  },

  updateStatus: async (id: string, status: ReportStatus): Promise<Report> => {
    const { data } = await api.patch<{ report: Report }>(`/reports/${id}/status`, { status });
    return data.report;
  },

  delete: async (id: string): Promise<void> => {
    await api.delete(`/reports/${id}`);
  },
};
