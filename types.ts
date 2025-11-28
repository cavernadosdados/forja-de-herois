export interface AbilityScores {
  Forca: number;
  Destreza: number;
  Constituicao: number;
  Inteligencia: number;
  Sabedoria: number;
  Carisma: number;
}

export interface CharacterData {
  nome: string;
  raca: string;
  classe: string;
  nivel: number;
  antecedente: string;
  tendencia: string;
  atributos: AbilityScores;
  modificadores: AbilityScores;
  vida_maxima: number;
  classe_armadura: number;
  deslocamento: number; // em metros
  iniciativa: number;
  bonus_proficiencia: number;
  pericias: string[];
  equipamentos: string[];
  habilidades: string[]; // Traços raciais e características de classe
  magias: string[]; // Se aplicável
  historia_resumida: string;
  tracos_personalidade: string;
  ideais: string;
  vinculos: string;
  defeitos: string;
}

export enum GenerationStatus {
  IDLE = 'IDLE',
  GENERATING = 'GENERATING',
  SUCCESS = 'SUCCESS',
  ERROR = 'ERROR'
}