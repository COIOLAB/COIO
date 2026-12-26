import { Injectable } from '@angular/core';
import { BehaviorSubject, map, Observable } from 'rxjs';
import { CartItem, Product } from '../models/cart.model';

const CART_STORAGE_KEY = 'evaraa_cart_v1';

export interface CartToast {
  id: number;
  message: string;
  actionLabel?: string;
}

@Injectable({
  providedIn: 'root'
})
export class CartService {
  private readonly itemsSubject = new BehaviorSubject<CartItem[]>(this.loadInitialCart());
  private readonly isCartOpenSubject = new BehaviorSubject<boolean>(false);
  private readonly toastSubject = new BehaviorSubject<CartToast | null>(null);
  private toastTimer: ReturnType<typeof setTimeout> | null = null;
  private toastSeq = 0;

  readonly items$: Observable<CartItem[]> = this.itemsSubject.asObservable();
  readonly isCartOpen$: Observable<boolean> = this.isCartOpenSubject.asObservable();
  readonly toast$: Observable<CartToast | null> = this.toastSubject.asObservable();

  readonly totalCount$: Observable<number> = this.items$.pipe(
    map(items => items.reduce((sum, item) => sum + item.quantity, 0))
  );

  readonly totalAmount$: Observable<number> = this.items$.pipe(
    map(items => items.reduce((sum, item) => sum + item.product.price * item.quantity, 0))
  );

  get currentItems(): CartItem[] {
    return this.itemsSubject.getValue();
  }

  addItem(product: Product, quantity: number = 1): void {
    if (quantity <= 0) {
      return;
    }

    const items = [...this.currentItems];
    const existingIndex = items.findIndex(item => item.product.id === product.id);

    if (existingIndex >= 0) {
      items[existingIndex] = {
        ...items[existingIndex],
        product,
        quantity: items[existingIndex].quantity + quantity
      };
    } else {
      items.push({ product, quantity });
    }

    this.updateCart(items);
    this.showToast(
      quantity > 1
        ? `Added ${quantity} × ${product.title} to your cart`
        : `Added ${product.title} to your cart`,
      'View Cart'
    );
  }

  increment(productId: string): void {
    const items = this.currentItems.map(item =>
      item.product.id === productId
        ? { ...item, quantity: item.quantity + 1 }
        : item
    );
    this.updateCart(items);
  }

  decrement(productId: string): void {
    const items = this.currentItems
      .map(item =>
        item.product.id === productId
          ? { ...item, quantity: item.quantity - 1 }
          : item
      )
      .filter(item => item.quantity > 0);
    this.updateCart(items);
  }

  setQuantity(productId: string, quantity: number): void {
    if (quantity <= 0) {
      this.removeItem(productId);
      return;
    }

    const items = this.currentItems.map(item =>
      item.product.id === productId ? { ...item, quantity } : item
    );
    this.updateCart(items);
  }

  removeItem(productId: string): void {
    const removed = this.currentItems.find(item => item.product.id === productId);
    const items = this.currentItems.filter(item => item.product.id !== productId);
    this.updateCart(items);
    if (removed) {
      this.showToast(`Removed ${removed.product.title} from cart`);
    }
  }

  clearCart(): void {
    this.updateCart([]);
  }

  dismissToast(): void {
    if (this.toastTimer) {
      clearTimeout(this.toastTimer);
      this.toastTimer = null;
    }
    this.toastSubject.next(null);
  }

  private showToast(message: string, actionLabel?: string): void {
    if (this.toastTimer) {
      clearTimeout(this.toastTimer);
    }
    this.toastSeq += 1;
    this.toastSubject.next({ id: this.toastSeq, message, actionLabel });
    this.toastTimer = setTimeout(() => {
      this.toastSubject.next(null);
      this.toastTimer = null;
    }, 3200);
  }

  getQuantity(productId: string): number {
    const found = this.currentItems.find(item => item.product.id === productId);
    return found ? found.quantity : 0;
  }

  openCart(): void {
    this.isCartOpenSubject.next(true);
  }

  closeCart(): void {
    this.isCartOpenSubject.next(false);
  }

  toggleCart(): void {
    this.isCartOpenSubject.next(!this.isCartOpenSubject.getValue());
  }

  private updateCart(items: CartItem[]): void {
    this.itemsSubject.next(items);
    this.saveCart(items);
  }

  private loadInitialCart(): CartItem[] {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      if (!raw) {
        return [];
      }
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) {
        return [];
      }
      return parsed.filter(
        entry =>
          entry &&
          entry.product &&
          typeof entry.product.id === 'string' &&
          typeof entry.product.title === 'string' &&
          typeof entry.product.price === 'number' &&
          typeof entry.quantity === 'number' &&
          entry.quantity > 0
      );
    } catch {
      return [];
    }
  }

  private saveCart(items: CartItem[]): void {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota or private browsing errors.
    }
  }
}
