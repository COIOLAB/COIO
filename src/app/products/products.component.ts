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
  title: string;
  subtitle: string;
  description: string;
  dataName: 'Fresh' | 'Floral' | 'Woody' | 'Combo';
  images: string[];
  accords: string[];
  notes: {
    top: string;
    middle: string;
    base: string;
  };
  sizes: SizeOption[];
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

  activeFilter = 'all';
  mobileFiltersOpen = false;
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
        this.cards = remoteCards;
        for (const card of this.cards) {
          this.selectedSizeIndex[card.idBase] = card.sizes.length > 1 ? 1 : 0;
          this.cardSlideIndex[card.idBase] = 0;
        }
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
    this.mobileFiltersOpen = false;
  }

  get filteredCards(): CatalogItem[] {
    return this.activeFilter !== 'all'
      ? this.cards.filter(e => e.dataName === this.activeFilter)
      : this.cards;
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
