// Autor: -SUBSTITUA PELO SEU NOME-
// Suporte do SO: -SUBSTITUA PELO SUPORTE DO SEU SO-
// Descrição: Serviço de integração com Gemini para geração de personagens D&D 5e com raças de Monstros do Multiverso e PHB.

import { GoogleGenAI, Type } from "@google/genai";
import { CharacterData, ImageGenerationSettings } from "../types";

const DND_CONTEXT = `
REGRAS DO D&D 5ª EDIÇÃO (Baseado no Livro do Jogador, Guia de Xanathar e Mordenkainen Apresenta: Monstros do Multiverso):

1. CRIAÇÃO DE PERSONAGEM (Regras de Monstros do Multiverso & PHB):
   - Aumento de Atributo: +2 em um e +1 em outro, OU +1 em três atributos diferentes (Regra de Tasha/Multiverso).
   - Idiomas: Comum e outro idioma acordado com o DM.
   - Tipo de Criatura: A maioria é Humanoide, mas alguns são Feéricos (Centauro, Duplicante, Fada, Sátiro).

2. RAÇAS PADRÃO (Livro do Jogador):
   - Anão: Resiliência Anã, Conhecimento de Pedra, Visão no Escuro.
   - Elfo: Ancestralidade Feérica, Transe, Sentidos Aguçados.
   - Halfling: Sortudo, Bravura, Agilidade Halfling.
   - Humano: Versatilidade (Perícia e Talento extra se variante).
   - Draconato: Ancestralidade Dracônica (Sopro e Resistência).
   - Gnomo: Astúcia Gnômica, Visão no Escuro.
   - Meio-Elfo: Versatilidade em Perícias, Ancestralidade Feérica.
   - Meio-Orc: Ataques Selvagens, Resistência Implacável.
   - Tiefling: Resistência Infernal, Legado Infernal (Magias).

3. RAÇAS (Mordenkainen Apresenta: Monstros do Multiverso):
   - Aarakocra: Voo (sem armadura média/pesada), Garras (1d6), Lufada de Vento (3º nível).
   - Aasimar: Mãos Curativas (d4s = bônus prof.), Truque Luz, Resistência Celestial. Revelação Celestial (3º nível): Consumação Radiante, Espírito Radiante (Voo) ou Manto Necrótico.
   - Bugurso: Ataque Surpresa (2d6), Membros Longos (+1.5m alcance), Sorrateiro, Porte Poderoso.
   - Centauro: Feérico, 12m, Carga (ataque bônus cascos), Cascos (1d6), Afinidade com a Natureza.
   - Duergar: Fortitude Psiônica, Magia Duergar (3º: Aumentar/Reduzir, 5º: Invisibilidade), Resistência a Toxinas.
   - Duplicante: Feérico, Instinto Duplicante (2 perícias), Metamorfo (mudar aparência/voz/tamanho).
   - Eladrin: Passo Feérico (Teleporte 9m + efeito da estação no 3º nível: Outono, Inverno, Primavera, Verão).
   - Elfo Marinho: Natação, Anfíbio, Amigo do Mar (falar com animais aquáticos), Resistência Gélido.
   - Fada: Feérico, Voo, Magia das Fadas (Arte Druídica, 3º: Fogo das Fadas, 5º: Aumentar/Reduzir).
   - Firbolg: Fala da Fera e da Folha, Magia Firbolg (Detectar Magia, Disfarçar-se), Passo Oculto (invisibilidade bônus).
   - Genasi: 
     * Água: Anfíbio, Resistência Ácido, Chamado da Onda (3º: Criar/Destruir Água, 5º: Caminhar sobre Águas).
     * Ar: 10.5m, Fôlego Infinito, Resistência Elétrica, Unir-se ao Vento (3º: Queda Suave, 5º: Levitação).
     * Fogo: Resistência Fogo, Abarcar a Chama (3º: Mãos Flamejantes, 5º: Lâmina Flamejante).
     * Terra: Caminhada Telúrica, Fundir-se à Pedra (5º: Passo sem Rastro).
   - Githyanki: Conhecimento Astral (perícia/arma extra), Psionismo (3º: Salto, 5º: Passo Nebuloso), Resiliência Psíquica.
   - Githzerai: Disciplina Mental, Psionismo (3º: Égide, 5º: Detectar Pensamentos), Resiliência Psíquica.
   - Gnomo das Profundezas: Camuflagem Svirfneblin, Dádiva (3º: Disfarçar-se, 5º: Indetectável), Resistência à Magia.
   - Goblin: Fuga Ligeira (Desengajar/Esconder bônus), Fúria dos Pequenos (dano extra), Ancestralidade Feérica.
   - Golias: Duro como Pedra (reduzir dano 1d12+Con), Nascido nas Montanhas (Resistência Gélido), Pequeno Gigante.
   - Hobgoblin: Presente Feérico (Ajudar bônus + efeito no 3º: Hospitalidade, Despeito ou Passagem), Sorte dos Muitos.
   - Kenku: Especialista em Cópias, Lembrança Kenku (vantagem em perícias), Mimetismo.
   - Kobold: Grito Dracônico (vantagem aliados), Legado Kobold (Astúcia, Enfrentamento ou Feitiçaria).
   - Laparlonj (Harengon): Disparo da Lebre (+Iniciativa), Salto do Coelho, Sorte nos Pés (1d4 salvaguarda Des).
   - Minotauro: Chifrada em Arranco, Chifres (1d6), Chifres de Aríete (empurrar bônus), Memória Labiríntica.
   - Morfos (Shifter): Instintos Bestiais, Morfismo (Transformar bônus: Caça Selvagem, Passo Ágil, Pele de Fera ou Presa Longa).
   - Orc: Pico de Adrenalina (Correr bônus + PV temp), Resistência Implacável, Porte Poderoso.
   - Reptante (Lizardfolk): Armadura Natural (13+Des), Mandíbula Faminta (ataque bônus + PV temp), Mordida (1d6).
   - Sátiro: Feérico, 10.5m, Aríete (1d6), Farrista, Resistência a Magia, Saltos de Alegria.
   - Shadar-kai: Benção da Rainha Corvo (Teleporte + Resistência no 3º), Resistência Necrótica.
   - Tabaxi: Escalada, Agilidade Felina (dobrar velocidade), Garras (1d6), Talento Felino.
   - Tortuga: Armadura Natural (CA 17), Casco Defensivo (+4 CA), Garras (1d6), Prender a Respiração.
   - Tritão: Anfíbio, Controle Ar/Água (3º: Névoa/Lufada, 5º: Caminhar Águas), Resistência Gélido, Emissário do Mar.
   - Yuan-ti: Conjuração Ofídica (Amizade Animal, 3º: Sugestão), Resistência a Magia e Veneno.

3. CLASSES E SUBCLASSES (Incluindo XANATHAR):
   - Bárbaro: Berserker, Totêmico, Guardião Ancestral, Arauto da Tempestade, Fanático.
   - Bardo: Conhecimento, Bravura, Glamour, Espadas, Sussurros.
   - Bruxo: Arquifada, Corruptor, Grande Antigo, Celestial, Lâmina Maldita.
   - Clérigo: Conhecimento, Enganação, Guerra, Luz, Natureza, Tempestade, Vida, Forja, Sepultura.
   - Druida: Terra, Lua, Sonhos, Pastor.
   - Feiticeiro: Dracônica, Selvagem, Alma Favorecida, Sombras, Tempestade.
   - Guerreiro: Campeão, Cavaleiro Arcano, Mestre de Batalha, Arqueiro Arcano, Cavaleiro, Samurai.
   - Ladino: Assassino, Ladrão, Trapaceiro Arcano, Inquiridor, Mentor, Batedor, Espadachim.
   - Mago: Abjuração, Conjuração, Adivinhação, Encantamento, Evocação, Ilusão, Necromancia, Transmutação, Guerra.
   - Monge: Mão Aberta, Sombra, Quatro Elementos, Mestre Bêbado, Kensei, Alma Solar.
   - Paladino: Devoção, Anciões, Vingança, Conquista, Redenção.
   - Patrulheiro: Caçador, Mestre das Bestas, Perseguidor Obscuro, Andarilho do Horizonte, Exterminador de Monstros.

3. TALENTOS RACIAIS (XANATHAR - APÊNDICE):
   - Anão: Agachamento Ágil, Fortitude Anã.
   - Draconato: Couro de Dragão (CA natural), Temor Dracônico.
   - Elfo: Precisão Élfica (reroll vantagem), Teleporte das Fadas (Alto Elfo), Alta Magia Drow (Drow), Magia do Elfo da Floresta.
   - Gnomo: Desvanecer (invisibilidade breve).
   - Halfling: Boa Sorte, Segunda Chance.
   - Humano/Meio-Elfo/Meio-Orc: Prodígio (Perícia, Especialização e Idioma).
   - Meio-Orc: Fúria Orc.
   - Tiefling: Chamas de Phlegethos, Constituição Infernal.

4. MAGIAS DO GUIA DE XANATHAR (Exemplos Notáveis):
   - Truques: Criar Fogueira, Lufada, Moldar Água, Moldar Terra, Palavra de Resplandor, Pedra Encantada, Praga, Tocar os Mortos.
   - Nível 1: Absorver Elementos, Catapulta, Cerimônia, Caos Bolt, Escrita Ilusória, Faca de Gelo, Tremor de Terra, Vínculo com a Besta.
   - Nível 2: Abraço Terrestre, Alento de Dragão, Lâmina Sombria (Shadow Blade), Passo Nebuloso (Misty Step - já existia, mas expandido), Pirotecnia, Vento Protetor.
   - Nível 3: Erupção de Terra, Flechas Flamejantes, Invocar Inimigos, Maremoto, Pequeno Servo, Transferência de Vida, Trovão.
   - Nível 4: Esfera Aquosa, Guardião da Natureza, Raio Adoecente.
   - Nível 5: Aurora, Dança Macabra, Golpe de Vento de Aço (Steel Wind Strike), Inundação de Energia Negativa, Passo Distante.
`;

