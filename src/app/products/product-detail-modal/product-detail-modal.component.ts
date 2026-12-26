import { Component, ElementRef, EventEmitter, HostListener, Input, OnChanges, Output, SimpleChanges, ViewChild } from '@angular/core';
import { CatalogItem, getAccordColor, getAccordTextColor } from '../../config/accord.utils';

@Component({
  selector: 'app-product-detail-modal',
  templateUrl: './product-detail-modal.component.html',
  styleUrls: ['./product-detail-modal.component.css']
})
export class ProductDetailModalComponent implements OnChanges {
  @Input() item: CatalogItem | null = null;
  @Input() relatedItems: CatalogItem[] = [];
  @Input() currencySymbol = '₹';
  @Input() selectedSizeIndex = 0;
  @Input() cartQuantity = 0;

  @Output() closeModal = new EventEmitter<void>();
  @Output() selectSizeChange = new EventEmitter<number>();
  @Output() addToCartWithQty = new EventEmitter<number>();
  @Output() viewCartClick = new EventEmitter<void>();
  @Output() selectRelatedItem = new EventEmitter<CatalogItem>();

  @ViewChild('detailsPane') detailsPane?: ElementRef<HTMLElement>;

  slideIndex = 0;
  pendingQty = 1;
  justAdded = false;
  private addedTimer: ReturnType<typeof setTimeout> | null = null;

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['item']) {
      this.slideIndex = 0;
      this.pendingQty = 1;
      this.justAdded = false;
      this.detailsPane?.nativeElement.scrollTo({ top: 0 });
    }
  }

  @HostListener('document:keydown', ['$event'])
  onKeyDown(event: KeyboardEvent): void {
    if (!this.item) {
      return;
    }
    if (event.key === 'Escape') {
      this.closeModal.emit();
    } else if (event.key === 'ArrowLeft') {
      this.prevSlide();
    } else if (event.key === 'ArrowRight') {
      this.nextSlide();
    }
  }

  get activeSize() {
    if (!this.item) {
      return { label: '', price: 0 };
    }
    return this.item.sizes[this.selectedSizeIndex] || this.item.sizes[0];
  }

  accordColor(accord: string): string {
    return getAccordColor(accord);
  }

  accordTextColor(accord: string): string {
    return getAccordTextColor(accord);
  }

  prevSlide(): void {
    if (!this.item || this.item.images.length <= 1) {
      return;
    }
    this.slideIndex = (this.slideIndex - 1 + this.item.images.length) % this.item.images.length;
  }

  nextSlide(): void {
    if (!this.item || this.item.images.length <= 1) {
      return;
    }
    this.slideIndex = (this.slideIndex + 1) % this.item.images.length;
  }

  decreasePendingQty(): void {
    if (this.pendingQty > 1) {
      this.pendingQty -= 1;
    }
  }

  increasePendingQty(): void {
    if (this.pendingQty < 20) {
      this.pendingQty += 1;
    }
  }

  onAddToCart(): void {
    if (this.justAdded) {
      return;
    }
    this.justAdded = true;
    this.addToCartWithQty.emit(this.pendingQty);
    this.pendingQty = 1;
    if (this.addedTimer) {
      clearTimeout(this.addedTimer);
    }
    this.addedTimer = setTimeout(() => {
      this.justAdded = false;
    }, 500);
  }

  onPickRelated(related: CatalogItem): void {
    this.selectRelatedItem.emit(related);
  }
}
