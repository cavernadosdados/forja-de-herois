// Autor: -SUBSTITUA PELO SEU NOME-
// Suporte do SO: -SUBSTITUA PELO SUPORTE DO SEU SO-
// Descrição: Componente de ficha de personagem detalhada para D&D 5e com suporte a reordenação.

import React, { useState, useEffect, useRef } from 'react';
import { CharacterData, DeathSaves } from '../types';
import StatsRadar from './RadarChart';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import { generateCharacterImage } from '../services/geminiService';
import { compressBase64Image } from '../services/imageUtils';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical } from 'lucide-react';

interface CharacterSheetProps {
  data: CharacterData;
  onReset: () => void;
  onUpdate: (updatedData: CharacterData) => void;
  onSave: () => void;
  onLevelUp: () => void;
}

const calculateModifier = (score: number): number => {
  return Math.floor((score - 10) / 2);
};

const StatBox: React.FC<{ 
  label: string; 
  value: number; 
  mod: number; 
  isEditing: boolean;
  onChange: (val: number) => void;
}> = ({ label, value, mod, isEditing, onChange }) => {
  const [highlight, setHighlight] = useState(false);

  useEffect(() => {
    setHighlight(true);
    const timer = setTimeout(() => setHighlight(false), 600);
    return () => clearTimeout(timer);
  }, [mod]);

  return (
    <div className={`flex flex-col items-center bg-white/50 border-2 rounded-lg p-2 shadow-sm transition-all duration-500 ${
      highlight 
        ? 'border-amber-500 shadow-lg shadow-amber-500/40 scale-105 ring-2 ring-amber-200 z-10' 
        : 'border-leather'
    }`}>
      <span className="text-xs font-bold text-dnd-red tracking-widest uppercase mb-1">{label}</span>
      <span className={`text-2xl font-fantasy font-bold transition-colors duration-300 ${highlight ? 'text-amber-700 scale-110' : 'text-gray-900'}`}>
        {mod >= 0 ? `+${mod}` : mod}
      </span>
      
      {isEditing ? (
        <input 
          type="number" 
          value={value}
          onChange={(e) => onChange(parseInt(e.target.value) || 0)}
          className="w-12 h-8 text-center bg-white border border-dnd-red rounded font-bold mt-1 focus:outline-none focus:ring-2 focus:ring-dnd-red"
        />
      ) : (
        <div className="bg-leather text-parchment rounded-full w-8 h-8 flex items-center justify-center text-sm font-bold mt-1 border border-dnd-red">
          {value}
        </div>
      )}
    </div>
  );
};

const DeathSaveCircles: React.FC<{
  label: string;
  count: number;
  onChange: (count: number) => void;
  isEditing: boolean;
}> = ({ label, count, onChange, isEditing }) => {
  const handleClick = (index: number) => {
    const newValue = index + 1;
    if (count === newValue) {
      onChange(newValue - 1);
    } else {
      onChange(newValue);
    }
  };

  return (
    <div className="flex items-center justify-between w-full max-w-[140px]">
      <span className="text-[10px] uppercase font-bold text-gray-600 text-right w-16 mr-2 tracking-wide">{label}</span>
      <div className="flex gap-1.5">
        {[0, 1, 2].map((i) => (
          <div 
            key={i}
            onClick={() => handleClick(i)}
            className={`w-3.5 h-3.5 rounded-full border-2 border-gray-500 cursor-pointer transition-all hover:scale-110 shadow-sm ${
              i < count 
                ? (label === 'SUCESSO' ? 'bg-green-600 border-green-700' : 'bg-red-600 border-red-700') 
                : 'bg-transparent hover:bg-gray-300'
            }`}
          ></div>
        ))}
      </div>
    </div>
  );
};

interface SortableItemProps {
  id: string;
  children: React.ReactNode;
  isEditing: boolean;
}

const SortableItem: React.FC<SortableItemProps> = ({ id, children, isEditing }) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({ id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 50 : 'auto',
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div ref={setNodeRef} style={style} className="relative group">
      {isEditing && (
        <div 
          {...attributes} 
          {...listeners} 
          className="absolute top-2 right-2 p-1 bg-leather/20 rounded cursor-grab active:cursor-grabbing z-20 opacity-0 group-hover:opacity-100 transition-opacity"
        >
          <GripVertical className="w-4 h-4 text-leather" />
        </div>
      )}
      {children}
    </div>
  );
};