const characterSchema = {
  type: Type.OBJECT,
  properties: {
    nome: { type: Type.STRING, description: "Nome criativo do personagem adequado à raça" },
    raca: { type: Type.STRING, description: "Raça baseada no contexto fornecido" },
    classe: { type: Type.STRING, description: "Classe e Subclasse (se nível >= 3) baseada no contexto" },
    nivel: { type: Type.INTEGER, description: "Nível do personagem" },
    antecedente: { type: Type.STRING, description: "Antecedente do Capítulo 4" },
    tendencia: { type: Type.STRING, description: "Alinhamento moral (ex: Caótico Bom)" },
    atributos: {
      type: Type.OBJECT,
      properties: {
        Forca: { type: Type.INTEGER },
        Destreza: { type: Type.INTEGER },
        Constituicao: { type: Type.INTEGER },
        Inteligencia: { type: Type.INTEGER },
        Sabedoria: { type: Type.INTEGER },
        Carisma: { type: Type.INTEGER },
      },
      required: ["Forca", "Destreza", "Constituicao", "Inteligencia", "Sabedoria", "Carisma"]
    },
    modificadores: {
      type: Type.OBJECT,
      properties: {
        Forca: { type: Type.INTEGER },
        Destreza: { type: Type.INTEGER },
        Constituicao: { type: Type.INTEGER },
        Inteligencia: { type: Type.INTEGER },
        Sabedoria: { type: Type.INTEGER },
        Carisma: { type: Type.INTEGER },
      },
      required: ["Forca", "Destreza", "Constituicao", "Inteligencia", "Sabedoria", "Carisma"]
    },
    vida_maxima: { type: Type.INTEGER },
    vida_atual: { type: Type.INTEGER, description: "Vida atual do personagem (inicialmente igual à máxima)" },
    death_saves: {
      type: Type.OBJECT,
      properties: {
        successes: { type: Type.INTEGER, description: "Inicializar com 0" },
        failures: { type: Type.INTEGER, description: "Inicializar com 0" }
      },
      required: ["successes", "failures"]
    },
    classe_armadura: { type: Type.INTEGER },
    deslocamento: { type: Type.INTEGER, description: "Em metros (ex: 9, 7.5, 6)" },
    iniciativa: { type: Type.INTEGER },
    bonus_proficiencia: { type: Type.INTEGER },
    pericias: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Lista de perícias (ex: Furtividade, Arcanismo)" },
    equipamentos: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Lista de itens, armas e armaduras. Inclua Itens Mágicos Comuns do Xanathar se fizer sentido." },
    armas: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          nome: { type: Type.STRING },
          ataque: { type: Type.STRING, description: "Bônus de ataque (ex: +5)" },
          dano: { type: Type.STRING, description: "Fórmula de dano (ex: 1d8+3)" }
        },
        required: ["nome", "ataque", "dano"]
      },
      description: "Lista de armas principais do personagem."
    },
    habilidades: { 
      type: Type.ARRAY, 
      items: { type: Type.STRING },
      description: "Lista COMPLETA de traços raciais (incluindo Talentos Raciais do Xanathar se aplicável), características de classe e subclasse. Inclua descrições curtas."
    },
    magias: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Lista de Truques e Magias conhecidas/preparadas baseadas na classe e nível." },
    historia_resumida: { 
      type: Type.STRING, 
      description: "Uma história DETALHADA e RICA (mínimo 2 parágrafos) cobrindo origem, família, eventos marcantes da vida e motivação, usando as tabelas 'Esta é Sua Vida' do Xanathar como inspiração." 
    },
    talento: { 
      type: Type.STRING, 
      description: "Um Talento ou Hobby único (Ex: Ótimo com crianças, Bebe até cair, Carpinteiro experiente, Malabarista, Memória perfeita, etc.)" 
    },
    maneirismo: { 
      type: Type.STRING, 
      description: "Um tique verbal ou físico (Ex: Usa palavra errada, Mastiga algo, Faz trocadilhos, Enrola o cabelo, Fala alto, Olha pro horizonte, etc.)" 
    },
    interacao: { 
      type: Type.STRING, 
      description: "Traço de interação com outros (Ex: Desconfiado, Quieto, Curioso, Argumentativo, Amigável, Rude, etc.)" 
    },
    tracos_personalidade: { type: Type.STRING },
    ideais: { type: Type.STRING },
    vinculos: { type: Type.STRING },
    defeitos: { type: Type.STRING },
  },
  required: ["nome", "raca", "classe", "atributos", "modificadores", "vida_maxima", "vida_atual", "death_saves", "classe_armadura", "historia_resumida", "talento", "maneirismo", "interacao", "habilidades", "armas"]
};

