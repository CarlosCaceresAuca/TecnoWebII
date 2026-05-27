export interface RecomendacionDTO {
    id: number;
    tipo: string;
    productoId: number | null;
    productoNombre: string;
    mensaje: string;
    prioridad: number;
    fechaGeneracion: string;
}

export interface ResumenRecomendacionesDTO {
    recomendaciones: RecomendacionDTO[];
    datosHistoricos: Array<{
        mes: string;
        ganancias: number;
        numVentas?: number;
    }>;
    datosProyectados: Array<{
        mes: string;
        ganancias: number;
        proyectado: boolean;
    }>;
}

export interface FeedbackRequest {
    recomendacionId: number;
    rating: number;
    util: boolean;
    comentario?: string;
}

export interface ChatMessage {
    role: 'user' | 'assistant';
    content: string;
    timestamp: string;
}

export interface ChatRequest {
    mensaje: string;
    contexto?: string;
}

export interface ChatResponse {
    respuesta: string;
    timestamp: string;
}
