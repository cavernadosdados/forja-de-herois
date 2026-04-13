// Autor: IA Assistente
// Suporte do SO: Web Browser
// Descrição: Landing page da Forja de Heróis com efeito de fagulhas de fogo.

import React from 'react';
import { motion } from 'motion/react';

interface LandingPageProps {
  onLogin: () => void;
}

const FireSparks = () => {
  const sparks = Array.from({ length: 40 });
  return (
    <div className="absolute inset-0 pointer-events-none z-0 overflow-hidden">
      {sparks.map((_, i) => {
        const size = Math.random() * 3 + 1;
        const duration = Math.random() * 5 + 4;
        const delay = Math.random() * 8;
        const startX = Math.random() * 100;
        const drift = (Math.random() - 0.5) * 15;
        
        return (
          <motion.div
            key={i}
            initial={{ 
              opacity: 0, 
              y: '110vh', 
              x: `${startX}vw`,
              scale: 0
            }}
            animate={{ 
              opacity: [0, 1, 0.7, 0], 
              y: '-10vh',
              x: `${startX + drift}vw`,
              scale: [0, 1.2, 1, 0.5],
            }}
            transition={{ 
              duration: duration, 
              repeat: Infinity, 
              delay: delay,
              ease: "linear"
            }}
            className="absolute bg-gradient-to-t from-orange-600 to-amber-300 rounded-full blur-[0.5px]"
            style={{
              width: size,
              height: size * 2,
              boxShadow: '0 0 10px #ff4500, 0 0 15px #ffa500'
            }}
          />
        );
      })}
    </div>
  );
};

const LandingPage: React.FC<LandingPageProps> = ({ onLogin }) => {
  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center bg-[#0a0a0a] text-parchment overflow-hidden relative">
      <FireSparks />
      
      <div className="absolute inset-0 z-0 opacity-30">
        <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_50%_50%,#8B0000_0%,transparent_70%)] blur-[100px]"></div>
      </div>

      <div className="relative z-10 max-w-6xl w-full px-6 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
        
        <motion.div 
          initial={{ opacity: 0, x: -50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8 }}
          className="text-center lg:text-left"
        >
          <h1 className="text-6xl md:text-8xl font-fantasy font-bold text-amber-500 mb-6 tracking-tighter leading-none">
            FORJA DE <br/> <span className="text-dnd-red">HERÓIS</span>
          </h1>
          <p className="text-xl md:text-2xl text-stone-400 mb-10 font-body italic leading-relaxed">
            "Onde lendas são forjadas pelo sopro da inteligência arcana. <br className="hidden md:block"/> 
            Sua próxima aventura começa com uma única descrição."
          </p>
          
          <button 
            onClick={onLogin}
            className="group relative px-10 py-5 bg-dnd-red hover:bg-red-900 text-white font-fantasy text-2xl rounded-lg shadow-[0_0_30px_rgba(139,0,0,0.5)] transition-all hover:scale-105 border border-red-700"
          >
            <span className="relative z-10 flex items-center gap-3">
              <svg className="w-6 h-6" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12.48 10.92v3.28h7.84c-.24 1.84-.908 3.152-1.928 4.176-1.228 1.212-3.144 2.348-6.752 2.348-5.416 0-9.76-4.396-9.76-9.81s4.344-9.81 9.76-9.81c2.952 0 5.172 1.152 6.764 2.652l2.308-2.308C18.504 1.44 15.9 0 12.48 0 5.592 0 0 5.592 0 12.48s5.592 12.48 12.48 12.48c3.708 0 6.516-1.212 8.72-3.512 2.268-2.268 2.988-5.48 2.988-8.172 0-.78-.06-1.524-.188-2.184H12.48z" />
              </svg>
              Entrar na Taverna
            </span>
            <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg"></div>
          </button>
          
          <p className="mt-6 text-stone-600 text-sm font-body">
            Requer conta Google para salvar seus heróis nos Planos Astrais.
          </p>
        </motion.div>

        <div className="relative h-[400px] md:h-[600px] flex items-center justify-center">
          <motion.div 
            initial={{ opacity: 0, y: 100, rotate: -5 }}
            animate={{ opacity: 1, y: 0, rotate: -5 }}
            transition={{ duration: 1, delay: 0.2 }}
            className="absolute left-0 bottom-0 w-2/3 aspect-[3/4] rounded-2xl overflow-hidden border-4 border-leather shadow-2xl z-20"
          >
            <img 
              src="https://i.ibb.co/9km8sHP0/Thorgar-o-Destemido-realista.png" 
              alt="Guerreiro" 
              className="w-full h-full object-cover grayscale-[0.3] hover:grayscale-0 transition-all duration-700"
              referrerPolicy="no-referrer"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent"></div>
            <div className="absolute bottom-4 left-4">
              <p className="font-fantasy text-amber-500 text-xl">Thorgar, o Destemido</p>
              <p className="text-xs text-stone-400 uppercase tracking-widest">Guerreiro de Nível 12</p>
            </div>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, y: 100, rotate: 5 }}
            animate={{ opacity: 1, y: 0, rotate: 5 }}
            transition={{ duration: 1, delay: 0.5 }}
            className="absolute right-0 top-0 w-2/3 aspect-[3/4] rounded-2xl overflow-hidden border-4 border-amber-900/50 shadow-2xl z-10"
          >
            <img 
              src="https://i.ibb.co/BVVCm9pg/Elowen-a-S-bia-realista.png" 
              alt="Maga" 
              className="w-full h-full object-cover grayscale-[0.3] hover:grayscale-0 transition-all duration-700"
              referrerPolicy="no-referrer"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent"></div>
            <div className="absolute bottom-4 left-4">
              <p className="font-fantasy text-blue-400 text-xl">Elowen, a Sábia</p>
              <p className="text-xs text-stone-400 uppercase tracking-widest">Maga de Nível 15</p>
            </div>
          </motion.div>

          <div className="absolute -z-10 w-full h-full border-[20px] border-stone-900/50 rounded-full blur-2xl"></div>
        </div>
      </div>

      <div className="absolute bottom-8 left-0 w-full flex justify-center gap-12 text-stone-700 font-fantasy text-xs tracking-[0.3em] uppercase opacity-50">
        <span>D&D 5ª Edição</span>
        <span>Inteligência Arcana</span>
        <span>Fichas Completas</span>
      </div>
    </div>
  );
};

export default LandingPage;

// --- Fim de LandingPage.tsx ---

