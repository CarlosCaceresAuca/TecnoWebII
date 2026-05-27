import React, { useState, useEffect, useRef } from 'react';
import { Mic, MicOff, MessageSquare, X, Play, Loader2 } from 'lucide-react';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';

export const VoiceAssistant = () => {
    const [isOpen, setIsOpen] = useState(false);
    const [isListening, setIsListening] = useState(false);
    const [isSpeaking, setIsSpeaking] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [messages, setMessages] = useState<{ role: 'user' | 'model', text: string }[]>([
        { role: 'model', text: '¡Hola! Soy Belén, tu asistente virtual. ¿En qué puedo ayudarte hoy?' }
    ]);

    const recognitionRef = useRef<any>(null);
    const synthRef = useRef<SpeechSynthesis>(window.speechSynthesis);

    useEffect(() => {
        if ('webkitSpeechRecognition' in window) {
            const recognition = new (window as any).webkitSpeechRecognition();
            recognition.continuous = false;
            recognition.lang = 'es-ES';
            recognition.interimResults = false;

            recognition.onresult = (event: any) => {
                const text = event.results[0][0].transcript;
                handleUserMessage(text);
                setIsListening(false);
            };

            recognition.onerror = (event: any) => {
                console.error('Speech recognition error', event.error);
                setIsListening(false);
            };

            recognition.onend = () => {
                setIsListening(false);
            }

            recognitionRef.current = recognition;
        }
    }, []);

    const toggleListening = () => {
        if (isListening) {
            recognitionRef.current?.stop();
        } else {
            recognitionRef.current?.start();
            setIsListening(true);
        }
    };

    const handleUserMessage = async (text: string) => {
        setMessages(prev => [...prev, { role: 'user', text }]);
        setIsLoading(true);

        try {
            // Using backend running on port 3000
            const response = await axios.post('http://localhost:3000/api/chat', { message: text });
            const reply = response.data.reply;

            setMessages(prev => [...prev, { role: 'model', text: reply }]);
            speak(reply);
        } catch (error) {
            console.error(error);
            setMessages(prev => [...prev, { role: 'model', text: 'Lo siento, tuve un problema al conectarme. Intenta de nuevo.' }]);
        } finally {
            setIsLoading(false);
        }
    };

    const speak = (text: string) => {
        if (synthRef.current) {
            synthRef.current.cancel();
            const utterance = new SpeechSynthesisUtterance(text);
            utterance.lang = 'es-ES';
            utterance.onstart = () => setIsSpeaking(true);
            utterance.onend = () => setIsSpeaking(false);
            synthRef.current.speak(utterance);
        }
    };

    return (
        <>
            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: 50, scale: 0.9 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 50, scale: 0.9 }}
                        className="fixed bottom-24 right-6 w-80 md:w-96 bg-white dark:bg-slate-800 rounded-2xl shadow-2xl overflow-hidden z-50 flex flex-col max-h-[600px] border border-gray-100 dark:border-slate-700"
                    >
                        {/* Header */}
                        <div className="bg-gradient-to-r from-primary-500 to-indigo-600 p-4 text-white flex justify-between items-center">
                            <div className="flex items-center gap-3">
                                <div className="bg-white/20 p-2 rounded-full">
                                    <MessageSquare size={20} />
                                </div>
                                <div>
                                    <h3 className="font-bold">Belén</h3>
                                    <p className="text-xs text-white/80">Asistente Virtual</p>
                                </div>
                            </div>
                            <button onClick={() => setIsOpen(false)} className="hover:bg-white/20 p-1 rounded-full"><X size={20} /></button>
                        </div>

                        {/* Messages Area - Voice Only, minimal text */}
                        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50 dark:bg-slate-900/50 flex flex-col items-center justify-center">
                            {messages.length === 0 && (
                                <div className="text-center text-slate-400 p-4">
                                    <p>Presiona el micrófono para empezar a hablar</p>
                                </div>
                            )}

                            {/* Show only last 2-3 messages to keep it focused like Siri/Google Assistant */}
                            {messages.slice(-3).map((msg, i) => (
                                <motion.div
                                    key={i}
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    className={`w-full p-4 rounded-2xl text-center ${msg.role === 'user'
                                            ? 'bg-primary-50 dark:bg-primary-900/20 text-primary-800 dark:text-primary-200'
                                            : 'bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 shadow-sm border border-slate-100 dark:border-slate-600'
                                        }`}
                                >
                                    <p className="text-sm font-medium mb-1 opacity-70">{msg.role === 'user' ? 'Tú dijiste:' : 'Belén:'}</p>
                                    <p className="text-lg">{msg.text}</p>
                                </motion.div>
                            ))}

                            {isLoading && (
                                <div className="flex flex-col items-center gap-2 mt-4">
                                    <Loader2 className="animate-spin text-primary-500" size={32} />
                                    <p className="text-xs text-slate-400">Pensando...</p>
                                </div>
                            )}

                            {isSpeaking && (
                                <div className="flex gap-1 h-3 items-center justify-center mt-2">
                                    <motion.div animate={{ height: [4, 12, 4] }} transition={{ repeat: Infinity, duration: 0.5 }} className="w-1 bg-primary-500 rounded-full" />
                                    <motion.div animate={{ height: [4, 16, 4] }} transition={{ repeat: Infinity, duration: 0.5, delay: 0.1 }} className="w-1 bg-primary-500 rounded-full" />
                                    <motion.div animate={{ height: [4, 12, 4] }} transition={{ repeat: Infinity, duration: 0.5, delay: 0.2 }} className="w-1 bg-primary-500 rounded-full" />
                                </div>
                            )}
                        </div>

                        {/* Controls - Voice Only */}
                        <div className="p-6 bg-white dark:bg-slate-800 border-t border-gray-100 dark:border-slate-700 flex flex-col items-center gap-4">
                            <button
                                onClick={toggleListening}
                                className={`p-6 rounded-full transition-all shadow-xl transform hover:scale-105 active:scale-95 ${isListening
                                        ? 'bg-red-500 text-white animate-pulse ring-4 ring-red-200 dark:ring-red-900'
                                        : 'bg-gradient-to-r from-primary-500 to-indigo-600 text-white hover:shadow-primary-500/30 ring-4 ring-transparent hover:ring-primary-100 dark:hover:ring-primary-900'
                                    }`}
                            >
                                {isListening ? <MicOff size={32} /> : <Mic size={32} />}
                            </button>
                            <p className="text-xs text-slate-400 font-medium">
                                {isListening ? 'Te estoy escuchando...' : 'Toca el micrófono para hablar'}
                            </p>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                onClick={() => setIsOpen(!isOpen)}
                className="fixed bottom-6 right-6 bg-gradient-to-r from-primary-500 to-indigo-600 text-white p-4 rounded-full shadow-lg shadow-primary-500/40 z-50 flex items-center gap-2 pr-6"
            >
                <MessageSquare size={24} />
                <span className="font-semibold hidden md:inline">Hablar con Belén</span>
            </motion.button>
        </>
    );
};
