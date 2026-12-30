import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import {
  CatalogItem,
  ProductImage,
  getAccordColor,
  getAccordTextColor,
  sortProductImages
} from '../../config/accord.utils';

@Component({
  selector: 'app-product-card',
  templateUrl: './product-card.component.html',
  styleUrls: ['./product-card.component.css']
})
export class ProductCardComponent implements OnChanges {
  @Input({ required: true }) item!: CatalogItem;
  @Input() currencySymbol = '₹';
  @Input() selectedSizeIndex = 0;
  @Input() quantity = 0;

  @Output() selectSizeChange = new EventEmitter<number>();
  @Output() addToCartClick = new EventEmitter<void>();
  @Output() incrementClick = new EventEmitter<void>();
  @Output() decrementClick = new EventEmitter<void>();
  @Output() viewCartClick = new EventEmitter<void>();
  @Output() openDetailsClick = new EventEmitter<void>();

  slideIndex = 0;
  justAdded = false;
  private addedTimer: ReturnType<typeof setTimeout> | null = null;

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['item'] && this.sortedImages.length && this.slideIndex >= this.sortedImages.length) {
      this.slideIndex = 0;
    }
  }

  get sortedImages(): ProductImage[] {
    return sortProductImages(this.item?.images);
  }

  get currentImageUrl(): string {
    return this.sortedImages[this.slideIndex]?.url ?? '';
  }

  get activeSize() {
    return this.item.sizes[this.selectedSizeIndex] || this.item.sizes[0];
  }

  get visibleAccords(): string[] {
    return (this.item.accords || []).slice(0, 3);
  }

  get extraAccordCount(): number {
    return Math.max(0, (this.item.accords || []).length - 3);
  }

  getGenderTooltip(gender: NonNullable<CatalogItem['gender']>): string {
    switch (gender) {
      case 'Male': return 'Crafted for Male fragrance profile';
      case 'Female': return 'Crafted for Female fragrance profile';
      case 'Unisex': return 'Balanced Unisex fragrance profile';
    }
  }

  accordColor(accord: string): string {
    return getAccordColor(accord);
  }

  accordTextColor(accord: string): string {
    return getAccordTextColor(accord);
  }

  prevImage(event: Event): void {
    event.stopPropagation();
    const total = this.sortedImages.length;
    if (total > 1) {
      this.slideIndex = (this.slideIndex - 1 + total) % total;
    }
  }

  nextImage(event: Event): void {
    event.stopPropagation();
    const total = this.sortedImages.length;
    if (total > 1) {
      this.slideIndex = (this.slideIndex + 1) % total;
    }
  }

  setImage(index: number, event: Event): void {
    event.stopPropagation();
    this.slideIndex = index;
  }

  openDetails(event: Event): void {
    event.stopPropagation();
    this.openDetailsClick.emit();
  }

  onSelectSize(index: number, event: Event): void {
    event.stopPropagation();
    this.selectSizeChange.emit(index);
  }

  onAddToCart(event: Event): void {
    event.stopPropagation();
    if (this.justAdded) {
      return;
    }
    this.justAdded = true;
    this.addToCartClick.emit();
    if (this.addedTimer) {
      clearTimeout(this.addedTimer);
    }
    this.addedTimer = setTimeout(() => {
      this.justAdded = false;
    }, 400);
  }

  onIncrement(event: Event): void {
    event.stopPropagation();
    this.incrementClick.emit();
  }

  onDecrement(event: Event): void {
    event.stopPropagation();
    this.decrementClick.emit();
  }

  onViewCart(event: Event): void {
    event.stopPropagation();
    this.viewCartClick.emit();
  }
}
