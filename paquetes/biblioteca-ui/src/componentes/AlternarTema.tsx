import React from 'react';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../contextos/ContextoTema';
import { motion } from 'framer-motion';

const AlternarTema: React.FC = () => {
    const { theme, toggleTheme } = useTheme();

    return (
        <motion.button
            onClick={toggleTheme}
            className="relative w-14 h-7 bg-gray-200 dark:bg-slate-700 rounded-full p-1 transition-colors duration-300"
            whileTap={{ scale: 0.95 }}
        >
            <motion.div
                className="w-5 h-5 bg-white dark:bg-slate-900 rounded-full shadow-md flex items-center justify-center"
                animate={{
                    x: theme === 'dark' ? 28 : 0
                }}
                transition={{ type: 'spring', stiffness: 500, damping: 30 }}
            >
                {theme === 'dark' ? (
                    <Moon size={12} className="text-primary-400" />
                ) : (
                    <Sun size={12} className="text-yellow-500" />
                )}
            </motion.div>
        </motion.button>
    );
};

export default AlternarTema;

