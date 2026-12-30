export interface SizeOption {
  label: string;
  price: number;
}

export interface ProductImage {
  url: string;
  orderseq: number;
}

export interface CatalogItem {
  idBase: string;
  orderSeq?: number;
  createdAt?: string | number;
  popularity?: number;
  title: string;
  subtitle: string;
  description: string;
  dataName: 'Fresh' | 'Floral' | 'Woody' | 'Combo';
  category?: string;
  gender?: 'Male' | 'Female' | 'Unisex';
  images: ProductImage[];
  accords: string[];
  notes: {
    top: string;
    middle: string;
    base: string;
  };
  includedFragrances?: Array<{
    title: string;
    notes: CatalogItem['notes'];
  }>;
  sizes: SizeOption[];
}

export const ACCORD_PROFILES: Record<string, string[]> = {
  'evaraa-icon': ['Powdery', 'Woody', 'Warm Spicy', 'Aromatic', 'Lavender', 'Vanilla', 'Fresh Spicy', 'Musky', 'Tobacco', 'Herbal'],
  'evaraa-noir': ['Leather', 'Fruity', 'Animalic', 'Sweet', 'Amber', 'Smoky', 'Warm Spicy', 'Woody'],
  'evaraa-nomad': ['Fresh', 'Amber', 'Citrus', 'Aromatic', 'Musky', 'Woody', 'Lavender', 'Herbal', 'Warm Spicy'],
  'evaraa-belle': ['White Floral', 'Floral', 'Tuberose', 'Animalic', 'Green'],
  'evaraa-allure': ['White Floral', 'Citrus', 'Sweet', 'Amber', 'Vanilla', 'Fruity', 'Powdery', 'Musky', 'Fresh'],
  'evaraa-aura': ['White Floral', 'Tuberose', 'Citrus', 'Animalic', 'Vanilla'],
  'evaraa-wanted': ['Vanilla', 'Woody', 'Fresh Spicy', 'Powdery', 'Fresh', 'Sweet'],
  'evaraa-breeze': ['Aromatic', 'Green', 'Marine', 'Fresh Spicy', 'Lavender', 'Woody', 'Salty'],
  'evaraa-sense': ['Fruity', 'Citrus', 'Aquatic', 'Fresh', 'Warm Spicy', 'Amber', 'Sweet', 'Animalic', 'Musky', 'Aromatic']
};

export const ACCORD_COLORS: Record<string, string> = {
  Sweet: '#FF4D8D', Powdery: '#B58BFF', Woody: '#A65E2E', Floral: '#FF5FA2',
  Aromatic: '#00BFA6', Animalic: '#B56B3A', Citrus: '#DFFF00', 'Fresh Spicy': '#8BC34A',
  Balsamic: '#C58A45', 'Warm Spicy': '#FF5722', Green: '#00C853', Fresh: '#40D9F2',
  Musky: '#D6A6E8', 'Soft Spicy': '#FF8A65', Amber: '#FF9800', Fruity: '#FF3D2E',
  Earthy: '#8D8060', 'White Floral': '#F5F5F5', Vanilla: '#FFF176', Rose: '#FF1493',
  Herbal: '#66BB6A', Patchouli: '#827717', Lactonic: '#F8D7E8', Aldehydic: '#B3E5FC',
  Aquatic: '#00BCD4', Smoky: '#8D8795', Leather: '#795548', Soapy: '#B2EBF2',
  Violet: '#9C27B0', Ozonic: '#80DEEA', Lavender: '#967BB6', Tobacco: '#704214',
  Marine: '#006994', Salty: '#A9C9D8', Tuberose: '#FFF0F5', 'Gift Set': '#D4AF37',
  Spicy: '#C62828'
};

export const ACCORD_ORDER = Object.keys(ACCORD_COLORS);
export const EXCLUDED_FILTER_ACCORDS = new Set(['gift set']);

export function getAccordColor(accord: string): string {
  return ACCORD_COLORS[accord] ?? '#E6E6E6';
}

export function getAccordTextColor(accord: string): string {
  const hex = getAccordColor(accord).replace('#', '');
  const red = parseInt(hex.slice(0, 2), 16);
  const green = parseInt(hex.slice(2, 4), 16);
  const blue = parseInt(hex.slice(4, 6), 16);
  return (red * 299 + green * 587 + blue * 114) / 1000 >= 150 ? '#111111' : '#FFFFFF';
}

/** Normalize string[] or { url, orderseq }[] into an array sorted by ascending orderseq. */
export function normalizeProductImages(images: unknown): ProductImage[] {
  if (!Array.isArray(images)) {
    return [];
  }
  const normalized: ProductImage[] = [];
  images.forEach((entry, index) => {
    if (typeof entry === 'string' && entry.trim()) {
      normalized.push({ url: entry.trim(), orderseq: index + 1 });
      return;
    }
    if (entry && typeof entry === 'object') {
      const candidate = entry as { url?: unknown; orderseq?: unknown };
      if (typeof candidate.url === 'string' && candidate.url.trim()) {
        const seq = typeof candidate.orderseq === 'number' && Number.isFinite(candidate.orderseq)
          ? candidate.orderseq
          : index + 1;
        normalized.push({ url: candidate.url.trim(), orderseq: seq });
      }
    }
  });
  return sortProductImages(normalized);
}

/** Return a copy of product images sorted by ascending orderseq. */
export function sortProductImages(images: readonly ProductImage[] | undefined | null): ProductImage[] {
  if (!Array.isArray(images) || !images.length) {
    return [];
  }
  return [...images].sort((a, b) => a.orderseq - b.orderseq);
}

/** Return the primary (lowest orderseq) image URL for a product. */
export function getPrimaryProductImageUrl(images: unknown): string {
  const sorted = normalizeProductImages(images);
  return sorted[0]?.url ?? '';
}
