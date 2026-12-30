import { Component, HostListener, OnInit } from '@angular/core';
import {
  ACCORD_ORDER,
  ACCORD_PROFILES,
  CatalogItem,
  EXCLUDED_FILTER_ACCORDS,
  ProductImage,
  SizeOption,
  getAccordColor,
  getPrimaryProductImageUrl,
  normalizeProductImages,
  sortProductImages
} from '../config/accord.utils';
import { ORDER_CONFIG } from '../config/order.config';
import { Product } from '../models/cart.model';
import { CartService } from '../services/cart.service';
import { FirebaseService } from '../services/firebase.service';
import { SeoService } from '../services/seo.service';

export type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'newest' | 'popularity';

export interface ActiveFilterChip {
  key: string;
  label: string;
  remove: () => void;
}

@Component({
  selector: 'app-products',
  templateUrl: './products.component.html',
  styleUrls: ['./products.component.css']
})
export class ProductsComponent implements OnInit {
  readonly currencySymbol = ORDER_CONFIG.currencySymbol;
  readonly totalCount$ = this.cartService.totalCount$;
  readonly totalAmount$ = this.cartService.totalAmount$;
  readonly genderOptions: Array<'Male' | 'Female' | 'Unisex'> = ['Male', 'Female', 'Unisex'];
  readonly skeletonPlaceholders = Array.from({ length: 6 }, (_, i) => i);

  activeFilter = 'all';
  selectedFamilies: Array<'Fresh' | 'Floral' | 'Woody'> = [];
  selectedCategories: string[] = [];
  selectedAccords: string[] = [];
  selectedGenders: Array<'Male' | 'Female' | 'Unisex'> = [];
  priceFilter = 0;
  searchQuery = '';
  sortBy: SortOption = 'featured';

  mobileFiltersOpen = false;
  accordSectionOpen = false;
  familySectionOpen = false;
  genderSectionOpen = false;
  priceSectionOpen = false;
  categorySectionOpen = false;

  isLoading = true;
  loadError = '';
  selectedSizeIndex: Record<string, number> = {};
  modalItem: CatalogItem | null = null;
  cards: CatalogItem[] = [];
  private sourceIndexById = new Map<string, number>();

  constructor(
    private readonly cartService: CartService,
    private readonly firebaseService: FirebaseService,
    private readonly seo: SeoService
  ) { }

  ngOnInit(): void {
    this.seo.updatePage({
      title: 'Shop Eau De Parfum Fragrances | THE EVARAA',
      description: 'Shop THE EVARAA Eau De Parfum fragrances in fresh, floral and woody families. Explore signature scents, fragrance notes, multiple bottle sizes and curated gift sets.',
      url: 'https://theevaraalifestyle.com/products',
      structuredData: {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: 'THE EVARAA Eau De Parfum Collection',
        url: 'https://theevaraalifestyle.com/products',
        description: 'Fresh, floral and woody Eau De Parfum fragrances and curated gift sets.'
      }
    });
    this.scrollToTop();
    const filter: string | null = sessionStorage.getItem('filter');
    if (filter === 'Fresh' || filter === 'Floral' || filter === 'Woody') {
      this.selectedFamilies = [filter];
    } else {
      this.activeFilter = filter || 'all';
    }
    this.loadFirebaseCatalog();
  }

