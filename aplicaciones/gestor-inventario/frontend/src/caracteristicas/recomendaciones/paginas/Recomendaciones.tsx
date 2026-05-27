
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { ThumbsUp, ThumbsDown, AlertCircle, TrendingUp, Package, Star } from 'lucide-react';
import { motion } from 'framer-motion';
import { recomendacionesService } from '../servicios/recomendacionesService';
import { AquaChat } from '../../../compartido/componentes/AquaChat';
import type { ChatMessage, RecomendacionDTO } from '@aqua/tipos-compartidos';

export const Recomendaciones = () => {
    const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
    const [isChatLoading, setIsChatLoading] = useState(false);
    const queryClient = useQueryClient();

    const { data: resumen, isLoading } = useQuery({
        queryKey: ['recomendaciones-resumen'],
        queryFn: () => recomendacionesService.obtenerResumen()
    });

    const feedbackMutation = useMutation({
        mutationFn: (feedback: { recomendacionId: number; rating: number; util: boolean }) =>
            recomendacionesService.enviarFeedback(feedback),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['recomendaciones-resumen'] });
        }
    });

    const handleSendMessage = async (message: string) => {
        const userMessage: ChatMessage = {
            role: 'user',
            content: message,
            timestamp: new Date().toISOString()
        };

        setChatMessages(prev => [...prev, userMessage]);
        setIsChatLoading(true);

        try {
            const response = await recomendacionesService.chat({
                mensaje: message,
                contexto: 'Usuario consultando sobre recomendaciones de inventario y ventas'
            });

            const assistantMessage: ChatMessage = {
                role: 'assistant',
                content: response.respuesta,
                timestamp: response.timestamp
            };

            setChatMessages(prev => [...prev, assistantMessage]);
        } catch {
            const errorMessage: ChatMessage = {
                role: 'assistant',
                content: 'Lo siento, hubo un error al procesar tu mensaje. Por favor intenta de nuevo.',
                timestamp: new Date().toISOString()
            };
            setChatMessages(prev => [...prev, errorMessage]);
        } finally {
            setIsChatLoading(false);
        }
    };

    const handleFeedback = (recomendacionId: number, util: boolean) => {
        feedbackMutation.mutate({
            recomendacionId,
            rating: util ? 5 : 2,
            util
        });
    };

    const getRecomendacionIcon = (tipo: string) => {
        switch (tipo) {
            case 'REORDENAR':
                return <AlertCircle className="w-5 h-5" />;
            case 'PROMOCIONAR':
                return <TrendingUp className="w-5 h-5" />;
            case 'BAJA_ROTACION':
                return <Package className="w-5 h-5" />;
            default:
                return <Star className="w-5 h-5" />;
        }
    };

    const getRecomendacionColor = (tipo: string) => {
        switch (tipo) {
            case 'REORDENAR':
                return 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400 border-red-200 dark:border-red-800';
            case 'PROMOCIONAR':
                return 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 border-green-200 dark:border-green-800';
            case 'BAJA_ROTACION':
                return 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400 border-yellow-200 dark:border-yellow-800';
            default:
                return 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-800';
        }
    };
    const datosGrafico = [
        ...(resumen?.datosHistoricos || []).map(d => ({ ...d, tipo: 'Historico' })),
        ...(resumen?.datosProyectados || []).map(d => ({ ...d, tipo: 'Proyectado' }))
    ];

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-2xl font-bold text-text-primary">Recomendaciones</h1>
                    <p className="text-sm text-text-secondary mt-1">
                        Analisis y predicciones generadas por Aqua
                    </p>
                </div>
            </div>

            {isLoading ? (
                <div className="text-center py-12">
                    <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500"></div>
                    <p className="mt-4 text-text-secondary">Generando recomendaciones...</p>
                </div>
            ) : (
                <>
                     <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <div className="space-y-4">
                            <h2 className="text-lg font-semibold text-text-primary">
                                Recomendaciones de Aqua
                            </h2>

                            {resumen?.recomendaciones && resumen.recomendaciones.length > 0 ? (
                                resumen.recomendaciones.map((rec: RecomendacionDTO, idx: number) => (
                                    <motion.div
                                        key={rec.id}
                                        initial={{ opacity: 0, y: 20 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ delay: idx * 0.1 }}
                                        className={`p-4 rounded-lg border-2 ${getRecomendacionColor(rec.tipo)}`}
                                    >
                                        <div className="flex items-start gap-3">
                                            <div className="mt-1">
                                                {getRecomendacionIcon(rec.tipo)}
                                            </div>
                                            <div className="flex-1">
                                                <div className="flex items-center gap-2 mb-2">
                                                    <span className="text-xs font-semibold uppercase tracking-wide">
                                                        {rec.tipo.replace('_', ' ')}
                                                    </span>
                                                    {rec.prioridad >= 4 && (
                                                        <span className="text-xs px-2 py-0.5 bg-bg-primary rounded-full border border-border">
                                                            Prioridad Alta
                                                        </span>
                                                    )}
                                                </div>
                                                <p className="text-sm leading-relaxed">{rec.mensaje}</p>

                                                <div className="flex items-center gap-2 mt-3 pt-3 border-t border-current/20">
                                                    <span className="text-xs opacity-75">Fue util esta recomendacion?</span>
                                                    <button
                                                        onClick={() => handleFeedback(rec.id, true)}
                                                        className="p-1 hover:bg-bg-tertiary rounded transition-colors"
                                                        title="Util"
                                                    >
                                                        <ThumbsUp size={14} />
                                                    </button>
                                                    <button
                                                        onClick={() => handleFeedback(rec.id, false)}
                                                        className="p-1 hover:bg-bg-tertiary rounded transition-colors"
                                                        title="No util"
                                                    >
                                                        <ThumbsDown size={14} />
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    </motion.div>
                                ))
                            ) : (
                                <div className="text-center py-8 text-text-tertiary">
                                    No hay recomendaciones en este momento
                                </div>
                            )}
                        </div>

                         <div className="h-[600px]">
                            <AquaChat
                                messages={chatMessages}
                                onSendMessage={handleSendMessage}
                                isLoading={isChatLoading}
                            />
                        </div>
                    </div>

                     <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
                         <div className="bg-bg-secondary p-6 rounded-xl shadow-sm border border-border">
                            <h3 className="text-lg font-semibold mb-4 text-text-primary">
                                Tendencia Actual de Ganancias
                            </h3>
                            <div className="h-80">
                                <ResponsiveContainer width="100%" height="100%">
                                    <LineChart data={resumen?.datosHistoricos || []}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#374151" opacity={0.1} />
                                        <XAxis
                                            dataKey="mes"
                                            stroke="#9ca3af"
                                            tick={{ fill: '#9ca3af', fontSize: 12 }}
                                        />
                                        <YAxis
                                            stroke="#9ca3af"
                                            tick={{ fill: '#9ca3af', fontSize: 12 }}
                                        />
                                        <Tooltip
                                            contentStyle={{
                                                backgroundColor: 'var(--bg-secondary)',
                                                border: '1px solid var(--border-color)',
                                                borderRadius: '8px',
                                                color: 'var(--text-primary)'
                                            }}
                                        />
                                        <Legend />
                                        <Line
                                            type="monotone"
                                            dataKey="ganancias"
                                            stroke="#0ea5e9"
                                            strokeWidth={2}
                                            dot={{ fill: '#0ea5e9', r: 4 }}
                                            name="Ganancias (Bs)"
                                        />
                                    </LineChart>
                                </ResponsiveContainer>
                            </div>
                        </div>

                         <div className="bg-bg-secondary p-6 rounded-xl shadow-sm border border-border">
                            <h3 className="text-lg font-semibold mb-4 text-text-primary">
                                Proyeccion a 6 Meses
                            </h3>
                            <div className="h-80">
                                <ResponsiveContainer width="100%" height="100%">
                                    <LineChart data={datosGrafico}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#374151" opacity={0.1} />
                                        <XAxis
                                            dataKey="mes"
                                            stroke="#9ca3af"
                                            tick={{ fill: '#9ca3af', fontSize: 12 }}
                                        />
                                        <YAxis
                                            stroke="#9ca3af"
                                            tick={{ fill: '#9ca3af', fontSize: 12 }}
                                        />
                                        <Tooltip
                                            contentStyle={{
                                                backgroundColor: 'var(--bg-secondary)',
                                                border: '1px solid var(--border-color)',
                                                borderRadius: '8px',
                                                color: 'var(--text-primary)'
                                            }}
                                        />
                                        <Legend />
                                        <Line
                                            type="monotone"
                                            dataKey="ganancias"
                                            stroke="#10b981"
                                            strokeWidth={2}
                                            strokeDasharray="5 5"
                                            dot={{ fill: '#10b981', r: 4 }}
                                            name="Proyeccion (Bs)"
                                        />
                                    </LineChart>
                                </ResponsiveContainer>
                            </div>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
};
