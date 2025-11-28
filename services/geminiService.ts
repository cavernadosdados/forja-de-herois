import { GoogleGenAI, Type } from "@google/genai";
import { CharacterData } from "../types";

// Contexto expandido com base no Livro do Jogador, Guia de Volo e Guia de Xanathar
const DND_CONTEXT = `
REGRAS DO D&D 5ª EDIÇÃO (Baseado no Livro do Jogador, Guia de Volo e Guia de Xanathar):

1. RAÇAS DE PERSONAGEM:
   - Anão: Da Colina (+Sab, Tenacidade), Da Montanha (+For, Armaduras).
   - Elfo: Alto (+Int, Truque), Da Floresta (+Sab, Veloz), Drow (+Car, Magia Drow).
   - Halfling: Pés-Leves (+Car, Furtividade), Robusto (+Con, Resistência).
   - Humano: Padrão (+1 em tudo) ou Variante (Talento).
   - Draconato: Sopro e Resistência (Cromático ou Metálico).
   - Gnomo: Da Floresta (+Des, Ilusão), Das Rochas (+Con, Artífice).
   - Meio-Elfo: +2 Car, +1 em dois outros, Perícias, Ancestral Feérico.
   - Meio-Orc: Força e Const, Ameaçador, Resistência Implacável, Ataques Selvagens.
   - Tiefling: Inteligência e Carisma, Resistência Infernal, Legado Infernal.
   
   RAÇAS DO GUIA DE VOLO & OUTROS:
   - Aasimar: +2 Car. Subraças: Protetor (+1 Sab, Alma Radiante/Voo), Flagelador (+1 Con, Consumação Radiante), Caído (+1 For, Mortalha Necrótica).
   - Firbolg: +2 Sab, +1 For. Magia Firbolg, Passo Oculto, Fala com Bestas e Plantas.
   - Golias: +2 For, +1 Con. Resistência de Pedra, Construção Poderosa.
   - Kenku: +2 Des, +1 Sab. Mimetismo, Perito em Falsificação.
   - Povo-Lagarto: +2 Con, +1 Sab. Mordida, Armadura Natural (13+Des), Artesão.
   - Tabaxi: +2 Des, +1 Car. Agilidade Felina, Garras, Escalada.
   - Tritão: +1 For, +1 Con, +1 Car. Anfíbio, Controle do Ar e Água.
   - Raças Monstruosas: Bugbear (Alcance), Goblin (Escapada Ágil), Hobgoblin (Salvar a Cara), Kobold (Tática de Bando), Orc (Agressividade), Yuan-ti (Resistência à Magia).

2. CLASSES E SUBCLASSES (Incluindo XANATHAR):
   - Bárbaro: 
     * Caminho do Furioso (Berserker)
     * Caminho do Guerreiro Totêmico
     * Caminho do Guardião Ancestral (Xanathar): Protege aliados com espíritos.
     * Caminho do Arauto da Tempestade (Xanathar): Aura de fogo, gelo ou raio.
     * Caminho do Fanático (Xanathar - Zealot): Dano radiante/necrótico, difícil de matar.
   
   - Bardo: 
     * Colégio do Conhecimento (Lore)
     * Colégio da Bravura (Valor)
     * Colégio do Glamour (Xanathar): Aparência feérica, comando.
     * Colégio das Espadas (Xanathar): Floreios de combate, lâmina veloz.
     * Colégio dos Sussurros (Xanathar): Psíquico, medo, disfarce de sombras.

   - Bruxo: 
     * Patronos: Arquifada, Corruptor, Grande Antigo.
     * O Celestial (Xanathar): Cura, luz, fogo sagrado.
     * O Lâmina Maldita (Xanathar - Hexblade): Combate corpo a corpo, maldição, espectro.
     * Pactos: Corrente, Lâmina, Tomo.

   - Clérigo: 
     * Domínios: Conhecimento, Enganação, Guerra, Luz, Natureza, Tempestade, Vida.
     * Domínio da Forja (Xanathar): Criação de itens, armadura pesada, fogo.
     * Domínio da Sepultura (Xanathar): Evita morte, detecta mortos-vivos, anula críticos.

   - Druida: 
     * Círculo da Terra, Círculo da Lua.
     * Círculo dos Sonhos (Xanathar): Cura feérica, teleporte.
     * Círculo do Pastor (Xanathar): Totens espirituais, invocação poderosa.

   - Feiticeiro: 
     * Linhagem Dracônica, Magia Selvagem.
     * Alma Favorecida (Xanathar - Divine Soul): Acesso a magias de clérigo, cura.
     * Magia das Sombras (Xanathar): Cão de presságio, passo das sombras.
     * Feitiçaria da Tempestade (Xanathar): Voo breve, dano elétrico/trovejante.

   - Guerreiro: 
     * Campeão, Cavaleiro Arcano, Mestre de Batalha.
     * Arqueiro Arcano (Xanathar): Flechas mágicas com efeitos variados.
     * Cavaleiro (Xanathar): Proteção de aliados, montaria.
     * Samurai (Xanathar): Vantagem em ataques (Espírito Guerreiro), resolve.

   - Ladino: 
     * Assassino, Ladrão, Trapaceiro Arcano.
     * Inquiridor (Xanathar): Detectar mentiras, combate perspicaz.
     * Mentor (Xanathar - Mastermind): Ajuda à distância, disfarce, manipulação.
     * Batedor (Xanathar - Scout): Natureza, sobrevivência, mobilidade (escaramuça).
     * Espadachim (Xanathar - Swashbuckler): Iniciativa com Carisma, duelo, ataque e fuga.

   - Mago: 
     * Escolas: Abjuração, Conjuração, Adivinhação, Encantamento, Evocação, Ilusão, Necromancia, Transmutação.
     * Magia de Guerra (Xanathar): Iniciativa alta, Deflexão Arcana (+CA/+Resistência).

   - Monge: 
     * Caminho da Mão Aberta, Sombra, Quatro Elementos.
     * Caminho do Mestre Bêbado (Xanathar): Movimento imprevisível, sorte.
     * Caminho do Kensei (Xanathar): Mestre de armas específicas (corpo a corpo e distância).
     * Caminho da Alma Solar (Xanathar): Rajadas de energia radiante (hadouken).

   - Paladino: 
     * Juramentos: Devoção, Anciões, Vingança.
     * Juramento da Conquista (Xanathar): Medo, dominação, precisão.
     * Juramento da Redenção (Xanathar): Paz, proteção, absorver dano, não-letal.

   - Patrulheiro: 
     * Caçador, Mestre das Bestas.
     * Perseguidor Obscuro (Xanathar - Gloom Stalker): Invisível no escuro, emboscada, iniciativa.
     * Andarilho do Horizonte (Xanathar - Horizon Walker): Teleporte, dano de força, portais.
     * Exterminador de Monstros (Xanathar - Monster Slayer): Contra conjuradores e monstros específicos.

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

5. ITENS MÁGICOS COMUNS (XANATHAR):
   - Armadura da Libertação (solta com ação), Armadura de Fumaça, Varinha de Sorrisos, Capa de Muitas Modas (muda aparência), Rubi do Mago de Guerra (arma vira foco), Chapéu de Mago (truques), Pedra da Boa Sorte, Botas de Pegadas Falsas, Escudo da Expressão.

6. ANTECEDENTES:
   Use os antecedentes padrão do Livro do Jogador, mas enriqueça a história usando as tabelas de "Esta é Sua Vida" do Xanathar (Pais, Irmãos, Eventos de Vida, Rivais).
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
    classe_armadura: { type: Type.INTEGER },
    deslocamento: { type: Type.INTEGER, description: "Em metros (ex: 9, 7.5, 6)" },
    iniciativa: { type: Type.INTEGER },
    bonus_proficiencia: { type: Type.INTEGER },
    pericias: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Lista de perícias (ex: Furtividade, Arcanismo)" },
    equipamentos: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Lista de itens, armas e armaduras. Inclua Itens Mágicos Comuns do Xanathar se fizer sentido." },
    habilidades: { 
      type: Type.ARRAY, 
      items: { type: Type.STRING },
      description: "Lista COMPLETA de traços raciais (incluindo Talentos Raciais do Xanathar se aplicável), características de classe e subclasse (especialmente as do Xanathar). Inclua descrições curtas."
    },
    magias: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Lista de Truques e Magias conhecidas/preparadas baseadas na classe e nível. Use magias do Xanathar se adequado." },
    historia_resumida: { type: Type.STRING, description: "Um parágrafo criativo sobre a origem, usando tabelas de vida do Xanathar como inspiração." },
    tracos_personalidade: { type: Type.STRING },
    ideais: { type: Type.STRING },
    vinculos: { type: Type.STRING },
    defeitos: { type: Type.STRING },
  },
  required: ["nome", "raca", "classe", "atributos", "modificadores", "vida_maxima", "classe_armadura", "historia_resumida", "habilidades"]
};

export const generateCharacter = async (userDescription: string): Promise<CharacterData> => {
  if (!process.env.API_KEY) {
    throw new Error("API Key não encontrada. Configure process.env.API_KEY.");
  }

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const model = "gemini-2.5-flash"; 
  
  const prompt = `
    Você é um Mestre de D&D 5ª Edição especialista, com acesso completo ao Livro do Jogador, Guia de Volo e Guia de Xanathar.
    Crie uma ficha de personagem completa e jogável baseada na descrição do usuário.
    
    CONTEXTO DE REGRAS (Use isso para validar as escolhas de raça, classe, magias e talentos):
    ${DND_CONTEXT}
    
    DESCRIÇÃO DO USUÁRIO: "${userDescription}"
    
    Instruções:
    1. Analise a descrição. Se o usuário pedir algo específico do Xanathar (ex: "Guerreiro Samurai" ou "Bruxo Hexblade"), use as regras desse livro. Se for vago, sinta-se livre para sugerir subclasses do Xanathar se encaixarem no tema.
    2. Distribua os atributos de forma otimizada.
    3. Calcule Modificadores, CA, PV, Iniciativa e Proficiência.
    4. Equipamentos: Adicione itens básicos e considere dar um "Item Mágico Comum" do Xanathar se fizer sentido para o antecedente (ex: Capa de Muitas Modas para um Bardo).
    5. Habilidades: Liste tudo. Se o personagem for de uma raça que tem Talentos Raciais no Xanathar e o nível permitir (ex: Variante Humano ou nível 4+), considere incluí-los.
    6. Magias: Inclua magias do Xanathar (ex: Lâmina Sombria, Absorver Elementos) se apropriado para a classe.
    7. História: Use a inspiração das tabelas "Esta é Sua Vida" do Xanathar para criar vínculos e defeitos interessantes.
    8. Responda APENAS com o JSON solicitado.
    9. O idioma deve ser PORTUGUÊS (PT-BR).
  `;

  try {
    const response = await ai.models.generateContent({
      model: model,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: characterSchema,
        temperature: 0.7,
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
  const model = "gemini-2.5-flash";

  const prompt = `
    Você é um Mestre de D&D 5ª Edição.
    O usuário quer SUBIR DE NÍVEL (Level Up) o seguinte personagem.
    
    CONTEXTO DE REGRAS:
    ${DND_CONTEXT}

    PERSONAGEM ATUAL (JSON):
    ${JSON.stringify(currentCharacter)}
    
    INSTRUÇÕES PARA O LEVEL UP:
    1. Aumente o nível do personagem em +1.
    2. Aumente a Vida Máxima (vida_maxima) baseada no dado de vida da classe + modificador de constituição (use a média arredondada para cima).
    3. Atualize o Bônus de Proficiência se o novo nível exigir (níveis 5, 9, 13, 17).
    4. Se o personagem conjura magias, adicione novos slots e/ou magias conhecidas. Consulte as listas de magias do Xanathar para novas opções poderosas.
    5. Se o novo nível conferir incremento de atributo (Ability Score Improvement), aumente o atributo principal ou ADICIONE UM TALENTO (possivelmente um Talento Racial do Xanathar se os pré-requisitos forem atendidos). RECALCULE os modificadores.
    6. ADICIONE quaisquer novas 'habilidades' de classe ou arquétipo (verifique subclasses do Xanathar).
    7. Mantenha a história, nome, antecedentes e personalidade inalterados.
    
    Responda APENAS com o JSON atualizado seguindo o mesmo schema.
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