  async loadFirebaseCatalog(): Promise<void> {
    this.isLoading = true;
    this.loadError = '';

    try {
      const remoteCards = await this.firebaseService.getCollection<CatalogItem>('products');
      this.sourceIndexById.clear();

      const catalogCards = remoteCards
        .map((card, sourceIndex) => {
          const normalizedImages = normalizeProductImages(card.images);
          const comboPrimaryUrl = this.comboImageFor(card);
          const images: ProductImage[] = comboPrimaryUrl
            ? sortProductImages([
                { url: comboPrimaryUrl, orderseq: normalizedImages[0]?.orderseq ?? 1 },
                ...normalizedImages.slice(1)
              ])
            : normalizedImages;

          return {
            ...card,
            images,
            accords: ACCORD_PROFILES[card.idBase] ?? card.accords ?? [],
            sourceIndex
          };
        })
        .sort((a, b) => {
          const aOrder = a.orderSeq ?? Number.POSITIVE_INFINITY;
          const bOrder = b.orderSeq ?? Number.POSITIVE_INFINITY;
          return aOrder - bOrder || a.sourceIndex - b.sourceIndex;
        })
        .map(({ sourceIndex, ...card }, sortedIndex) => {
          this.sourceIndexById.set(card.idBase, sortedIndex);
          return card;
        });

      const comboContents: Record<string, string[]> = {
        'evaraa-combo-01': ['evaraa-wanted', 'evaraa-nomad', 'evaraa-allure'],
        'evaraa-combo-02': ['evaraa-noir', 'evaraa-breeze', 'evaraa-aura'],
        'evaraa-combo-03': ['evaraa-icon', 'evaraa-sense', 'evaraa-belle'],
        'evaraa-combo-04': ['evaraa-aventus', 'evaraa-blush', 'evaraa-eclipse']
      };
      const cardsById = new Map(catalogCards.map(card => [card.idBase, card]));
      this.cards = catalogCards.map(card => {
        const includedIds = comboContents[card.idBase];
        if (!includedIds) {
          return card;
        }
        return {
          ...card,
          includedFragrances: includedIds
            .map(id => cardsById.get(id))
            .filter((fragrance): fragrance is CatalogItem => Boolean(fragrance))
            .map(fragrance => ({ title: fragrance.title, notes: fragrance.notes }))
        };
      });

      for (const card of this.cards) {
        this.selectedSizeIndex[card.idBase] = card.sizes.length > 1 ? 1 : 0;
      }
      this.priceFilter = this.maxAvailablePrice;
      this.seo.setStructuredData({
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: 'THE EVARAA Eau De Parfum Collection',
        url: 'https://theevaraalifestyle.com/products',
        mainEntity: {
          '@type': 'ItemList',
          itemListElement: this.cards.map((card, index) => ({
            '@type': 'ListItem',
            position: index + 1,
            url: 'https://theevaraalifestyle.com/products/' + encodeURIComponent(card.idBase),
            name: card.title + ' ' + card.subtitle
          }))
        }
      });
    } catch (error) {
      this.loadError = 'Unable to load the fragrance catalog right now. Please try again.';
      console.warn('Firebase catalog unavailable:', error);
    } finally {
      this.isLoading = false;
    }
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (this.mobileFiltersOpen) {
      this.mobileFiltersOpen = false;
    }
  }

