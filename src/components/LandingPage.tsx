// Autor: Assistente
// Suporte do SO: Multi-plataforma
// Descrição: Página inicial para usuários não autenticados.

import React from 'react';
import { motion } from 'motion/react';

interface LandingPageProps {
  onLogin: () => void;
}

const LandingPage: React.FC<LandingPageProps> = ({ onLogin }) => {
  return (
    <div className="min-h-screen bg-[#0a0a0a] flex flex-col items-center justify-center p-4 relative overflow-hidden">
      {/* Background elements */}
      <div className="absolute top-0 left-0 w-full h-full bg-[url('https://www.transparenttextures.com/patterns/paper.png')] opacity-5 pointer-events-none"></div>
      <div className="absolute -top-20 -left-20 w-64 h-64 bg-amber-500/10 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute -bottom-20 -right-20 w-64 h-64 bg-red-500/10 rounded-full blur-3xl pointer-events-none"></div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
        className="text-center z-10 max-w-2xl"
      >
        <h1 className="text-6xl md:text-8xl font-fantasy font-bold text-amber-500 mb-4 drop-shadow-2xl">
          Forja de Heróis
        </h1>
        <p className="text-xl md:text-2xl text-stone-300 mb-12 italic font-light tracking-wide">
          "Onde lendas nascem e dados decidem o destino."
        </p>

        <div className="bg-stone-900/60 backdrop-blur-md border border-amber-700/30 p-8 rounded-2xl shadow-2xl mb-12">
          <p className="text-stone-400 mb-8 leading-relaxed">
            Crie personagens de Dungeons & Dragons 5ª Edição em segundos com o poder da Inteligência Artificial. 
            Gere histórias ricas, atributos equilibrados e retratos épicos para sua próxima aventura.
          </p>
          
          <button
            onClick={onLogin}
            className="group relative px-10 py-4 bg-dnd-red hover:bg-red-900 text-white font-fantasy text-2xl rounded-lg shadow-lg transition-all transform hover:scale-105 active:scale-95 overflow-hidden"
          >
            <span className="relative z-10 flex items-center gap-3">
              <svg className="w-6 h-6" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12.48 10.92v3.28h7.84c-.24 1.84-.908 3.152-1.928 4.176-1.224 1.224-3.136 2.552-6.712 2.552-5.44 0-9.76-4.4-9.76-9.84s4.32-9.84 9.76-9.84c2.936 0 5.144 1.152 6.712 2.712l2.304-2.304C18.216 1.44 15.392 0 12.48 0 5.864 0 0 5.376 0 12s5.864 12 12.48 12c3.544 0 6.232-1.168 8.336-3.352 2.16-2.16 2.84-5.216 2.84-7.632 0-.72-.064-1.408-.184-2.096H12.48z" />
              </svg>
              Entrar com Google
            </span>
            <div className="absolute inset-0 h-full w-full scale-0 rounded-2xl transition-all duration-300 group-hover:scale-100 group-hover:bg-red-800/50"></div>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-stone-500 text-sm">
          <div className="flex flex-col items-center gap-2">
            <div className="w-10 h-10 rounded-full bg-stone-800 flex items-center justify-center text-amber-500">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
            </div>
            <span>Geração Instantânea</span>
          </div>
          <div className="flex flex-col items-center gap-2">
            <div className="w-10 h-10 rounded-full bg-stone-800 flex items-center justify-center text-amber-500">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 00-2 2z" /></svg>
            </div>
            <span>Retratos por IA</span>
          </div>
          <div className="flex flex-col items-center gap-2">
            <div className="w-10 h-10 rounded-full bg-stone-800 flex items-center justify-center text-amber-500">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7v8a2 2 0 002 2h6M8 7V5a2 2 0 012-2h4.586a1 1 0 01.707.293l4.414 4.414a1 1 0 01.293.707V15a2 2 0 01-2 2h-2M8 7H6a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2v-2" /></svg>
            </div>
            <span>Biblioteca de Heróis</span>
          </div>
        </div>
      </motion.div>

      <footer className="absolute bottom-4 text-stone-700 text-[10px] uppercase tracking-widest">
        Forja de Heróis © 2026 - Onde lendas são forjadas
      </footer>
    </div>
  );
};

export default LandingPage;

// --- Fim de LandingPage.tsx ---
