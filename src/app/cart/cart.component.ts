import { Component, HostListener } from '@angular/core';
import { Router } from '@angular/router';
import { ORDER_CONFIG } from '../config/order.config';
import { CartItem, CustomerDetails, OrderSubmissionResult } from '../models/cart.model';
import { CartService } from '../services/cart.service';
import { OrderService } from '../services/order.service';

@Component({
  selector: 'app-cart',
  templateUrl: './cart.component.html',
  styleUrls: ['./cart.component.css']
})
export class CartComponent {
  readonly currencySymbol = ORDER_CONFIG.currencySymbol;
  readonly items$ = this.cartService.items$;
  readonly isCartOpen$ = this.cartService.isCartOpen$;
  readonly totalCount$ = this.cartService.totalCount$;
  readonly totalAmount$ = this.cartService.totalAmount$;

  customer: CustomerDetails = {
    name: '',
    phone: '',
    address: '',
    notes: ''
  };

  isSubmitting = false;
  formError = '';
  lastResult: OrderSubmissionResult | null = null;

  constructor(
    private readonly cartService: CartService,
    private readonly orderService: OrderService,
    private readonly router: Router
  ) {}

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    this.close();
  }

  close(): void {
    this.cartService.closeCart();
  }

  browseProducts(): void {
    this.close();
    this.router.navigate(['/Products']);
  }

  increment(productId: string): void {
    this.cartService.increment(productId);
  }

  decrement(productId: string): void {
    this.cartService.decrement(productId);
  }

  remove(productId: string): void {
    this.cartService.removeItem(productId);
  }

  clearCart(): void {
    this.cartService.clearCart();
    this.formError = '';
  }

  startNewOrder(): void {
    this.lastResult = null;
    this.formError = '';
  }

  downloadCsv(): void {
    if (this.lastResult) {
      this.orderService.downloadOrderCsv(this.lastResult.order);
    }
  }

  async placeOrder(items: CartItem[]): Promise<void> {
    if (!items.length || this.isSubmitting) {
      return;
    }

    const name = this.customer.name.trim();
    const phone = this.customer.phone.trim();
    const address = this.customer.address.trim();

    if (!name || !phone || !address) {
      this.formError = 'Please enter your name, phone number, and delivery address.';
      return;
    }

    const digitsOnly = phone.replace(/\D/g, '');
    if (digitsOnly.length < 10) {
      this.formError = 'Please enter a valid 10-digit phone or WhatsApp number.';
      return;
    }

    this.formError = '';
    this.isSubmitting = true;

    try {
      const result = await this.orderService.submitOrder(items, this.customer);
      this.lastResult = result;
      this.cartService.clearCart();
    } finally {
      this.isSubmitting = false;
    }
  }

  trackByProductId(_index: number, item: CartItem): string {
    return item.product.id;
  }

  getItemName(title: string): string {
    return title.replace(/\s*\([^)]+\)\s*$/, '').trim() || title;
  }

  getItemSize(title: string): string {
    const match = title.match(/\(([^)]+)\)\s*$/);
    return match ? match[1] : '';
  }
}
