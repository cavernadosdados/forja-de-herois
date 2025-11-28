import React, { useState, useCallback, useEffect } from 'react';
import { CharacterData, GenerationStatus } from './types';
import { generateCharacter, levelUpCharacter } from './services/geminiService';
import CharacterSheet from './components/CharacterSheet';

const App: React.FC = () => {
  const [status, setStatus] = useState<GenerationStatus>(GenerationStatus.IDLE);
  const [character, setCharacter] = useState<CharacterData | null>(null);
  const [prompt, setPrompt] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [savedCharacters, setSavedCharacters] = useState<CharacterData[]>([]);
  const [showLibrary, setShowLibrary] = useState(false);
  const [notification, setNotification] = useState<string | null>(null);
  const [deleteConfirmationIndex, setDeleteConfirmationIndex] = useState<number | null>(null);

  // Carregar personagens do localStorage ao iniciar
  useEffect(() => {
    const saved = localStorage.getItem('dnd_characters');
    if (saved) {
      try {
        setSavedCharacters(JSON.parse(saved));
      } catch (e) {
        console.error("Erro ao carregar personagens salvos", e);
      }
    }
  }, []);

  // Função para salvar personagem
  const handleSaveCharacter = (charToSave: CharacterData) => {
    const updatedList = [...savedCharacters];
    // Verifica se já existe (pelo nome e classe/nível para simplificar, idealmente teria ID)
    const existingIndex = updatedList.findIndex(c => c.nome === charToSave.nome && c.classe === charToSave.classe && c.nivel === charToSave.nivel);
    
    if (existingIndex >= 0) {
      updatedList[existingIndex] = charToSave;
    } else {
      updatedList.push(charToSave);
    }
    
    setSavedCharacters(updatedList);
    localStorage.setItem('dnd_characters', JSON.stringify(updatedList));
    
    setNotification(`"${charToSave.nome}" salvo com sucesso!`);
    setTimeout(() => setNotification(null), 3000);
  };

  // Solicitar exclusão
  const requestDeleteCharacter = (index: number, e: React.MouseEvent) => {
    e.stopPropagation();
    setDeleteConfirmationIndex(index);
  };

  // Confirmar exclusão
  const confirmDeleteCharacter = () => {
    if (deleteConfirmationIndex === null) return;
    
    const updatedList = savedCharacters.filter((_, i) => i !== deleteConfirmationIndex);
    setSavedCharacters(updatedList);
    localStorage.setItem('dnd_characters', JSON.stringify(updatedList));
    setDeleteConfirmationIndex(null);
  };

  // Cancelar exclusão
  const cancelDelete = () => {
    setDeleteConfirmationIndex(null);
  };

  // Função para carregar personagem
  const handleLoadCharacter = (char: CharacterData) => {
    setCharacter(char);
    setStatus(GenerationStatus.SUCCESS);
    setShowLibrary(false);
  };

  // Função para evoluir personagem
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
      setStatus(GenerationStatus.SUCCESS); // Volta para o estado de sucesso (visualização) mas mostra erro
      setTimeout(() => setError(null), 5000);
    }
  };

  const handleGenerate = useCallback(async () => {
    if (!prompt.trim()) return;
    
    setStatus(GenerationStatus.GENERATING);
    setError(null);

    try {
      const data = await generateCharacter(prompt);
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

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 relative">
      
      {/* Notification Toast */}
      {notification && (
        <div className="fixed top-4 right-4 bg-green-800 text-white px-6 py-3 rounded shadow-xl z-50 animate-bounce font-fantasy border border-green-600">
          {notification}
        </div>
      )}

      {/* Library Modal */}
      {showLibrary && (
        <div className="fixed inset-0 bg-black/90 z-50 flex flex-col items-center justify-center p-4" onClick={() => setShowLibrary(false)}>
          <div className="bg-parchment w-full max-w-3xl max-h-[80vh] rounded-lg p-6 overflow-y-auto border-4 border-leather relative" onClick={e => e.stopPropagation()}>
            
            {/* Delete Confirmation Modal Overlay */}
            {deleteConfirmationIndex !== null && (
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
                    key={index} 
                    onClick={() => handleLoadCharacter(char)}
                    className="bg-white/50 p-4 rounded border border-leather cursor-pointer hover:bg-dnd-red/10 transition-colors group relative"
                  >
                    <h3 className="font-fantasy font-bold text-xl text-gray-900">{char.nome}</h3>
                    <p className="text-sm text-gray-700">{char.raca} {char.classe} - Nível {char.nivel}</p>
                    <p className="text-xs text-gray-500 mt-1 italic truncate">{char.antecedente}</p>
                    
                    <button 
                      onClick={(e) => requestDeleteCharacter(index, e)}
                      className="absolute top-2 right-2 text-red-400 hover:text-red-700 opacity-0 group-hover:opacity-100 transition-opacity p-1"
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

      {/* Overlay de Carregamento */}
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
          
          {/* Decorative background elements */}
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
        Baseado no System Reference Document (SRD) da 5ª Edição. <br/>
        Gerado por IA. Revise sempre com seu Mestre.
      </footer>
    </div>
  );
};

export default App;