export const generateCharacter = async (userDescription: string): Promise<CharacterData> => {
  if (!process.env.API_KEY) {
    throw new Error("API Key não encontrada. Configure process.env.API_KEY.");
  }

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const model = "gemini-3-flash-preview"; 
  
  const prompt = `
    Você é um Mestre de D&D 5ª Edição especialista, com acesso completo ao Livro do Jogador, Guia de Volo e Guia de Xanathar.
    Crie uma ficha de personagem completa e rica baseada na descrição do usuário.
    
    CONTEXTO DE REGRAS:
    ${DND_CONTEXT}
    
    DESCRIÇÃO DO USUÁRIO: "${userDescription}"
    
    Instruções:
    1. Analise a descrição e crie um personagem mecanicamente sólido e interpretativamente rico.
    2. ROLEPLAY DO XANATHAR: É OBRIGATÓRIO preencher os campos 'talento', 'maneirismo' e 'interacao' com características criativas baseadas nas tabelas de peculiaridades do Xanathar.
    3. HISTÓRIA: A 'historia_resumida' deve ser substancial (não apenas uma linha). Inclua detalhes sobre o local de nascimento, família ou mentor, e o evento que o levou a se aventurar.
    4. Distribua atributos, calcule CA, PV (vida_atual = vida_maxima), Iniciativa.
    5. Habilidades: Liste todas as características de raça e classe.
    6. Equipamentos: Adicione pacote inicial e considere um item de sabor pessoal.
    7. Armas: Liste as armas principais com bônus de ataque e dano calculados.
    8. Responda APENAS com o JSON solicitado em PORTUGUÊS (PT-BR).
  `;

  try {
    const response = await ai.models.generateContent({
      model: model,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: characterSchema,
        temperature: 0.75,
      }
    });

    const text = response.text;
    if (!text) throw new Error("Resposta vazia da IA.");
    
    return JSON.parse(text) as CharacterData;
  } catch (error) {
    console.error("Erro ao gerar personagem:", error);
    throw error;
  }
};

