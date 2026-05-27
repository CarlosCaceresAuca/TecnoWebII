import React from 'react';
import { Products } from './components/Products';
import { VoiceAssistant } from './components/VoiceAssistant';
import { Sparkles, ArrowRight, Facebook, Phone, MapPin, Moon, Sun } from 'lucide-react';
import { ThemeProvider, useTheme, FondoAnimado, AlternarTema } from '@aqua/biblioteca-ui';

function AppContent() {
    const { theme, toggleTheme } = useTheme();
    const isDark = theme === 'dark';

    const scrollToSection = (id: string) => {
        const element = document.getElementById(id);
        if (element) {
            element.scrollIntoView({ behavior: 'smooth' });
        }
    };

    return (
        <div className="min-h-screen bg-bg-primary dark:bg-bg-primary font-sans text-text-primary dark:text-text-primary transition-colors duration-300">
            <FondoAnimado />
            {/* Navbar */}
            <nav className="fixed w-full bg-bg-secondary/80 dark:bg-bg-secondary/80 backdrop-blur-md z-40 border-b border-border dark:border-border transition-colors duration-300">
                <div className="container mx-auto px-6 h-16 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <Sparkles className="text-primary-500" />
                        <span className="font-bold text-xl tracking-tight text-text-primary">Aqua de Belén</span>
                    </div>
                    <div className="hidden md:flex gap-8 text-sm font-medium text-text-secondary">
                        <button onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} className="hover:text-primary-500 transition-colors">Inicio</button>
                        <button onClick={() => scrollToSection('productos')} className="hover:text-primary-500 transition-colors">Productos</button>
                        <button onClick={() => scrollToSection('contacto')} className="hover:text-primary-500 transition-colors">Contacto</button>
                    </div>
                    <div className="flex items-center gap-4">
                        <AlternarTema />
                        <button
                            onClick={() => scrollToSection('productos')}
                            className="bg-primary-600 text-white px-5 py-2 rounded-full text-sm font-medium hover:bg-primary-700 transition-colors"
                        >
                            Ver Ofertas
                        </button>
                    </div>
                </div>
            </nav>

            {/* Hero Section */}
            <header className="pt-32 pb-20 px-6 relative z-10">
                <div className="container mx-auto text-center max-w-4xl">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-bg-secondary border border-border text-text-secondary text-xs font-semibold mb-6 shadow-sm">
                        <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
                        Nueva colección disponible
                    </div>
                    <h1 className="text-5xl md:text-7xl font-extrabold text-text-primary tracking-tight mb-6">
                        La elegancia de <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary-500 to-indigo-600">tu esencia</span>
                    </h1>
                    <p className="text-xl text-text-secondary mb-10 max-w-2xl mx-auto leading-relaxed">
                        Descubre fragancias que cuentan historias. Calidad premium, precios accesibles y una experiencia de compra diseñada para ti.
                    </p>
                    <div className="flex flex-col sm:flex-row gap-4 justify-center">
                        <button
                            onClick={() => scrollToSection('productos')}
                            className="group bg-primary-600 text-white px-8 py-4 rounded-full font-semibold text-lg hover:bg-primary-700 transition-all flex items-center justify-center gap-2 shadow-xl shadow-primary-500/20"
                        >
                            Explorar Catálogo
                            <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
                        </button>
                        <button
                            onClick={() => window.open('https://wa.me/59112345678', '_blank')}
                            className="px-8 py-4 rounded-full font-semibold text-text-primary bg-bg-secondary border border-border hover:bg-bg-tertiary transition-colors"
                        >
                            Contactar Asesor
                        </button>
                    </div>
                </div>
            </header>

            {/* Products Section */}
            <section id="productos" className="py-20 px-6 bg-bg-secondary transition-colors duration-500 relative z-10">
                <div className="container mx-auto">
                    <h2 className="text-4xl font-extrabold text-text-primary text-center mb-12">Nuestros Productos</h2>
                    <Products />
                </div>
            </section>

            {/* Voice Assistant Section */}
            <section className="py-20 px-6 bg-bg-tertiary transition-colors duration-500 relative z-10">
                <div className="container mx-auto text-center max-w-3xl">
                    <h2 className="text-4xl font-extrabold text-text-primary mb-6">¿Necesitas ayuda para elegir?</h2>
                    <p className="text-xl text-text-secondary mb-10">
                        Nuestro asistente de voz te guiará para encontrar la fragancia perfecta según tus preferencias y ocasión.
                    </p>
                    <VoiceAssistant />
                </div>
            </section>

            {/* Contact Section */}
            <section id="contacto" className="py-20 px-6 bg-primary-600 text-white transition-colors duration-500 relative z-10">
                <div className="container mx-auto text-center max-w-4xl">
                    <h2 className="text-4xl font-extrabold mb-6">Hablemos</h2>
                    <p className="text-xl mb-10 opacity-90">
                        ¿Tienes preguntas o necesitas asesoramiento personalizado? Estamos aquí para ayudarte.
                    </p>
                    <div className="flex flex-wrap justify-center gap-8 text-lg">
                        <a href="https://wa.me/59112345678" target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 hover:underline">
                            <Phone size={24} /> +591 12345678
                        </a>
                        <a href="https://facebook.com/aquadebelen" target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 hover:underline">
                            <Facebook size={24} /> Aqua de Belén
                        </a>
                        <a href="https://maps.google.com/?q=Tu+Dirección+Aquí" target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 hover:underline">
                            <MapPin size={24} /> Nuestra Tienda
                        </a>
                    </div>
                </div>
            </section>

            {/* Footer */}
            <footer className="py-10 px-6 bg-slate-900 text-slate-400 text-center text-sm transition-colors duration-500 relative z-10">
                <div className="container mx-auto">
                    <p>&copy; {new Date().getFullYear()} Aqua de Belén. Todos los derechos reservados.</p>
                    <p className="mt-2">Diseñado con <Sparkles className="inline-block w-4 h-4 text-primary-500" /> por [Tu Nombre/Empresa]</p>
                </div>
            </footer>
        </div>
    );
}

function App() {
    return (
        <ThemeProvider>
            <AppContent />
        </ThemeProvider>
    );
}

export default App;
