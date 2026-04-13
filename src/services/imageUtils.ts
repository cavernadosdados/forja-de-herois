// Autor: Assistente
// Suporte do SO: Multi-plataforma
// Descrição: Utilitários para manipulação de imagens, incluindo compressão de base64.

/**
 * Comprime uma imagem em formato base64.
 * @param base64Str A string base64 da imagem original.
 * @param maxWidth Largura máxima da imagem comprimida.
 * @param maxHeight Altura máxima da imagem comprimida.
 * @param quality Qualidade da compressão (0 a 1).
 * @returns Uma Promise que resolve para a string base64 da imagem comprimida.
 */
export const compressBase64Image = (
  base64Str: string,
  maxWidth: number = 800,
  maxHeight: number = 800,
  quality: number = 0.7
): Promise<string> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.src = base64Str;
    img.onload = () => {
      const canvas = document.createElement('canvas');
      let width = img.width;
      let height = img.height;

      if (width > height) {
        if (width > maxWidth) {
          height *= maxWidth / width;
          width = maxWidth;
        }
      } else {
        if (height > maxHeight) {
          width *= maxHeight / height;
          height = maxHeight;
        }
      }

      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Não foi possível obter o contexto do canvas.'));
        return;
      }

      ctx.drawImage(img, 0, 0, width, height);
      const compressedBase64 = canvas.toDataURL('image/jpeg', quality);
      resolve(compressedBase64);
    };
    img.onerror = (error) => {
      reject(error);
    };
  });
};

// --- Fim de imageUtils.ts ---
