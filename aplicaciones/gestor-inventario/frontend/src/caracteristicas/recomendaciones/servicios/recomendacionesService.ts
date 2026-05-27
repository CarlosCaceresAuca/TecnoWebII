import { api } from '../../../compartido/servicios/api';
import type { ResumenRecomendacionesDTO, FeedbackRequest, ChatRequest, ChatResponse } from '@aqua/tipos-compartidos';

export const recomendacionesService = {
    async obtenerResumen(): Promise<ResumenRecomendacionesDTO> {
        const response = await api.get<ResumenRecomendacionesDTO>('/recomendaciones/resumen');
        return response.data;
    },

    async enviarFeedback(feedback: FeedbackRequest): Promise<string> {
        const response = await api.post<string>('/recomendaciones/feedback', feedback);
        return response.data;
    },

    async chat(request: ChatRequest): Promise<ChatResponse> {
        const response = await api.post<ChatResponse>('/recomendaciones/chat', request);
        return response.data;
    }
};
