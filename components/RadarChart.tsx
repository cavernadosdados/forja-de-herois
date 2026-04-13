// Autor: -SUBSTITUA PELO SEU NOME-
// Suporte do SO: -SUBSTITUA PELO SUPORTE DO SEU SO-
// Descrição: Gráfico de radar para visualização de atributos de D&D.

import React from 'react';
import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  ResponsiveContainer,
} from 'recharts';

interface StatsRadarProps {
  stats: {
    Forca: number;
    Destreza: number;
    Constituicao: number;
    Inteligencia: number;
    Sabedoria: number;
    Carisma: number;
  };
}

const StatsRadar: React.FC<StatsRadarProps> = ({ stats }) => {
  const data = [
    { subject: 'FOR', A: stats.Forca, fullMark: 20 },
    { subject: 'DES', A: stats.Destreza, fullMark: 20 },
    { subject: 'CON', A: stats.Constituicao, fullMark: 20 },
    { subject: 'INT', A: stats.Inteligencia, fullMark: 20 },
    { subject: 'SAB', A: stats.Sabedoria, fullMark: 20 },
    { subject: 'CAR', A: stats.Carisma, fullMark: 20 },
  ];

  return (
    <div className="w-full h-48 flex items-center justify-center">
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart cx="50%" cy="50%" outerRadius="70%" data={data}>
          <PolarGrid stroke="#8b4513" strokeOpacity={0.2} />
          <PolarAngleAxis 
            dataKey="subject" 
            tick={{ fill: '#4a3728', fontSize: 10, fontWeight: 'bold' }} 
          />
          <Radar
            name="Atributos"
            dataKey="A"
            stroke="#b91c1c"
            fill="#b91c1c"
            fillOpacity={0.5}
          />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
};

export default StatsRadar;

// --- Fim de RadarChart.tsx ---