export const levelUpCharacter = async (currentCharacter: CharacterData): Promise<CharacterData> => {
  if (!process.env.API_KEY) {
    throw new Error("API Key não encontrada.");
  }

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const model = "gemini-3-flash-preview";

  const prompt = `
    Você é um Mestre de D&D 5ª Edição.
    O usuário quer SUBIR DE NÍVEL (Level Up) o seguinte personagem.
    
    CONTEXTO DE REGRAS:
    ${DND_CONTEXT}

    PERSONAGEM ATUAL (JSON):
    ${JSON.stringify(currentCharacter)}
    
    INSTRUÇÕES PARA O LEVEL UP:
    1. Aumente o nível do personagem em +1.
    2. Aumente a Vida Máxima e atualize vida_atual.
    3. Atualize Death Saves para 0/0.
    4. Atualize Bônus de Proficiência e Magias se necessário.
    5. Adicione Habilidades de Classe/Subclasse do novo nível.
    6. Se houver incremento de atributo, atualize atributos e modificadores.
    7. MANTENHA INALTERADOS: História, Talento, Maneirismo, Interação, Personalidade, Ideais, Vínculos, Defeitos.
    
    Responda APENAS com o JSON atualizado.
  `;

  try {
    const response = await ai.models.generateContent({
      model: model,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: characterSchema,
        temperature: 0.5,
      }
    });

    const text = response.text;
    if (!text) throw new Error("Resposta vazia da IA ao upar.");

    return JSON.parse(text) as CharacterData;
  } catch (error) {
    console.error("Erro ao evoluir personagem:", error);
    throw error;
  }
};