  scrollToTop(): void {
    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });
  }

  setFilter(filter: string): void {
    if (filter === 'Fresh' || filter === 'Floral' || filter === 'Woody') {
      this.activeFilter = 'all';
      this.selectedFamilies = [filter];
    } else {
      this.activeFilter = filter;
      this.selectedFamilies = [];
    }
    this.selectedAccords = [];
    this.selectedCategories = [];
    sessionStorage.setItem('filter', filter);
  }

  resetFilters(): void {
    this.activeFilter = 'all';
    this.selectedAccords = [];
    this.selectedGenders = [];
    this.selectedFamilies = [];
    this.selectedCategories = [];
    this.searchQuery = '';
    this.sortBy = 'featured';
    this.priceFilter = this.maxAvailablePrice;
    sessionStorage.removeItem('filter');
  }

  clearSearch(): void {
    this.searchQuery = '';
  }

  setAccordFilter(accord: string): void {
    this.selectedAccords = this.selectedAccords.includes(accord)
      ? this.selectedAccords.filter(selected => selected !== accord)
      : [...this.selectedAccords, accord];
  }

  isAccordSelected(accord: string): boolean {
    return this.selectedAccords.includes(accord);
  }

  clearAccords(): void {
    this.selectedAccords = [];
  }

  setGenderFilter(filter: 'Male' | 'Female' | 'Unisex'): void {
    this.selectedGenders = this.selectedGenders.includes(filter)
      ? this.selectedGenders.filter(selected => selected !== filter)
      : [...this.selectedGenders, filter];
  }

  clearGenders(): void {
    this.selectedGenders = [];
  }

  setFamilyFilter(family: 'Fresh' | 'Floral' | 'Woody'): void {
    this.selectedFamilies = this.selectedFamilies.includes(family)
      ? this.selectedFamilies.filter(selected => selected !== family)
      : [...this.selectedFamilies, family];
  }

  clearFamilies(): void {
    this.selectedFamilies = [];
  }

  setCategoryFilter(category: string): void {
    this.selectedCategories = this.selectedCategories.includes(category)
      ? this.selectedCategories.filter(selected => selected !== category)
      : [...this.selectedCategories, category];
  }

  clearCategories(): void {
    this.selectedCategories = [];
  }

  resetPriceFilter(): void {
    this.priceFilter = this.maxAvailablePrice;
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

  get isPriceFiltered(): boolean {
    return this.maxAvailablePrice > 0 && this.priceFilter < this.maxAvailablePrice;
  }

  get hasPopularityData(): boolean {
    return this.cards.some(card => typeof card.popularity === 'number' && Number.isFinite(card.popularity));
  }

  get activeFilterCount(): number {
    return (
      (this.activeFilter !== 'all' ? 1 : 0) +
      this.selectedFamilies.length +
      this.selectedCategories.length +
      this.selectedAccords.length +
      this.selectedGenders.length +
      (this.isPriceFiltered ? 1 : 0) +
      (this.searchQuery.trim() ? 1 : 0)
    );
  }

  get activeFilterChips(): ActiveFilterChip[] {
    const chips: ActiveFilterChip[] = [];

    if (this.activeFilter !== 'all') {
      chips.push({
        key: `category:${this.activeFilter}`,
        label: this.activeFilter === 'Combo' ? 'Combo sets' : `Family: ${this.activeFilter}`,
        remove: () => {
          this.activeFilter = 'all';
          sessionStorage.removeItem('filter');
        }
      });
    }

    for (const family of this.selectedFamilies) {
      chips.push({
        key: `family:${family}`,
        label: `Family: ${family}`,
        remove: () => this.setFamilyFilter(family)
      });
    }

    for (const category of this.selectedCategories) {
      chips.push({
        key: `category:${category}`,
        label: `Category: ${category}`,
        remove: () => this.setCategoryFilter(category)
      });
    }

    if (this.searchQuery.trim()) {
      const q = this.searchQuery.trim();
      chips.push({
        key: `search:${q}`,
        label: `Search: "${q}"`,
        remove: () => {
          this.searchQuery = '';
        }
      });
    }

    for (const accord of this.selectedAccords) {
      chips.push({
        key: `accord:${accord}`,
        label: accord,
        remove: () => this.setAccordFilter(accord)
      });
    }

    for (const gender of this.selectedGenders) {
      chips.push({
        key: `gender:${gender}`,
        label: gender,
        remove: () => this.setGenderFilter(gender)
      });
    }

    if (this.isPriceFiltered) {
      chips.push({
        key: 'price',
        label: `Up to ${this.currencySymbol}${this.priceFilter}`,
        remove: () => this.resetPriceFilter()
      });
    }

    return chips;
  }

  get accordOptions(): string[] {
    const available = new Set(
      this.cards
        .flatMap(card => card.accords || [])
        .filter(accord => !EXCLUDED_FILTER_ACCORDS.has(accord.trim().toLowerCase()))
    );
    const ordered = ACCORD_ORDER.filter(accord => available.has(accord));
    const additional = [...available].filter(accord => !ACCORD_ORDER.includes(accord)).sort();
    return [...ordered, ...additional];
  }

  getAccordCount(accord: string): number {
    return this.cards.filter(card => (card.accords || []).includes(accord)).length;
  }

  getGenderCount(gender: 'Male' | 'Female' | 'Unisex'): number {
    return this.cards.filter(card => card.gender === gender).length;
  }

  get familyOptions(): Array<'Fresh' | 'Floral' | 'Woody'> {
    return (['Fresh', 'Floral', 'Woody'] as const).filter(family =>
      this.cards.some(card => card.dataName === family)
    );
  }

  getFamilyCount(family: 'Fresh' | 'Floral' | 'Woody'): number {
    return this.cards.filter(card => card.dataName === family).length;
  }

  get categoryOptions(): string[] {
    return [...new Set(this.cards
      .map(card => card.category?.trim())
      .filter((category): category is string => !!category))]
      .sort((a, b) => a.localeCompare(b));
  }

  getCategoryCount(category: string): number {
    return this.cards.filter(card => card.category?.trim() === category).length;
  }

  private comboImageFor(card: CatalogItem): string | null {
    const comboImages: Record<string, string> = {
      'evaraa-combo-01': 'assets/images/evaraa/combo-box-01.png',
      'evaraa-combo-02': 'assets/images/evaraa/combo-box-02.png',
      'evaraa-combo-03': 'assets/images/evaraa/combo-box-03.png',
      'evaraa-combo-04': 'assets/images/evaraa/combo-box-04.png'
    };
    return comboImages[card.idBase] ?? null;
  }

  getAccordColor(accord: string): string {
    return getAccordColor(accord);
  }

  get filteredCards(): CatalogItem[] {
    const maxPrice = this.priceFilter;
    const query = this.searchQuery.trim().toLowerCase();

    const filtered = this.cards.filter(card => {
      if (this.activeFilter !== 'all' && card.dataName !== this.activeFilter) {
        return false;
      }
      if (this.selectedFamilies.length && !this.selectedFamilies.includes(card.dataName as 'Fresh' | 'Floral' | 'Woody')) {
        return false;
      }
      if (this.selectedCategories.length && (!card.category || !this.selectedCategories.includes(card.category.trim()))) {
        return false;
      }
      if (this.selectedAccords.length && !this.selectedAccords.some(accord => card.accords.includes(accord))) {
        return false;
      }
      if (this.selectedGenders.length && (!card.gender || !this.selectedGenders.includes(card.gender))) {
        return false;
      }
      if (this.maxAvailablePrice > 0 && !card.sizes.some(size => size.price <= maxPrice)) {
        return false;
      }
      if (query) {
        const haystack = [
          card.title,
          card.subtitle,
          card.description,
          card.dataName,
          card.gender || '',
          ...(card.accords || []),
          card.notes?.top || '',
          card.notes?.middle || '',
          card.notes?.base || ''
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(query)) {
          return false;
        }
      }
      return true;
    });

    return this.sortCards(filtered);
  }

  private sortCards(items: CatalogItem[]): CatalogItem[] {
    if (this.sortBy === 'featured') {
      return items;
    }

    const copy = [...items];
    switch (this.sortBy) {
      case 'price-asc':
        return copy.sort((a, b) => this.getActiveSize(a).price - this.getActiveSize(b).price);
      case 'price-desc':
        return copy.sort((a, b) => this.getActiveSize(b).price - this.getActiveSize(a).price);
      case 'newest':
        return copy.sort((a, b) => {
          const aTime = this.parseCreatedAt(a.createdAt);
          const bTime = this.parseCreatedAt(b.createdAt);
          if (aTime !== bTime) {
            return bTime - aTime;
          }
          return (this.sourceIndexById.get(b.idBase) ?? 0) - (this.sourceIndexById.get(a.idBase) ?? 0);
        });
      case 'popularity':
        return copy.sort((a, b) => (b.popularity ?? 0) - (a.popularity ?? 0));
      default:
        return copy;
    }
  }

  private parseCreatedAt(value: string | number | undefined): number {
    if (typeof value === 'number' && Number.isFinite(value)) {
      return value;
    }
    if (typeof value === 'string') {
      const parsed = Date.parse(value);
      return Number.isFinite(parsed) ? parsed : 0;
    }
    return 0;
  }

  getSelectedSizeIndex(item: CatalogItem): number {
    return this.selectedSizeIndex[item.idBase] ?? 0;
  }

  getActiveSize(item: CatalogItem): SizeOption {
    const idx = this.getSelectedSizeIndex(item);
    return item.sizes[idx] || item.sizes[0];
  }

  selectSize(item: CatalogItem, index: number): void {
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
      imgSrc: getPrimaryProductImageUrl(item.images),
      title: `${item.title} (${size.label})`,
      description: item.description,
      dataName: item.dataName,
      price: size.price
    };
  }

  openModal(item: CatalogItem): void {
    this.modalItem = item;
  }

  closeModal(): void {
    this.modalItem = null;
  }

  getRelatedProducts(item: CatalogItem | null): CatalogItem[] {
    if (!item) {
      return [];
    }
    const itemAccords = new Set(item.accords || []);
    return this.cards
      .filter(candidate => candidate.idBase !== item.idBase)
      .map(candidate => {
        const sharedAccords = (candidate.accords || []).filter(a => itemAccords.has(a)).length;
        const sameFamily = candidate.dataName === item.dataName ? 3 : 0;
        return { candidate, score: sameFamily + sharedAccords };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 3)
      .map(entry => entry.candidate);
  }

  addToCart(item: CatalogItem, quantity: number = 1): void {
    this.cartService.addItem(this.toCartProduct(item), quantity);
  }

  increment(item: CatalogItem): void {
    this.cartService.increment(this.getProductId(item));
  }

  decrement(item: CatalogItem): void {
    this.cartService.decrement(this.getProductId(item));
  }

  getQuantity(item: CatalogItem): number {
    return this.cartService.getQuantity(this.getProductId(item));
  }

  openCart(): void {
    this.cartService.openCart();
  }

  trackByIdBase(_index: number, item: CatalogItem): string {
    return item.idBase;
  }
}
