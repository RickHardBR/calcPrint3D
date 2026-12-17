export const SELLER_PROFILE_STORAGE_KEY = 'fenix-calc-seller-profile';

export const EMPTY_SELLER_PROFILE = {
  businessName: '',
  phone: '',
  contact: '',
  document: '',
  notes: '',
  logoDataUrl: '',
  logoWidth: 0,
  logoHeight: 0,
};

/**
 * Carrega os dados personalizados do vendedor/empresa salvos no navegador.
 */
export const loadSellerProfile = () => {
  try {
    const raw = localStorage.getItem(SELLER_PROFILE_STORAGE_KEY);
    if (!raw) return { ...EMPTY_SELLER_PROFILE };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return { ...EMPTY_SELLER_PROFILE };
    return { ...EMPTY_SELLER_PROFILE, ...parsed };
  } catch {
    return { ...EMPTY_SELLER_PROFILE };
  }
};

/**
 * Salva os dados personalizados do vendedor/empresa no navegador local.
 */
export const saveSellerProfile = (profile) => {
  try {
    localStorage.setItem(SELLER_PROFILE_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Ignora falha de armazenamento em ambientes restritos ou cota excedida
  }
};

/**
 * Verifica se há qualquer dado personalizado preenchido pelo usuário.
 */
export const hasCustomSellerData = (profile) => {
  if (!profile) return false;
  return Boolean(
    (profile.businessName || '').trim() ||
      (profile.phone || '').trim() ||
      (profile.contact || '').trim() ||
      (profile.document || '').trim() ||
      (profile.notes || '').trim() ||
      profile.logoDataUrl
  );
};

/**
 * Indica se o usuário definiu nome próprio ou logo para substituir a marca padrão.
 */
export const hasCustomBranding = (profile) =>
  Boolean((profile?.businessName || '').trim() || profile?.logoDataUrl);

/**
 * Retorna o nome da marca exibida nos relatórios (personalizado ou padrão Fênix Calc - 3D).
 */
export const getReportBrandName = (profile) =>
  (profile?.businessName || '').trim() || 'Fênix Calc - 3D';

const toSlug = (text, maxLen = 40) =>
  String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, maxLen);

/**
 * Gera o nome do arquivo PDF de orçamento conforme a marca ativa e o cliente.
 */
export const getPdfFileName = (profile, clientName = '') => {
  const customName = (profile?.businessName || '').trim();
  const brandSlug = customName ? toSlug(customName) || 'personalizado' : 'fenix-calc-3d';
  const clientSlug = toSlug(clientName, 30);

  return clientSlug
    ? `orcamento-${brandSlug}-${clientSlug}.pdf`
    : `orcamento-${brandSlug}.pdf`;
};

/**
 * Valida se uma Data URL é uma imagem segura (PNG, JPEG ou WebP em base64).
 */
export const isSafeImageDataUrl = (url) =>
  typeof url === 'string' &&
  /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(url);

/**
 * Redimensiona a imagem enviada em canvas com fundo branco e exporta em JPEG para uso em HTML e PDF.
 */
export const processLogoFile = (file) =>
  new Promise((resolve, reject) => {
    if (!file || !file.type?.startsWith('image/')) {
      reject(new Error('Selecione um arquivo de imagem válido (PNG, JPG ou WebP).'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Não foi possível ler a imagem selecionada.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Arquivo de imagem inválido ou corrompido.'));
      img.onload = () => {
        const MAX_SIDE = 220;
        const origW = img.naturalWidth || img.width || MAX_SIDE;
        const origH = img.naturalHeight || img.height || MAX_SIDE;
        const scale = Math.min(1, MAX_SIDE / Math.max(origW, origH));
        const targetW = Math.max(1, Math.round(origW * scale));
        const targetH = Math.max(1, Math.round(origH * scale));

        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');

        if (!ctx) {
          reject(new Error('Navegador sem suporte para processar a imagem.'));
          return;
        }

        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, targetW, targetH);
        ctx.drawImage(img, 0, 0, targetW, targetH);

        const logoDataUrl = canvas.toDataURL('image/jpeg', 0.88);
        resolve({
          logoDataUrl,
          logoWidth: targetW,
          logoHeight: targetH,
        });
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
