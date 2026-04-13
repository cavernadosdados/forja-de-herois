// Autor: Assistente
// Suporte do SO: Multi-plataforma
// Descrição: Componente que renderiza a ficha oficial de D&D 5e preenchida com dados do personagem.

import React, { useEffect, useState } from 'react';
import { CharacterData } from '../types';

interface OfficialSheetProps {
  data: CharacterData;
  containerRef: React.RefObject<HTMLDivElement | null>;
}

const OfficialSheet: React.FC<OfficialSheetProps> = ({ data, containerRef }) => {
  const [bgUrl, setBgUrl] = useState<string | null>(null);
  const page1Url = "https://raw.githubusercontent.com/GageS/dnd-5e-character-sheet/master/img/character-sheet-p1.png";
  
  useEffect(() => {
    // Carrega a imagem via fetch para garantir que o CORS seja respeitado e converte para Blob URL
    fetch(page1Url)
      .then(res => res.blob())
      .then(blob => {
        const url = URL.createObjectURL(blob);
        setBgUrl(url);
      })
      .catch(err => console.error("Erro ao carregar fundo da ficha:", err));
    
    return () => {
      if (bgUrl) URL.revokeObjectURL(bgUrl);
    };
  }, []);

  const getModStr = (val: number) => (val >= 0 ? `+${val}` : `${val}`);

  if (!bgUrl) return <div ref={containerRef} className="fixed -left-[9999px]">Carregando Ficha...</div>;

  return (
    <div 
      ref={containerRef} 
      className="fixed -left-[9999px] top-0 flex flex-col gap-0 bg-white"
      style={{ width: '800px' }}
    >
      {/* PÁGINA 1 */}
      <div className="relative w-[800px] h-[1131px] overflow-hidden bg-white">
        <img 
          src={bgUrl} 
          className="absolute inset-0 w-full h-full object-contain" 
          alt="Ficha P1"
        />
        
        {/* Cabeçalho */}
        <div className="absolute top-[85px] left-[70px] text-lg font-bold">{data.nome}</div>
        <div className="absolute top-[65px] left-[350px] text-sm">{data.classe} {data.nivel}</div>
        <div className="absolute top-[65px] left-[500px] text-sm">{data.antecedente}</div>
        <div className="absolute top-[95px] left-[350px] text-sm">{data.raca}</div>
        <div className="absolute top-[95px] left-[500px] text-sm">{data.tendencia}</div>

        {/* Atributos */}
        <div className="absolute top-[215px] left-[75px] text-xl font-bold text-center w-10">{getModStr(data.modificadores.Forca)}</div>
        <div className="absolute top-[245px] left-[85px] text-xs">{data.atributos.Forca}</div>

        <div className="absolute top-[305px] left-[75px] text-xl font-bold text-center w-10">{getModStr(data.modificadores.Destreza)}</div>
        <div className="absolute top-[335px] left-[85px] text-xs">{data.atributos.Destreza}</div>

        <div className="absolute top-[395px] left-[75px] text-xl font-bold text-center w-10">{getModStr(data.modificadores.Constituicao)}</div>
        <div className="absolute top-[425px] left-[85px] text-xs">{data.atributos.Constituicao}</div>

        <div className="absolute top-[485px] left-[75px] text-xl font-bold text-center w-10">{getModStr(data.modificadores.Inteligencia)}</div>
        <div className="absolute top-[515px] left-[85px] text-xs">{data.atributos.Inteligencia}</div>

        <div className="absolute top-[575px] left-[75px] text-xl font-bold text-center w-10">{getModStr(data.modificadores.Sabedoria)}</div>
        <div className="absolute top-[605px] left-[85px] text-xs">{data.atributos.Sabedoria}</div>

        <div className="absolute top-[665px] left-[75px] text-xl font-bold text-center w-10">{getModStr(data.modificadores.Carisma)}</div>
        <div className="absolute top-[695px] left-[85px] text-xs">{data.atributos.Carisma}</div>

        {/* Status Combate */}
        <div className="absolute top-[205px] left-[325px] text-2xl font-bold">{data.classe_armadura}</div>
        <div className="absolute top-[205px] left-[400px] text-2xl font-bold">{getModStr(data.iniciativa)}</div>
        <div className="absolute top-[205px] left-[485px] text-2xl font-bold">{data.deslocamento}m</div>
        
        <div className="absolute top-[295px] left-[400px] text-xl font-bold">{data.vida_maxima}</div>
        <div className="absolute top-[340px] left-[400px] text-2xl font-bold">{data.vida_atual}</div>

        {/* Perícias (Simplificado para o exemplo) */}
        <div className="absolute top-[435px] left-[155px] text-[10px] space-y-[14.5px]">
          {/* Mapear as perícias que o personagem possui */}
          <div className={data.pericias.includes('Acrobacia') ? 'font-bold' : ''}>{data.pericias.includes('Acrobacia') ? '●' : '○'}</div>
          {/* ... outras perícias seguiriam este padrão de coordenadas */}
        </div>

        {/* Características e Habilidades */}
        <div className="absolute top-[520px] left-[550px] w-[220px] h-[550px] text-[9px] leading-tight overflow-hidden">
          {data.habilidades.map((h, i) => (
            <div key={i} className="mb-1"><strong>• {h.split(':')[0]}:</strong> {h.split(':')[1] || ''}</div>
          ))}
        </div>

        {/* Equipamento */}
        <div className="absolute top-[850px] left-[350px] w-[180px] h-[200px] text-[9px]">
          {data.equipamentos.join(', ')}
        </div>
      </div>
    </div>
  );
};

export default OfficialSheet;

// --- Fim de OfficialSheet.tsx ---