export const generateCharacterImage = async (character: CharacterData, settings: ImageGenerationSettings): Promise<string> => {
  if (!process.env.API_KEY) {
    throw new Error("API Key não encontrada.");
  }

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const model = 'gemini-2.5-flash-image';

  const stylePrompts: Record<string, string> = {
    'minimalista': 'style minimalist, clean lines, simple colors, white background, flat illustration',
    'realista': 'style high fantasy realism, cinematic lighting, 8k resolution, detailed textures, epic environment',
    'rascunho': 'style rough pencil sketch, hand drawn, charcoal strokes, artistic notebook look',
    'cartaz de procurado': 'style "wanted" poster, old parchment texture, monochromatic brown ink, rustic western/fantasy look',
    'noir': 'style film noir, high contrast black and white, dramatic shadows, moody atmosphere',
    'pincelado': 'style oil painting, thick brush strokes, rich colors, classical masterpiece feel',
    'aquarela': 'style soft watercolor painting, bleeding colors, artistic paper texture, delicate details',
    'anime': 'style high quality fantasy anime illustration, vibrant colors, clean cel shading, expressive character design, cinematic anime look',
    'pixel art': 'style high quality 16-bit pixel art, sprite work, retro video game aesthetic, vibrant colors, limited palette, clean pixels'
  };

  const chosenStyle = stylePrompts[settings.style] || stylePrompts['realista'];

  const actionContext = settings.action 
    ? `The character is performing an action related to their history: ${character.historia_resumida.substring(0, 200)}...`
    : 'The character is in a heroic stance.';

  const prompt = `A fantasy character portrait of a ${character.raca} ${character.classe} named ${character.nome}. 
    The character is a D&D hero.
    Pose: ${settings.pose}.
    Camera Angle: ${settings.angle}.
    Lighting: ${settings.lighting}.
    Context: ${actionContext}.
    Equipment: ${character.equipamentos.join(', ')}. 
    Art Style: ${chosenStyle}. 
    High quality, centered subject, fantasy setting.`;

  try {
    const response = await ai.models.generateContent({
      model: model,
      contents: [{ parts: [{ text: prompt }] }],
      config: {
        imageConfig: {
          aspectRatio: "1:1"
        }
      }
    });

    if (!response.candidates || response.candidates.length === 0) {
        throw new Error("Nenhum candidato retornado pela IA.");
    }

    let base64Image = '';
    for (const part of response.candidates[0].content.parts) {
      if (part.inlineData) {
        base64Image = `data:image/png;base64,${part.inlineData.data}`;
        break;
      }
    }

    if (!base64Image) throw new Error("Não foi possível gerar a imagem nos planos astrais.");
    return base64Image;
  } catch (error) {
    console.error("Erro ao gerar imagem:", error);
    throw error;
  }
};

// --- Fim de geminiService.ts ---
