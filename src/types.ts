// Autor: -SUBSTITUA PELO SEU NOME-
// Suporte do SO: -SUBSTITUA PELO SUPORTE DO SEU SO-
// Descrição: Definições de tipos para o sistema de ficha de personagem D&D 5e.

export interface AbilityScores {
  Forca: number;
  Destreza: number;
  Constituicao: number;
  Inteligencia: number;
  Sabedoria: number;
  Carisma: number;
}

export interface DeathSaves {
  successes: number;
  failures: number;
}

export interface Weapon {
  nome: string;
  ataque: string;
  dano: string;
}

export interface CharacterData {
  id?: string;
  userId?: string;
  nome: string;
  raca: string;
  classe: string;
  nivel: number;
  antecedente: string;
  tendencia: string;
  atributos: AbilityScores;
  modificadores: AbilityScores;
  vida_maxima: number;
  vida_atual: number;
  death_saves: DeathSaves;
  classe_armadura: number;
  deslocamento: number;
  iniciativa: number;
  bonus_proficiencia: number;
  pericias: string[];
  equipamentos: string[];
  armas: Weapon[];
  habilidades: string[];
  magias: string[];
  
  imagem_url?: string;

  historia_resumida: string;
  talento: string;
  maneirismo: string;
  interacao: string;
  
  tracos_personalidade: string;
  ideais: string;
  vinculos: string;
  defeitos: string;

  sectionOrder?: string[];
}

export enum GenerationStatus {
  IDLE = 'IDLE',
  GENERATING = 'GENERATING',
  SUCCESS = 'SUCCESS',
  ERROR = 'ERROR'
}

export interface ImageGenerationSettings {
  style: string;
  pose: string;
  angle: string;
  lighting: string;
  action: boolean;
}

// --- Fim de types.ts ---
