// Autor: -SUBSTITUA PELO SEU NOME-
// Suporte do SO: -SUBSTITUA PELO SUPORTE DO SEU SO-
// Descrição: Componente principal da aplicação Forja de Heróis D&D 5e.

import React, { useState, useCallback, useEffect } from 'react';
import { CharacterData, GenerationStatus } from './types';
import { generateCharacter, levelUpCharacter, generateCharacterImage } from './services/geminiService';
import { compressBase64Image } from './services/imageUtils';
import CharacterSheet from './components/CharacterSheet';
import LandingPage from './components/LandingPage';
import { 
  auth, db, googleProvider, signInWithPopup, signOut, 
  collection, doc, setDoc, deleteDoc, query, where, onSnapshot,
  handleFirestoreError, OperationType
} from './firebase';
import { onAuthStateChanged, User } from 'firebase/auth';
import { motion, AnimatePresence } from 'motion/react';

const App: React.FC = () => {
  const [status, setStatus] = useState<GenerationStatus>(GenerationStatus.IDLE);
  const [character, setCharacter] = useState<CharacterData | null>(null);
  const [prompt, setPrompt] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [savedCharacters, setSavedCharacters] = useState<CharacterData[]>([]);
  const [showLibrary, setShowLibrary] = useState(false);
  const [notification, setNotification] = useState<string | null>(null);
  const [deleteConfirmationId, setDeleteConfirmationId] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [isAuthReady, setIsAuthReady] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setIsAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!user) {
      setSavedCharacters([]);
      return;
    }

    const q = query(collection(db, 'characters'), where('userId', '==', user.uid));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const characters: CharacterData[] = [];
      snapshot.forEach((doc) => {
        characters.push({ id: doc.id, ...doc.data() } as CharacterData);
      });
      setSavedCharacters(characters);
    }, (err) => {
      handleFirestoreError(err, OperationType.LIST, 'characters');
    });

    return () => unsubscribe();
  }, [user]);

  const handleLogin = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setError("Falha ao entrar com Google. Tente novamente.");
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      handleReset();
    } catch (err) {
      setError("Falha ao sair. Tente novamente.");
    }
  };

  const handleSaveCharacter = async (charToSave: CharacterData) => {
    if (!user) {
      setNotification("Você precisa estar logado para salvar personagens!");
      setTimeout(() => setNotification(null), 3000);
      return;
    }

    try {
      let dataToSave = {
        ...charToSave,
        userId: user.uid,
        updatedAt: new Date().toISOString()
      };

      if (dataToSave.imagem_url && dataToSave.imagem_url.startsWith('data:image') && dataToSave.imagem_url.length > 500000) {
        try {
          dataToSave.imagem_url = await compressBase64Image(dataToSave.imagem_url);
        } catch (compErr) {
          console.error("Erro ao comprimir imagem:", compErr);
        }
      }

      const charId = charToSave.id || doc(collection(db, 'characters')).id;
      dataToSave.id = charId;
      
      if (!charToSave.id) {
        (dataToSave as any).createdAt = new Date().toISOString();
      }

      await setDoc(doc(db, 'characters', charId), dataToSave);
      
      if (!charToSave.id) {
        setCharacter(dataToSave as CharacterData);
      }

      setNotification(`"${charToSave.nome}" salvo nos pergaminhos eternos!`);
      setTimeout(() => setNotification(null), 3000);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'characters');
      setError("Erro ao salvar personagem no banco de dados.");
    }
  };

  const requestDeleteCharacter = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setDeleteConfirmationId(id);
  };

  const confirmDeleteCharacter = async () => {
    if (!deleteConfirmationId) return;
    
    try {
      await deleteDoc(doc(db, 'characters', deleteConfirmationId));
      setDeleteConfirmationId(null);
      setNotification("Personagem apagado da existência.");
      setTimeout(() => setNotification(null), 3000);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, 'characters');
      setError("Erro ao excluir personagem.");
    }
  };

  const cancelDelete = () => {
    setDeleteConfirmationId(null);
  };

  const handleLoadCharacter = (char: CharacterData) => {
    setCharacter(char);
    setStatus(GenerationStatus.SUCCESS);
    setShowLibrary(false);
  };

  const handleLevelUp = async () => {
    if (!character) return;

    setStatus(GenerationStatus.GENERATING);
    setError(null);

    try {
      const updatedCharacter = await levelUpCharacter(character);
      setCharacter(updatedCharacter);
      setStatus(GenerationStatus.SUCCESS);
      setNotification(`Nível ${updatedCharacter.nivel} alcançado!`);
      setTimeout(() => setNotification(null), 3000);
    } catch (err) {
      setError("Ocorreu um erro místico ao tentar evoluir seu personagem. Tente novamente.");
      setStatus(GenerationStatus.SUCCESS);
      setTimeout(() => setError(null), 5000);
    }
  };

  const handleGenerate = useCallback(async () => {
    if (!prompt.trim()) return;
    
    setStatus(GenerationStatus.GENERATING);
    setError(null);

    try {
      const data = await generateCharacter(prompt);
      
      try {
        let imageUrl = await generateCharacterImage(data, {
          style: 'realista',
          pose: 'Heroica',
          angle: 'Frente',
          lighting: 'Luz do dia',
          action: false
        });
        try {
          imageUrl = await compressBase64Image(imageUrl);
        } catch (compErr) {
          console.error("Erro ao comprimir imagem gerada:", compErr);
        }
        data.imagem_url = imageUrl;
      } catch (imgErr) {
        console.error("Erro ao gerar imagem, continuando sem ela:", imgErr);
      }

      setCharacter(data);
      setStatus(GenerationStatus.SUCCESS);
    } catch (err) {
      setError("Os deuses dos dados não sorriram para você hoje. Tente novamente.");
      setStatus(GenerationStatus.ERROR);
    }
  }, [prompt]);

  const handleReset = () => {
    setStatus(GenerationStatus.IDLE);
    setCharacter(null);
    setPrompt('');
    setError(null);
  };

  const handleUpdateCharacter = (updatedData: CharacterData) => {
    setCharacter(updatedData);
  };

  if (!isAuthReady) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
        <div className="animate-spin w-12 h-12 border-4 border-dnd-red border-t-transparent rounded-full"></div>
      </div>
    );
  }

  return (
    <AnimatePresence mode="wait">
      {!user ? (
        <motion.div
          key="landing"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="min-h-screen"
        >
          <LandingPage onLogin={handleLogin} />
        </motion.div>
      ) : (
        <motion.div 
          key="app-content"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="min-h-screen flex flex-col items-center justify-center p-4 relative"
        >
          <div className="fixed top-4 left-4 z-40">
            <div className="flex items-center gap-3 bg-stone-900/80 p-2 rounded-lg border border-amber-700/30 backdrop-blur-sm shadow-xl">
              <img src={user.photoURL || ''} alt={user.displayName || ''} className="w-8 h-8 rounded-full border border-amber-500" />
              <div className="hidden sm:block">
                <p className="text-[10px] text-stone-500 uppercase font-bold">Aventureiro</p>
                <p className="text-xs text-parchment font-fantasy truncate max-w-[100px]">{user.displayName}</p>
              </div>
              <button 
                onClick={handleLogout}
                className="ml-2 p-1.5 text-stone-400 hover:text-dnd-red transition-colors"
                title="Sair da Taverna"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M3 3a1 1 0 00-1 1v12a1 1 0 102 0V4a1 1 0 00-1-1zm10.293 9.293a1 1 0 001.414 1.414l3-3a1 1 0 000-1.414l-3-3a1 1 0 10-1.414 1.414L14.586 9H7a1 1 0 100 2h7.586l-1.293 1.293z" clipRule="evenodd" />
                </svg>
              </button>
            </div>
          </div>

      {notification && (
        <div className="fixed top-4 right-4 bg-green-800 text-white px-6 py-3 rounded shadow-xl z-50 animate-bounce font-fantasy border border-green-600">
          {notification}
        </div>
      )}

      {showLibrary && (
        <div className="fixed inset-0 bg-black/90 z-50 flex flex-col items-center justify-center p-4" onClick={() => setShowLibrary(false)}>
          <div className="bg-parchment w-full max-w-3xl max-h-[80vh] rounded-lg p-6 overflow-y-auto border-4 border-leather relative" onClick={e => e.stopPropagation()}>
            
            {deleteConfirmationId !== null && (
              <div className="absolute inset-0 bg-black/60 z-50 flex items-center justify-center">
                <div className="bg-white p-6 rounded-lg shadow-xl border-2 border-dnd-red max-w-sm text-center">
                  <h3 className="text-xl font-bold text-dnd-red mb-2">Tem certeza?</h3>
                  <p className="text-gray-700 mb-4">Este personagem será apagado da existência para sempre.</p>
                  <div className="flex justify-center gap-4">
                    <button 
                      onClick={confirmDeleteCharacter}
                      className="px-4 py-2 bg-red-700 text-white rounded hover:bg-red-800 font-bold"
                    >
                      Excluir
                    </button>
                    <button 
                      onClick={cancelDelete}
                      className="px-4 py-2 bg-gray-300 text-gray-800 rounded hover:bg-gray-400 font-bold"
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
              </div>
            )}

            <div className="flex justify-between items-center mb-6 border-b-2 border-dnd-red pb-2">
              <h2 className="text-3xl font-fantasy text-dnd-red font-bold">Biblioteca de Heróis</h2>
              <button onClick={() => setShowLibrary(false)} className="text-stone-600 hover:text-dnd-red font-bold text-xl">✕</button>
            </div>
            
            {savedCharacters.length === 0 ? (
              <p className="text-center italic text-stone-600">Nenhum herói descansando na taverna ainda.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {savedCharacters.map((char, index) => (
                  <div 
                    key={char.id || index} 
                    onClick={() => handleLoadCharacter(char)}
                    className="bg-white/50 rounded border border-leather cursor-pointer hover:bg-dnd-red/10 transition-colors group relative flex overflow-hidden h-32"
                  >
                    {char.imagem_url ? (
                      <div className="w-24 h-full flex-shrink-0 border-r border-leather">
                        <img 
                          src={char.imagem_url} 
                          alt={char.nome} 
                          className="w-full h-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                      </div>
                    ) : (
                      <div className="w-24 h-full flex-shrink-0 bg-stone-200 flex items-center justify-center border-r border-leather">
                        <svg className="w-8 h-8 text-stone-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                        </svg>
                      </div>
                    )}
                    <div className="p-3 flex-grow overflow-hidden">
                      <h3 className="font-fantasy font-bold text-xl text-gray-900 truncate">{char.nome}</h3>
                      <p className="text-sm text-gray-700 truncate">{char.raca} {char.classe}</p>
                      <p className="text-xs text-gray-500 mt-1 italic line-clamp-2">{char.antecedente}</p>
                    </div>
                    
                    <button 
                      onClick={(e) => requestDeleteCharacter(char.id!, e)}
                      className="absolute top-2 right-2 text-red-400 hover:text-red-700 opacity-0 group-hover:opacity-100 transition-opacity p-1 bg-white/80 rounded-full shadow-sm"
                      title="Excluir"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
                      </svg>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {status === GenerationStatus.GENERATING && (
        <div className="fixed inset-0 bg-black/80 z-50 flex flex-col items-center justify-center text-center">
          <div className="animate-spin w-16 h-16 border-4 border-dnd-red border-t-transparent rounded-full mb-4"></div>
          <h2 className="text-2xl font-fantasy text-parchment mb-2">
            {character ? "Evoluindo Poderes..." : "Consultando os Planos..."}
          </h2>
          <p className="text-stone-400 italic max-w-md">
            {character 
              ? "Os céus se abrem e o conhecimento arcano flui..."
              : "Jogando os dados de destino e consultando tomos antigos para forjar sua lenda."}
          </p>
        </div>
      )}

      {status === GenerationStatus.IDLE || status === GenerationStatus.ERROR ? (
        <div className="w-full max-w-2xl glass-panel p-8 rounded-xl shadow-2xl relative overflow-hidden">
          <div className="relative z-10 text-center">
            <h1 className="text-5xl font-fantasy font-bold text-amber-500 mb-2 text-shadow-lg">Forja de Heróis</h1>
            <p className="text-stone-300 mb-8 italic">
              "Descreva seu herói e deixe a magia da 5ª Edição trazê-lo à vida."
            </p>

            <div className="mb-6">
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Ex: Um anão bárbaro que tem medo de altura e luta com um martelo gigante feito de um pedaço de tumba..."
                className="w-full h-32 bg-stone-900/80 border border-amber-700/50 rounded-lg p-4 text-parchment focus:outline-none focus:border-amber-500 transition-colors resize-none placeholder-stone-600"
              />
            </div>

            {error && (
              <div className="mb-4 p-3 bg-red-900/50 border border-red-500 rounded text-red-200 text-sm">
                {error}
              </div>
            )}

            <div className="flex justify-center gap-4">
              <button
                onClick={handleGenerate}
                disabled={!prompt.trim()}
                className="group relative px-8 py-3 bg-dnd-red hover:bg-red-900 text-white font-fantasy text-xl rounded shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed overflow-hidden"
              >
                <span className="relative z-10">Forjar Personagem</span>
                <div className="absolute inset-0 h-full w-full scale-0 rounded-2xl transition-all duration-300 group-hover:scale-100 group-hover:bg-red-800/50"></div>
              </button>

              {savedCharacters.length > 0 && (
                <button
                  onClick={() => setShowLibrary(true)}
                  className="px-6 py-3 bg-stone-700 hover:bg-stone-600 text-white font-fantasy text-xl rounded shadow-lg transition-all border border-stone-500"
                >
                  Carregar
                </button>
              )}
            </div>
          </div>
          
          <div className="absolute -top-10 -left-10 w-32 h-32 bg-amber-500/10 rounded-full blur-3xl pointer-events-none"></div>
          <div className="absolute -bottom-10 -right-10 w-32 h-32 bg-dnd-red/10 rounded-full blur-3xl pointer-events-none"></div>
        </div>
      ) : (
        character && (
          <CharacterSheet 
            data={character} 
            onReset={handleReset} 
            onUpdate={handleUpdateCharacter}
            onSave={() => handleSaveCharacter(character)}
            onLevelUp={handleLevelUp}
          />
        )
      )}

        <footer className="mt-12 text-stone-600 text-xs text-center">
          Baseado no System Reference Document (SRD) da 5ª Edição. <br />
          Gerado por IA. Revise sempre com seu Mestre.
        </footer>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default App;

// --- Fim de App.tsx ---
