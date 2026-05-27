import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { ShoppingBag, Loader2 } from 'lucide-react';
import { motion } from 'framer-motion';

export const Products = () => {
    const [products, setProducts] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchProducts = async () => {
            try {
                // Determine API URL based on environment or default to localhost
                const apiUrl = 'http://localhost:3000/api/public/products';
                const response = await axios.get(apiUrl);
                setProducts(response.data);
                if (loading) setLoading(false);
            } catch (error) {
                console.error("Error fetching products", error);
                if (loading) setLoading(false);
            }
        };

        fetchProducts(); // Initial fetch

        // Poll every 5 seconds to keep data fresh without reloading
        const interval = setInterval(fetchProducts, 5000);

        return () => clearInterval(interval);
    }, []);

    if (loading) return (
        <div className="flex justify-center py-20">
            <Loader2 className="animate-spin text-primary-500" size={40} />
        </div>
    );

    return (
        <div className="container mx-auto px-6 py-12" id="productos">
            <div className="text-center mb-12">
                <h2 className="text-3xl font-bold text-slate-800 mb-4">Nuestros Productos</h2>
                <p className="text-slate-600 max-w-2xl mx-auto">Explora nuestra colección de fragancias exclusivas. Solo mostramos productos con disponibilidad inmediata.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
                {products.map((p, i) => (
                    <motion.div
                        key={p.id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.1 }}
                        className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden border border-slate-100 dark:border-slate-700 group"
                    >
                        {/* Image Placeholder */}
                        <div className="h-48 bg-slate-100 dark:bg-slate-700 relative overflow-hidden group">
                            {/* Use a placeholder image from a list of nice perfume images */}
                            <img
                                src={[
                                    "https://images.unsplash.com/photo-1541643600914-78b084683601?q=80&w=400&auto=format&fit=crop",
                                    "https://images.unsplash.com/photo-1594035910387-406691aa9303?q=80&w=400&auto=format&fit=crop",
                                    "https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?q=80&w=400&auto=format&fit=crop",
                                    "https://images.unsplash.com/photo-1588405748880-12d1d2a59f75?q=80&w=400&auto=format&fit=crop",
                                    "https://images.unsplash.com/photo-1523293188086-b5fa52993429?q=80&w=400&auto=format&fit=crop"
                                ][i % 5]}
                                alt={p.nombre}
                                className="w-full h-full object-cover transform group-hover:scale-110 transition-transform duration-700"
                            />
                            <div className="absolute inset-0 bg-black/10 group-hover:bg-black/0 transition-colors" />
                            {p.stock > 0 ? (
                                <span className="absolute top-3 right-3 bg-green-500 text-white text-xs font-bold px-2 py-1 rounded-full shadow-sm">
                                    Stock: {p.stock}
                                </span>
                            ) : (
                                <span className="absolute top-3 right-3 bg-red-500 text-white text-xs font-bold px-2 py-1 rounded-full shadow-sm animate-pulse">
                                    Agotado
                                </span>
                            )}
                        </div>

                        <div className="p-6">
                            <h3 className="font-bold text-lg text-slate-800 dark:text-white mb-2 truncate">{p.nombre}</h3>
                            <p className="text-slate-500 dark:text-slate-400 text-sm mb-4 line-clamp-2">{p.descripcion || 'Una fragancia única que resalta tu elegancia y personalidad.'}</p>

                            <div className="flex items-center justify-between mt-auto">
                                <span className="text-xl font-bold text-primary-600">{Number(p.precio).toFixed(2)} Bs</span>
                                <button
                                    disabled={!p.stock || p.stock <= 0}
                                    className={`px-4 py-2 text-white text-sm font-medium rounded-lg transition-all shadow-lg shadow-primary-500/20 translate-y-0 ${p.stock > 0
                                        ? 'bg-slate-900 hover:bg-primary-600 cursor-pointer'
                                        : 'bg-slate-300 cursor-not-allowed opacity-50'
                                        }`}
                                >
                                    {p.stock > 0 ? 'Reservar' : 'Sin Stock'}
                                </button>
                            </div>
                        </div>
                    </motion.div>
                ))}
            </div>
        </div>
    );
};