const CharacterSheet: React.FC<CharacterSheetProps> = ({ data, onReset, onUpdate, onSave, onLevelUp }) => {
  const sheetRef = useRef<HTMLDivElement>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [showImageModal, setShowImageModal] = useState(false);
  const [localData, setLocalData] = useState<CharacterData>(data);
  const [imageSettings, setImageSettings] = useState({
    style: 'realista',
    pose: 'Heroica',
    angle: 'Frente',
    lighting: 'Luz do dia',
    action: false
  });
  const [newSkill, setNewSkill] = useState('');
  const [sectionOrder, setSectionOrder] = useState<string[]>(
    data.sectionOrder || [
      'stats',
      'skills',
      'combat',
      'weapons',
      'rp_details',
      'history',
      'personality',
      'equipment',
      'spells',
      'abilities'
    ]
  );

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      setSectionOrder((items) => {
        const oldIndex = items.indexOf(active.id as string);
        const newIndex = items.indexOf(over.id as string);
        const newOrder = arrayMove(items, oldIndex, newIndex);
        setLocalData(prev => ({ ...prev, sectionOrder: newOrder }));
        return newOrder;
      });
    }
  };

  useEffect(() => {
    setLocalData(data);
  }, [data]);

  const handleStatChange = (stat: keyof typeof localData.atributos, value: number) => {
    const newMod = calculateModifier(value);
    const updatedData = {
      ...localData,
      atributos: { ...localData.atributos, [stat]: value },
      modificadores: { ...localData.modificadores, [stat]: newMod }
    };
    setLocalData(updatedData);
  };

  const handleTextChange = (field: keyof CharacterData, value: string | number) => {
    setLocalData({ ...localData, [field]: value });
  };

  const handleHpChange = (change: number) => {
    const newHp = Math.min(Math.max(0, (localData.vida_atual || 0) + change), localData.vida_maxima);
    handleTextChange('vida_atual', newHp);
  }

  const handleDeathSaveChange = (type: 'successes' | 'failures', value: number) => {
    const newDeathSaves = { ...localData.death_saves, [type]: value };
    setLocalData({ ...localData, death_saves: newDeathSaves });
  }

  const handleArrayChange = (field: keyof CharacterData, value: string[]) => {
      setLocalData({ ...localData, [field]: value });
  };

  const handleAddSkill = () => {
    if (newSkill.trim()) {
      setLocalData({
        ...localData,
        pericias: [...localData.pericias, newSkill.trim()]
      });
      setNewSkill('');
    }
  };

  const handleRemoveSkill = (index: number) => {
    const updatedSkills = localData.pericias.filter((_, i) => i !== index);
    setLocalData({ ...localData, pericias: updatedSkills });
  };

  const handleGenerateImage = async () => {
    setShowImageModal(false);
    setIsGeneratingImage(true);
    try {
      let imageUrl = await generateCharacterImage(localData, imageSettings);
      try {
        imageUrl = await compressBase64Image(imageUrl);
      } catch (compErr) {
        console.error("Erro ao comprimir imagem gerada:", compErr);
      }
      const updated = { ...localData, imagem_url: imageUrl };
      setLocalData(updated);
      onUpdate(updated);
    } catch (err) {
      alert("Os deuses da arte estão ocupados. Tente novamente mais tarde.");
    } finally {
      setIsGeneratingImage(false);
    }
  };

  const handleDownloadImage = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!localData.imagem_url) return;
    const link = document.createElement('a');
    link.href = localData.imagem_url;
    const styleSlug = imageSettings.style.replace(/\s+/g, '_');
    const charName = localData.nome.replace(/\s+/g, '_');
    link.download = `${charName}_${styleSlug}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleViewImage = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!localData.imagem_url) return;
    const newWindow = window.open();
    if (newWindow) {
      newWindow.document.write(`<img src="${localData.imagem_url}" style="max-width:100%; height:auto;">`);
      newWindow.document.title = `Visualizando ${localData.nome}`;
    }
  };

  const exportToPDF = async () => {
    if (!sheetRef.current) return;
    setIsExporting(true);
    
    try {
      const canvas = await html2canvas(sheetRef.current, {
        scale: 2,
        backgroundColor: '#F5E6C4',
        logging: false,
        useCORS: true
      });
      
      const imgData = canvas.toDataURL('image/png');
      
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();
      
      const imgWidth = canvas.width;
      const imgHeight = canvas.height;
      
      const finalWidth = pdfWidth;
      const finalHeight = (imgHeight * finalWidth) / imgWidth;
      
      let heightLeft = finalHeight;
      let position = 0;
      
      pdf.addImage(imgData, 'PNG', 0, position, finalWidth, finalHeight);
      heightLeft -= pdfHeight;
      
      while (heightLeft >= 0) {
        position = heightLeft - finalHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, finalWidth, finalHeight);
        heightLeft -= pdfHeight;
      }
      
      pdf.save(`${data.nome.replace(/\s+/g, '_')}_Ficha.pdf`);
    } catch (err) {
      console.error("Erro ao exportar PDF:", err);
      alert("Erro ao criar pergaminho mágico (PDF). Tente novamente.");
    } finally {
      setIsExporting(false);
    }
  };

  const exportToJSON = () => {
    const exportData = {
      identidade: {
        nome: localData.nome,
        jogador: "Desconhecido",
        nivel: localData.nivel,
        classe: localData.classe,
        raca: localData.raca,
        antecedente: localData.antecedente,
        tendencia: localData.tendencia,
        xp: 0
      },
      atributos: {
        for: localData.atributos.Forca,
        des: localData.atributos.Destreza,
        con: localData.atributos.Constituicao,
        int: localData.atributos.Inteligencia,
        sab: localData.atributos.Sabedoria,
        car: localData.atributos.Carisma
      },
      combate: {
        hp_max: localData.vida_maxima,
        hp_atual: localData.vida_atual,
        ca: localData.classe_armadura,
        iniciativa: localData.iniciativa,
        deslocamento: `${localData.deslocamento}m`,
        proficiencia: localData.bonus_proficiencia
      },
      pericias: localData.pericias.reduce((acc, skill) => {
        const skillLower = skill.toLowerCase();
        acc[skillLower] = localData.bonus_proficiencia; 
        return acc;
      }, {} as Record<string, number>),
      armas: localData.armas || [],
      historia: {
        tracos: localData.tracos_personalidade,
        ideais: localData.ideais,
        ligacoes: localData.vinculos,
        defeitos: localData.defeitos
      }
    };

    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${localData.nome.replace(/\s+/g, '_')}_Ficha.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const styles = [
    { id: 'minimalista', name: 'Minimalista', icon: '🎨' },
    { id: 'realista', name: 'Realista', icon: '📸' },
    { id: 'rascunho', name: 'Rascunho', icon: '✏️' },
    { id: 'cartaz de procurado', name: 'Procurado', icon: '📜' },
    { id: 'noir', name: 'Noir', icon: '🕵️' },
    { id: 'pincelado', name: 'Pincelado', icon: '🖌️' },
    { id: 'aquarela', name: 'Aquarela', icon: '💧' },
    { id: 'anime', name: 'Anime', icon: '👘' },
    { id: 'pixel art', name: 'Pixel Art', icon: '👾' },
  ];

  const poses = ["Heroica", "Em combate", "Meditando", "Lançando magia", "Furtiva", "Sentado em uma taverna", "Explorando", "Vitoriosa"];
  const angles = ["Frente", "Perfil", "De baixo (épico)", "De cima", "Close-up", "Plano americano"];
  const lightings = ["Luz do dia", "Tochas", "Luar", "Mágica (neon)", "Sombras dramáticas", "Pôr do sol"];

  const saveChanges = () => {
    onUpdate(localData);
    setIsEditing(false);
  };

  const cancelChanges = () => {
    setLocalData(data);
    setIsEditing(false);
  };

  return (
    <div ref={sheetRef} className="w-full max-w-4xl bg-parchment text-gray-900 shadow-2xl rounded-lg overflow-hidden border-4 border-double border-leather relative mb-8">
      <div className="absolute inset-0 pointer-events-none opacity-10 bg-[url('https://www.transparenttextures.com/patterns/paper.png')]"></div>

      {showImageModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm" onClick={() => setShowImageModal(false)}>
           <div className="bg-parchment w-full max-w-2xl p-6 rounded-lg border-4 border-leather shadow-2xl max-h-[90vh] overflow-y-auto scroll-hidden" onClick={e => e.stopPropagation()}>
              <h2 className="text-2xl font-fantasy text-dnd-red font-bold text-center mb-6">Configurar Retrato do Herói</h2>
              
              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-bold text-leather uppercase mb-2">Estilo de Arte</label>
                  <div className="grid grid-cols-3 gap-2">
                    {styles.map(style => (
                      <button
                        key={style.id}
                        onClick={() => setImageSettings({...imageSettings, style: style.id})}
                        className={`flex flex-col items-center p-2 border-2 rounded transition-all ${
                          imageSettings.style === style.id 
                            ? 'bg-dnd-red/20 border-dnd-red scale-105 shadow-md' 
                            : 'bg-white/50 border-leather/20 hover:border-leather/40'
                        }`}
                      >
                        <span className="text-2xl mb-1">{style.icon}</span>
                        <span className="font-bold text-[10px] uppercase text-gray-700">{style.name}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-bold text-leather uppercase mb-2">Pose</label>
                    <select 
                      value={imageSettings.pose}
                      onChange={(e) => setImageSettings({...imageSettings, pose: e.target.value})}
                      className="w-full p-2 bg-white/80 border-2 border-leather/30 rounded font-bold text-sm focus:border-dnd-red outline-none"
                    >
                      {poses.map(p => <option key={p} value={p}>{p}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-leather uppercase mb-2">Ângulo de Câmera</label>
                    <select 
                      value={imageSettings.angle}
                      onChange={(e) => setImageSettings({...imageSettings, angle: e.target.value})}
                      className="w-full p-2 bg-white/80 border-2 border-leather/30 rounded font-bold text-sm focus:border-dnd-red outline-none"
                    >
                      {angles.map(a => <option key={a} value={a}>{a}</option>)}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-bold text-leather uppercase mb-2">Iluminação</label>
                  <select 
                    value={imageSettings.lighting}
                    onChange={(e) => setImageSettings({...imageSettings, lighting: e.target.value})}
                    className="w-full p-2 bg-white/80 border-2 border-leather/30 rounded font-bold text-sm focus:border-dnd-red outline-none"
                  >
                    {lightings.map(l => <option key={l} value={l}>{l}</option>)}
                  </select>
                </div>

                <div className="flex items-center gap-3 bg-white/40 p-3 rounded border border-leather/20">
                  <input 
                    type="checkbox" 
                    id="action-context"
                    checked={imageSettings.action}
                    onChange={(e) => setImageSettings({...imageSettings, action: e.target.checked})}
                    className="w-5 h-5 accent-dnd-red cursor-pointer"
                  />
                  <label htmlFor="action-context" className="text-sm font-bold text-gray-800 cursor-pointer">
                    Usar contexto da história (Imagem Dinâmica)
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 mt-8">
                <button 
                  onClick={() => setShowImageModal(false)} 
                  className="py-3 bg-gray-600 text-white font-bold rounded hover:bg-gray-700 transition-colors"
                >
                  Cancelar
                </button>
                <button 
                  onClick={handleGenerateImage}
                  className="py-3 bg-dnd-red text-white font-bold rounded hover:bg-red-700 transition-colors shadow-lg border-b-4 border-red-900"
                >
                  Gerar Imagem
                </button>
              </div>
           </div>
        </div>
      )}

      {isGeneratingImage && (
        <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center p-4 bg-black/80 backdrop-blur-md">
           <div className="animate-spin w-16 h-16 border-4 border-amber-500 border-t-transparent rounded-full mb-4"></div>
           <h2 className="text-2xl font-fantasy text-parchment mb-2">Pintando seu herói...</h2>
           <p className="text-stone-400 italic">Isso pode levar alguns segundos nos planos astrais.</p>
        </div>
      )}

      <div data-html2canvas-ignore className="bg-leather/10 p-2 flex justify-between items-center border-b border-leather/20 px-6">
        <div className="flex gap-2">
          <button onClick={onReset} className="text-xs uppercase font-bold text-stone-600 hover:text-dnd-red flex items-center gap-1">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
            Voltar
          </button>
        </div>
        <div className="flex gap-2">
          {isEditing ? (
            <>
              <button onClick={saveChanges} className="px-3 py-1 bg-green-700 text-white text-xs font-bold rounded hover:bg-green-800">
                Confirmar
              </button>
              <button onClick={cancelChanges} className="px-3 py-1 bg-gray-600 text-white text-xs font-bold rounded hover:bg-gray-700">
                Cancelar
              </button>
            </>
          ) : (
            <>
              <button onClick={onLevelUp} className="px-3 py-1 bg-amber-600 text-white text-xs font-bold rounded hover:bg-amber-700 flex items-center gap-1 border border-amber-800 shadow-sm">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-8.707l-3-3a1 1 0 00-1.414 0l-3 3a1 1 0 001.414 1.414L9 9.414V13a1 1 0 102 0V9.414l1.293 1.293a1 1 0 001.414-1.414z" clipRule="evenodd" /></svg>
                Upar
              </button>
              <button onClick={exportToPDF} disabled={isExporting} className="px-3 py-1 bg-indigo-700 text-white text-xs font-bold rounded hover:bg-indigo-800 flex items-center gap-1 border border-indigo-900 shadow-sm disabled:opacity-50 disabled:cursor-wait">
                 {isExporting ? (
                   <svg className="animate-spin h-3 w-3 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                 ) : (
                   <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M6 2a2 2 0 00-2 2v12a2 2 0 002 2h8a2 2 0 002-2V7.414A2 2 0 0015.414 6L12 2.586A2 2 0 0010.586 2H6zm5 6a1 1 0 10-2 0v3.586l-1.293-1.293a1 1 0 10-1.414 1.414l3 3a1 1 0 001.414 0l3-3a1 1 0 00-1.414-1.414L11 11.586V8z" clipRule="evenodd" /></svg>
                 )}
                 PDF
              </button>
              <button onClick={exportToJSON} className="px-3 py-1 bg-amber-700 text-white text-xs font-bold rounded hover:bg-amber-800 flex items-center gap-1 border border-amber-900 shadow-sm">
                 <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clipRule="evenodd" /></svg>
                 JSON
              </button>
              <button onClick={() => setIsEditing(true)} className="px-3 py-1 bg-stone-600 text-white text-xs font-bold rounded hover:bg-stone-700 flex items-center gap-1">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" viewBox="0 0 20 20" fill="currentColor"><path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" /></svg>
                Editar
              </button>
              <button onClick={onSave} className="px-3 py-1 bg-blue-700 text-white text-xs font-bold rounded hover:bg-blue-800 flex items-center gap-1">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" viewBox="0 0 20 20" fill="currentColor"><path d="M7.707 10.293a1 1 0 10-1.414 1.414l3 3a1 1 0 001.414 0l3-3a1 1 0 00-1.414-1.414L11 11.586V6h5a2 2 0 012 2v7a2 2 0 01-2 2H4a2 2 0 01-2-2V8a2 2 0 012-2h5v5.586l-1.293-1.293zM9 4a1 1 0 012 0v2H9V4z" /></svg>
                Salvar
              </button>
            </>
          )}
        </div>
      </div>

      <div className="p-6 relative z-10">
        <div className="flex flex-col md:flex-row gap-6 mb-8 border-b border-stone-300 pb-8">
          <div className="w-full md:w-1/3 flex flex-col items-center">
            <div 
              onClick={() => setShowImageModal(true)}
              className="w-full aspect-square bg-stone-200 border-4 border-leather rounded-lg overflow-hidden shadow-inner cursor-pointer hover:border-dnd-red transition-all duration-300 relative group"
            >
              {localData.imagem_url ? (
                <img 
                  src={localData.imagem_url} 
                  alt={localData.nome} 
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-stone-400 bg-stone-100">
                  <svg className="w-16 h-16 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                  <span className="text-xs uppercase font-bold tracking-tighter">Sem Retrato</span>
                </div>
              )}
              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity duration-300">
                <span className="text-white font-bold text-xs uppercase tracking-widest border border-white/50 px-3 py-1 bg-black/20 backdrop-blur-sm">Alterar Retrato</span>
              </div>
            </div>
            {localData.imagem_url && (
              <div className="flex gap-4 mt-3">
                <button onClick={handleDownloadImage} className="text-[10px] uppercase font-bold text-stone-500 hover:text-dnd-red transition-colors flex items-center gap-1">
                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                  Baixar
                </button>
                <button onClick={handleViewImage} className="text-[10px] uppercase font-bold text-stone-500 hover:text-dnd-red transition-colors flex items-center gap-1">
                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                  Ver Full
                </button>
              </div>
            )}
          </div>

          <div className="w-full md:w-2/3 flex flex-col justify-center">
            {isEditing ? (
              <div className="space-y-6">
                <div>
                  <label className="text-[10px] font-bold text-stone-400 uppercase tracking-widest block mb-1">Nome do Personagem</label>
                  <input 
                    className="text-4xl font-fantasy font-bold text-dnd-red bg-transparent border-b-2 border-stone-300 w-full focus:outline-none focus:border-dnd-red transition-colors"
                    value={localData.nome}
                    onChange={(e) => handleTextChange('nome', e.target.value)}
                  />
                </div>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <div>
                    <label className="text-[10px] font-bold text-stone-400 uppercase tracking-widest block mb-1">Raça</label>
                    <input className="w-full bg-transparent border-b border-stone-300 py-1 text-lg font-medium focus:outline-none focus:border-dnd-red transition-colors" value={localData.raca} onChange={(e) => handleTextChange('raca', e.target.value)} />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-stone-400 uppercase tracking-widest block mb-1">Classe</label>
                    <input className="w-full bg-transparent border-b border-stone-300 py-1 text-lg font-medium focus:outline-none focus:border-dnd-red transition-colors" value={localData.classe} onChange={(e) => handleTextChange('classe', e.target.value)} />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-stone-400 uppercase tracking-widest block mb-1">Nível</label>
                    <input type="number" className="w-full bg-transparent border-b border-stone-300 py-1 text-lg font-medium focus:outline-none focus:border-dnd-red transition-colors" value={localData.nivel} onChange={(e) => handleTextChange('nivel', parseInt(e.target.value))} />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-stone-400 uppercase tracking-widest block mb-1">Tendência</label>
                    <input className="w-full bg-transparent border-b border-stone-300 py-1 text-lg font-medium focus:outline-none focus:border-dnd-red transition-colors" value={localData.tendencia} onChange={(e) => handleTextChange('tendencia', e.target.value)} />
                  </div>
                </div>
              </div>
            ) : (
              <>
                <h1 className="text-6xl font-fantasy font-bold text-dnd-red mb-3 leading-tight drop-shadow-sm">{localData.nome}</h1>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xl text-stone-700 italic font-medium">
                  <span className="bg-stone-100 px-3 py-0.5 rounded border border-stone-200 shadow-sm">{localData.raca}</span>
                  <span className="text-stone-300">•</span>
                  <span className="bg-stone-100 px-3 py-0.5 rounded border border-stone-200 shadow-sm">{localData.classe}</span>
                  <span className="text-stone-300">•</span>
                  <span className="bg-dnd-red text-white px-3 py-0.5 rounded shadow-md not-italic font-bold">Nível {localData.nivel}</span>
                </div>
                <div className="mt-6 flex flex-wrap gap-4">
                  <div className="flex flex-col">
                    <span className="text-[10px] font-bold text-stone-400 uppercase tracking-widest">Antecedente</span>
                    <span className="text-sm font-bold text-stone-600">{localData.antecedente}</span>
                  </div>
                  <div className="w-px h-8 bg-stone-200 self-center"></div>
                  <div className="flex flex-col">
                    <span className="text-[10px] font-bold text-stone-400 uppercase tracking-widest">Tendência</span>
                    <span className="text-sm font-bold text-stone-600">{localData.tendencia}</span>
                  </div>
                  <div className="w-px h-8 bg-stone-200 self-center"></div>
                  <div className="flex flex-col">
                    <span className="text-[10px] font-bold text-stone-400 uppercase tracking-widest">Experiência</span>
                    <span className="text-sm font-bold text-stone-600">0 XP</span>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        <DndContext 
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext 
            items={sectionOrder}
            strategy={verticalListSortingStrategy}
          >
            <div className="flex flex-col gap-6">
              {sectionOrder.map((sectionId) => (
                <SortableItem key={sectionId} id={sectionId} isEditing={isEditing}>
                  {sectionId === 'stats' && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="grid grid-cols-2 gap-3">
                        <StatBox label="Força" value={localData.atributos.Forca} mod={localData.modificadores.Forca} isEditing={isEditing} onChange={(v) => handleStatChange('Forca', v)} />
                        <StatBox label="Destreza" value={localData.atributos.Destreza} mod={localData.modificadores.Destreza} isEditing={isEditing} onChange={(v) => handleStatChange('Destreza', v)} />
                        <StatBox label="Const." value={localData.atributos.Constituicao} mod={localData.modificadores.Constituicao} isEditing={isEditing} onChange={(v) => handleStatChange('Constituicao', v)} />
                        <StatBox label="Intel." value={localData.atributos.Inteligencia} mod={localData.modificadores.Inteligencia} isEditing={isEditing} onChange={(v) => handleStatChange('Inteligencia', v)} />
                        <StatBox label="Sabed." value={localData.atributos.Sabedoria} mod={localData.modificadores.Sabedoria} isEditing={isEditing} onChange={(v) => handleStatChange('Sabedoria', v)} />
                        <StatBox label="Carisma" value={localData.atributos.Carisma} mod={localData.modificadores.Carisma} isEditing={isEditing} onChange={(v) => handleStatChange('Carisma', v)} />
                      </div>
                      <div className="bg-white/30 rounded-lg p-2 border border-leather/20 h-52 relative">
                        <StatsRadar stats={localData.atributos} />
                      </div>
                    </div>
                  )}

                  {sectionId === 'skills' && (
                    <div className="bg-white/40 p-4 rounded-lg border border-leather/30">
                      <h3 className="font-fantasy font-bold text-dnd-red border-b border-dnd-red mb-2">Perícias & Prof.</h3>
                      <div className="text-sm mb-2">
                        Bônus de Proficiência: 
                        {isEditing ? (
                           <input type="number" className="w-10 ml-2 bg-white border border-gray-300 rounded px-1" value={localData.bonus_proficiencia} onChange={(e) => handleTextChange('bonus_proficiencia', parseInt(e.target.value))} />
                        ) : (
                          <strong> +{localData.bonus_proficiencia}</strong>
                        )}
                      </div>
                      {isEditing ? (
                        <div className="space-y-2">
                          <ul className="space-y-1 max-h-40 overflow-y-auto">
                            {localData.pericias.map((p, i) => (
                              <li key={i} className="flex justify-between items-center text-sm bg-white/50 px-2 py-1 rounded">
                                <span className="capitalize">{p}</span>
                                <button onClick={() => handleRemoveSkill(i)} className="text-red-600 hover:text-red-800 font-bold">×</button>
                              </li>
                            ))}
                          </ul>
                          <div className="flex gap-1 mt-2">
                            <input 
                              type="text" 
                              className="flex-grow text-sm border border-gray-300 rounded px-1" 
                              placeholder="Nova perícia"
                              value={newSkill}
                              onChange={(e) => setNewSkill(e.target.value)}
                              onKeyPress={(e) => e.key === 'Enter' && handleAddSkill()}
                            />
                            <button onClick={handleAddSkill} className="bg-green-600 text-white px-2 rounded font-bold text-sm hover:bg-green-700">+</button>
                          </div>
                        </div>
                      ) : (
                        <ul className="list-disc list-inside text-sm space-y-1">
                          {localData.pericias.map((p, i) => (
                            <li key={i} className="capitalize">{p}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}

                  {sectionId === 'combat' && (
                    <div className="flex flex-wrap justify-around bg-leather/10 p-4 rounded-lg border-2 border-leather shadow-inner gap-4">
                      <div className="text-center">
                        <div className="text-xs font-bold uppercase text-gray-600">Classe de Armadura</div>
                        {isEditing ? (
                          <input type="number" className="text-3xl font-fantasy font-bold text-dnd-red w-16 text-center bg-transparent border-b border-dnd-red" value={localData.classe_armadura} onChange={(e) => handleTextChange('classe_armadura', parseInt(e.target.value))} />
                        ) : (
                          <div className="text-3xl font-fantasy font-bold text-dnd-red">{localData.classe_armadura}</div>
                        )}
                      </div>
                      <div className="text-center">
                        <div className="text-xs font-bold uppercase text-gray-600">Iniciativa</div>
                        {isEditing ? (
                          <input type="number" className="text-3xl font-fantasy font-bold text-dnd-red w-16 text-center bg-transparent border-b border-dnd-red" value={localData.iniciativa} onChange={(e) => handleTextChange('iniciativa', parseInt(e.target.value))} />
                        ) : (
                          <div className="text-3xl font-fantasy font-bold text-dnd-red">
                            {localData.iniciativa >= 0 ? `+${localData.iniciativa}` : localData.iniciativa}
                          </div>
                        )}
                      </div>
                      <div className="text-center">
                        <div className="text-xs font-bold uppercase text-gray-600">Deslocamento</div>
                        {isEditing ? (
                          <div className="flex items-center justify-center">
                             <input type="number" className="text-3xl font-fantasy font-bold text-dnd-red w-12 text-center bg-transparent border-b border-dnd-red" value={localData.deslocamento} onChange={(e) => handleTextChange('deslocamento', parseInt(e.target.value))} />
                             <span className="text-dnd-red font-bold">m</span>
                          </div>
                        ) : (
                          <div className="text-3xl font-fantasy font-bold text-dnd-red">{localData.deslocamento}m</div>
                        )}
                      </div>
                      <div className="text-center relative">
                        <div className="text-xs font-bold uppercase text-gray-600">Vida Atual</div>
                        <div className="flex items-center gap-2 justify-center">
                          {!isEditing && (
                            <button onClick={() => handleHpChange(-1)} className="w-6 h-6 bg-red-200 text-red-800 rounded-full flex items-center justify-center hover:bg-red-300 font-bold text-xs">-</button>
                          )}
                          {isEditing ? (
                            <input type="number" className="text-3xl font-fantasy font-bold text-green-700 w-16 text-center bg-transparent border-b border-dnd-red" value={localData.vida_atual} onChange={(e) => handleTextChange('vida_atual', parseInt(e.target.value))} />
                          ) : (
                            <div className={`text-3xl font-fantasy font-bold ${localData.vida_atual && localData.vida_atual < localData.vida_maxima / 2 ? 'text-red-600' : 'text-green-700'}`}>
                              {localData.vida_atual}
                            </div>
                          )}
                          {!isEditing && (
                            <button onClick={() => handleHpChange(1)} className="w-6 h-6 bg-green-200 text-green-800 rounded-full flex items-center justify-center hover:bg-green-300 font-bold text-xs">+</button>
                          )}
                        </div>
                      </div>
                      <div className="text-center">
                        <div className="text-xs font-bold uppercase text-gray-600">Vida Máxima</div>
                        {isEditing ? (
                          <input type="number" className="text-3xl font-fantasy font-bold text-dnd-red w-16 text-center bg-transparent border-b border-dnd-red" value={localData.vida_maxima} onChange={(e) => handleTextChange('vida_maxima', parseInt(e.target.value))} />
                        ) : (
                          <div className="text-3xl font-fantasy font-bold text-dnd-red">{localData.vida_maxima}</div>
                        )}
                      </div>
                       <div className="text-center">
                        <div className="text-xs font-bold uppercase text-gray-600 mb-1">Testes de Morte</div>
                        <div className="flex flex-col gap-1">
                          <DeathSaveCircles 
                            label="SUCESSO" 
                            count={localData.death_saves?.successes || 0} 
                            onChange={(v) => handleDeathSaveChange('successes', v)}
                            isEditing={isEditing}
                          />
                          <DeathSaveCircles 
                            label="FALHA" 
                            count={localData.death_saves?.failures || 0} 
                            onChange={(v) => handleDeathSaveChange('failures', v)}
                            isEditing={isEditing}
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {sectionId === 'weapons' && (
                    <div className="bg-white/40 p-4 rounded-lg border border-leather/30">
                      <h3 className="font-fantasy font-bold text-dnd-red border-b border-dnd-red mb-2 flex items-center gap-2">
                         <span className="text-lg">⚔️</span> Armas & Ataques
                      </h3>
                      <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left">
                          <thead>
                            <tr className="border-b border-leather/20 text-[10px] uppercase text-stone-500 font-bold">
                              <th className="pb-1">Nome</th>
                              <th className="pb-1 text-center">Ataque</th>
                              <th className="pb-1 text-center">Dano</th>
                            </tr>
                          </thead>
                          <tbody>
                            {(localData.armas || []).map((arma, i) => (
                              <tr key={i} className="border-b border-leather/10 last:border-0">
                                <td className="py-2 font-bold text-gray-800">{arma.nome}</td>
                                <td className="py-2 text-center text-dnd-red font-bold">{arma.ataque}</td>
                                <td className="py-2 text-center italic text-gray-700">{arma.dano}</td>
                              </tr>
                            ))}
                            {(!localData.armas || localData.armas.length === 0) && (
                              <tr>
                                <td colSpan={3} className="py-4 text-center text-gray-500 italic">Nenhuma arma registrada.</td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {sectionId === 'rp_details' && (
                    <div className="bg-white/40 p-4 rounded-lg border border-leather/30 shadow-sm">
                      <h3 className="font-fantasy font-bold text-gray-700 text-sm mb-1">Peculiaridades & Detalhes</h3>
                      <div className="flex flex-col gap-2">
                        <div className="bg-white/50 p-2 rounded text-sm border border-leather/10">
                          <span className="font-bold text-xs uppercase text-dnd-red block">Talento / Hobby</span>
                          {isEditing ? (
                            <input className="w-full bg-transparent border-b border-gray-400 focus:outline-none focus:border-dnd-red" value={localData.talento} onChange={(e) => handleTextChange('talento', e.target.value)} />
                          ) : (
                            <span className="italic text-gray-800">{localData.talento || "-"}</span>
                          )}
                        </div>
                        <div className="bg-white/50 p-2 rounded text-sm border border-leather/10">
                          <span className="font-bold text-xs uppercase text-dnd-red block">Maneirismo</span>
                          {isEditing ? (
                            <input className="w-full bg-transparent border-b border-gray-400 focus:outline-none focus:border-dnd-red" value={localData.maneirismo} onChange={(e) => handleTextChange('maneirismo', e.target.value)} />
                          ) : (
                            <span className="italic text-gray-800">{localData.maneirismo || "-"}</span>
                          )}
                        </div>
                        <div className="bg-white/50 p-2 rounded text-sm border border-leather/10">
                          <span className="font-bold text-xs uppercase text-dnd-red block">Interação</span>
                          {isEditing ? (
                            <input className="w-full bg-transparent border-b border-gray-400 focus:outline-none focus:border-dnd-red" value={localData.interacao} onChange={(e) => handleTextChange('interacao', e.target.value)} />
                          ) : (
                            <span className="italic text-gray-800">{localData.interacao || "-"}</span>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {sectionId === 'history' && (
                    <div className="bg-white/40 p-4 rounded-lg border border-leather/30">
                      <h3 className="font-fantasy font-bold text-dnd-red border-b border-dnd-red mb-2">História</h3>
                      {isEditing ? (
                        <textarea 
                          className="w-full h-80 text-sm bg-white/80 p-2 border border-gray-300 rounded focus:ring-2 focus:ring-dnd-red focus:outline-none"
                          value={localData.historia_resumida}
                          onChange={(e) => handleTextChange('historia_resumida', e.target.value)}
                        />
                      ) : (
                        <p className="text-sm leading-relaxed italic text-gray-800 whitespace-pre-line">
                          {localData.historia_resumida}
                        </p>
                      )}
                    </div>
                  )}

                  {sectionId === 'personality' && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="bg-white/40 p-3 rounded border-l-4 border-dnd-red">
                        <span className="font-bold text-xs uppercase text-gray-600 block">Personalidade</span>
                        {isEditing ? (
                          <textarea className="w-full text-sm bg-white/80 p-1 mt-1 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-dnd-red" value={localData.tracos_personalidade} onChange={(e) => handleTextChange('tracos_personalidade', e.target.value)} />
                        ) : (
                          <p className="text-sm">{localData.tracos_personalidade}</p>
                        )}
                      </div>
                      <div className="bg-white/40 p-3 rounded border-l-4 border-amber-600">
                        <span className="font-bold text-xs uppercase text-gray-600 block">Ideais</span>
                        {isEditing ? (
                          <textarea className="w-full text-sm bg-white/80 p-1 mt-1 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-amber-600" value={localData.ideais} onChange={(e) => handleTextChange('ideais', e.target.value)} />
                        ) : (
                          <p className="text-sm">{localData.ideais}</p>
                        )}
                      </div>
                      <div className="bg-white/40 p-3 rounded border-l-4 border-blue-600">
                        <span className="font-bold text-xs uppercase text-gray-600 block">Vínculos</span>
                        {isEditing ? (
                          <textarea className="w-full text-sm bg-white/80 p-1 mt-1 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-600" value={localData.vinculos} onChange={(e) => handleTextChange('vinculos', e.target.value)} />
                        ) : (
                          <p className="text-sm">{localData.vinculos}</p>
                        )}
                      </div>
                      <div className="bg-white/40 p-3 rounded border-l-4 border-gray-600">
                        <span className="font-bold text-xs uppercase text-gray-600 block">Defeitos</span>
                        {isEditing ? (
                          <textarea className="w-full text-sm bg-white/80 p-1 mt-1 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-gray-600" value={localData.defeitos} onChange={(e) => handleTextChange('defeitos', e.target.value)} />
                        ) : (
                          <p className="text-sm">{localData.defeitos}</p>
                        )}
                      </div>
                    </div>
                  )}

                  {sectionId === 'equipment' && (
                    <div className="bg-white/40 p-4 rounded-lg border border-leather/30">
                      <h3 className="font-fantasy font-bold text-dnd-red border-b border-dnd-red mb-2">Equipamento Inicial</h3>
                      {isEditing ? (
                        <textarea 
                          className="w-full h-32 text-sm bg-white/80 border border-gray-300 rounded p-2 focus:outline-none focus:ring-2 focus:ring-dnd-red"
                          value={localData.equipamentos.join('\n')}
                          onChange={(e) => handleArrayChange('equipamentos', e.target.value.split('\n'))}
                        />
                      ) : (
                        <ul className="list-none text-sm space-y-2">
                          {localData.equipamentos.map((item, i) => (
                            <li key={i} className="flex items-start">
                              <span className="w-1.5 h-1.5 bg-dnd-red rounded-full mr-2 mt-1.5 flex-shrink-0"></span>
                              <span className="text-gray-800">{item}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}

                  {sectionId === 'spells' && ((localData.magias && localData.magias.length > 0) || isEditing) && (
                    <div className="bg-white/40 p-4 rounded-lg border border-leather/30">
                      <h3 className="font-fantasy font-bold text-purple-900 border-b border-purple-900 mb-2 flex items-center gap-2">
                         <span className="text-lg">✨</span> Magias Conhecidas
                      </h3>
                      {isEditing ? (
                        <textarea 
                          className="w-full h-32 text-sm bg-white/80 border border-gray-300 rounded p-2 focus:outline-none focus:ring-2 focus:ring-purple-900"
                          placeholder="Separe magias por linha"
                          value={localData.magias?.join('\n') || ''}
                          onChange={(e) => handleArrayChange('magias', e.target.value.split('\n'))}
                        />
                      ) : (
                        <div className="flex flex-wrap gap-2">
                          {localData.magias?.map((spell, i) => (
                            <div key={i} className="flex items-center px-3 py-1 bg-purple-50 text-purple-900 rounded-full text-sm font-semibold border border-purple-200 shadow-sm hover:shadow-md transition-shadow cursor-default">
                              <span className="text-xs mr-1 opacity-70">⚡</span>
                              {spell}
                            </div>
                          ))}
                          {(!localData.magias || localData.magias.length === 0) && <span className="text-xs italic text-gray-500">Nenhuma magia</span>}
                        </div>
                      )}
                    </div>
                  )}

                  {sectionId === 'abilities' && (
                    <div className="bg-white/40 p-4 rounded-lg border border-leather/30">
                      <h3 className="font-fantasy font-bold text-dnd-red border-b border-dnd-red mb-2 flex items-center gap-2">
                         <span className="text-lg">★</span> Habilidades de Classe & Raça
                      </h3>
                      {isEditing ? (
                        <textarea 
                          className="w-full h-40 text-sm bg-white/80 border border-gray-300 rounded p-2 focus:outline-none focus:ring-2 focus:ring-dnd-red"
                          placeholder="Visão no Escuro, Ataque Furtivo, Fúria, etc. (Separe por linha)"
                          value={(localData.habilidades || []).join('\n')}
                          onChange={(e) => handleArrayChange('habilidades', e.target.value.split('\n'))}
                        />
                      ) : (
                        <ul className="grid grid-cols-1 md:grid-cols-2 gap-x-4 gap-y-2 text-sm">
                          {(localData.habilidades || []).map((ability, i) => (
                            <li key={i} className="flex items-start">
                               <span className="text-dnd-red mr-2 font-bold">♦</span>
                               <span className="text-gray-800">{ability}</span>
                            </li>
                          ))}
                          {(!localData.habilidades || localData.habilidades.length === 0) && (
                             <li className="text-gray-500 italic col-span-full">Nenhuma habilidade registrada.</li>
                          )}
                        </ul>
                      )}
                    </div>
                  )}
                </SortableItem>
              ))}
            </div>
          </SortableContext>
        </DndContext>
      </div>
    </div>
  );
};

export default CharacterSheet;

// --- Fim de CharacterSheet.tsx ---
