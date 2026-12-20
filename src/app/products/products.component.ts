import { Component, HostListener, OnInit } from '@angular/core';
import { ORDER_CONFIG } from '../config/order.config';
import { Product } from '../models/cart.model';
import { CartService } from '../services/cart.service';
import { FirebaseService } from '../services/firebase.service';

export interface SizeOption {
  label: string;
  price: number;
}

export interface CatalogItem {
  idBase: string;
  orderSeq?: number;
  title: string;
  subtitle: string;
  description: string;
  dataName: 'Fresh' | 'Floral' | 'Woody' | 'Combo';
  gender?: 'Male' | 'Female' | 'Unisex';
  images: string[];
  accords: string[];
  notes: {
    top: string;
    middle: string;
    base: string;
  };
  sizes: SizeOption[];
}

const ACCORD_PROFILES: Record<string, string[]> = {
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

const ACCORD_COLORS: Record<string, string> = {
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

const ACCORD_ORDER = Object.keys(ACCORD_COLORS);

@Component({
  selector: 'app-products',
  templateUrl: './products.component.html',
  styleUrls: ['./products.component.css']
})
export class ProductsComponent implements OnInit {
[x: string]: any;
  readonly currencySymbol = ORDER_CONFIG.currencySymbol;
  readonly totalCount$ = this.cartService.totalCount$;
  readonly totalAmount$ = this.cartService.totalAmount$;

  activeFilter = 'all';
  selectedAccords: string[] = [];
  selectedGenders: Array<'Male' | 'Female' | 'Unisex'> = [];
  priceFilter = 0;
  mobileFiltersOpen = false;
  accordSectionOpen = true;
  genderSectionOpen = true;
  priceSectionOpen = true;
  selectedSizeIndex: Record<string, number> = {};
  cardSlideIndex: Record<string, number> = {};

  modalItem: CatalogItem | null = null;
  modalSlideIndex = 0;

  cards: CatalogItem[] = [];

  constructor(
    private readonly cartService: CartService,
    private readonly firebaseService: FirebaseService
  ) { }

  ngOnInit(): void {
    this.ScrollToTop();
    const filter: string | null = sessionStorage.getItem('filter');
    this.activeFilter = filter ? filter : 'all';
    this.loadFirebaseCatalog();
  }

  private async loadFirebaseCatalog(): Promise<void> {
    try {
      const remoteCards = await this.firebaseService.getCollection<CatalogItem>('products');
      if (remoteCards.length) {
        this.cards = remoteCards
          .map((card, sourceIndex) => ({
            ...card,
            accords: ACCORD_PROFILES[card.idBase] ?? card.accords ?? [],
            sourceIndex
          }))
          .sort((a, b) => {
            const aOrder = a.orderSeq ?? Number.POSITIVE_INFINITY;
            const bOrder = b.orderSeq ?? Number.POSITIVE_INFINITY;
            return aOrder - bOrder || a.sourceIndex - b.sourceIndex;
          })
          .map(({ sourceIndex: _sourceIndex, ...card }) => card);
        for (const card of this.cards) {
          this.selectedSizeIndex[card.idBase] = card.sizes.length > 1 ? 1 : 0;
          this.cardSlideIndex[card.idBase] = 0;
        }
        this.priceFilter = this.maxAvailablePrice;
      }
    } catch (error) {
      // Keep the bundled catalog available if Firebase is not configured or offline.
      console.warn('Firebase catalog unavailable; using local catalog.', error);
    }
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    this.closeModal();
  }

  ScrollToTop(): void {
    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });
  }

  setFilter(filter: string): void {
    this.activeFilter = filter;
    this.selectedAccords = [];
    this.mobileFiltersOpen = false;
  }

  resetFilters(): void {
    this.activeFilter = 'all';
    this.selectedAccords = [];
    this.selectedGenders = [];
    this.priceFilter = this.maxAvailablePrice;
    sessionStorage.removeItem('filter');
  }

  setAccordFilter(accord: string): void {
    this.selectedAccords = this.selectedAccords.includes(accord)
      ? this.selectedAccords.filter(selected => selected !== accord)
      : [...this.selectedAccords, accord];
  }

  isAccordSelected(accord: string): boolean {
    return this.selectedAccords.includes(accord);
  }

  setGenderFilter(filter: 'Male' | 'Female' | 'Unisex'): void {
    this.selectedGenders = this.selectedGenders.includes(filter)
      ? this.selectedGenders.filter(selected => selected !== filter)
      : [...this.selectedGenders, filter];
  }

  setPriceFilter(event: Event): void {
    this.priceFilter = Number((event.target as HTMLInputElement).value);
    for (const card of this.cards) {
      const affordableSizes = card.sizes
        .map((size, index) => ({ size, index }))
        .filter(option => option.size.price <= this.priceFilter)
        .sort((a, b) => b.size.price - a.size.price);

      if (affordableSizes.length) {
        this.selectedSizeIndex[card.idBase] = affordableSizes[0].index;
      }
    }
  }

  get maxAvailablePrice(): number {
    return this.cards.reduce(
      (max, card) => Math.max(max, ...card.sizes.map(size => size.price)),
      0
    );
  }

  get priceProgress(): number {
    return this.maxAvailablePrice
      ? (this.priceFilter / this.maxAvailablePrice) * 100
      : 0;
  }

  get accordOptions(): string[] {
    const available = new Set(this.cards.flatMap(card => card.accords || []));
    const ordered = ACCORD_ORDER.filter(accord => available.has(accord));
    const additional = [...available].filter(accord => !ACCORD_ORDER.includes(accord)).sort();
    return [...ordered, ...additional];
  }

  getAccordColor(accord: string): string {
    return ACCORD_COLORS[accord] ?? '#E6E6E6';
  }

  getAccordTextColor(accord: string): string {
    const hex = this.getAccordColor(accord).replace('#', '');
    const red = parseInt(hex.slice(0, 2), 16);
    const green = parseInt(hex.slice(2, 4), 16);
    const blue = parseInt(hex.slice(4, 6), 16);
    return (red * 299 + green * 587 + blue * 114) / 1000 >= 150 ? '#111111' : '#FFFFFF';
  }

  getGenderSymbol(gender: NonNullable<CatalogItem['gender']>): string {
    switch (gender) {
      case 'Male': return '\u2642';
      case 'Female': return '\u2640';
      case 'Unisex': return '\u26A5';
    }
  }

  get filteredCards(): CatalogItem[] {
    const maxPrice = this.priceFilter;
    return this.cards.filter(card =>
      (this.activeFilter === 'all' || card.dataName === this.activeFilter) &&
      (!this.selectedAccords.length || this.selectedAccords.some(accord => card.accords.includes(accord))) &&
      (!this.selectedGenders.length || (!!card.gender && this.selectedGenders.includes(card.gender))) &&
      card.sizes.some(size => size.price <= maxPrice)
    );
  }

  getActiveSize(item: CatalogItem): SizeOption {
    const idx = this.selectedSizeIndex[item.idBase] ?? 0;
    return item.sizes[idx] || item.sizes[0];
  }

  selectSize(item: CatalogItem, index: number, event?: Event): void {
    event?.stopPropagation();
    this.selectedSizeIndex[item.idBase] = index;
  }

  getProductId(item: CatalogItem): string {
    const size = this.getActiveSize(item);
    return `${item.idBase}-${size.label.replace(/\s+/g, '').toLowerCase()}`;
  }

  private toCartProduct(item: CatalogItem): Product {
    const size = this.getActiveSize(item);
    return {
      id: this.getProductId(item),
      imgSrc: item.images[0],
      title: `${item.title} (${size.label})`,
      description: item.description,
      dataName: item.dataName,
      price: size.price
    };
  }

  getCardSlide(item: CatalogItem): number {
    return this.cardSlideIndex[item.idBase] ?? 0;
  }

  prevCardImage(item: CatalogItem, event: Event): void {
    event.stopPropagation();
    const current = this.getCardSlide(item);
    this.cardSlideIndex[item.idBase] = (current - 1 + item.images.length) % item.images.length;
  }

  nextCardImage(item: CatalogItem, event: Event): void {
    event.stopPropagation();
    const current = this.getCardSlide(item);
    this.cardSlideIndex[item.idBase] = (current + 1) % item.images.length;
  }

  setCardImage(item: CatalogItem, index: number, event: Event): void {
    event.stopPropagation();
    this.cardSlideIndex[item.idBase] = index;
  }

  openModal(item: CatalogItem): void {
    this.modalItem = item;
    this.modalSlideIndex = this.getCardSlide(item);
  }

  closeModal(): void {
    this.modalItem = null;
  }

  prevModalSlide(): void {
    if (!this.modalItem) return;
    this.modalSlideIndex = (this.modalSlideIndex - 1 + this.modalItem.images.length) % this.modalItem.images.length;
  }

  nextModalSlide(): void {
    if (!this.modalItem) return;
    this.modalSlideIndex = (this.modalSlideIndex + 1) % this.modalItem.images.length;
  }

  addToCart(item: CatalogItem, event?: Event): void {
    event?.stopPropagation();
    this.cartService.addItem(this.toCartProduct(item), 1);
  }

  increment(item: CatalogItem, event?: Event): void {
    event?.stopPropagation();
    this.cartService.increment(this.getProductId(item));
  }

  decrement(item: CatalogItem, event?: Event): void {
    event?.stopPropagation();
    this.cartService.decrement(this.getProductId(item));
  }

  getQuantity(item: CatalogItem): number {
    return this.cartService.getQuantity(this.getProductId(item));
  }

  openCart(event?: Event): void {
    event?.stopPropagation();
    this.cartService.openCart();
  }
}
