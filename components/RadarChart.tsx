import React from 'react';
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, ResponsiveContainer } from 'recharts';
import { AbilityScores } from '../types';

interface StatsRadarProps {
  stats: AbilityScores;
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
    <div className="h-64 w-full relative z-10">
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart cx="50%" cy="50%" outerRadius="70%" data={data}>
          <PolarGrid stroke="#5D4037" strokeOpacity={0.3} />
          <PolarAngleAxis dataKey="subject" tick={{ fill: '#5D4037', fontSize: 12, fontWeight: 'bold', fontFamily: 'Cinzel' }} />
          <Radar
            name="Atributos"
            dataKey="A"
            stroke="#8B0000"
            strokeWidth={2}
            fill="#8B0000"
            fillOpacity={0.4}
          />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
};

export default StatsRadar;