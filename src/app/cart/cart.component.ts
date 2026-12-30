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
  readonly paymentUpiId = ORDER_CONFIG.merchantUpiId;
  readonly merchantDisplayName = ORDER_CONFIG.merchantDisplayName;
  readonly paymentInstructions = ORDER_CONFIG.paymentInstructions;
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
  isPaymentSubmitting = false;
  paymentSubmitted = false;
  utr = '';
  paymentError = '';
  paymentSuccess = '';
  paymentWhatsappUrl = '';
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
    this.utr = '';
    this.paymentError = '';
    this.paymentSuccess = '';
    this.paymentSubmitted = false;
    this.paymentWhatsappUrl = '';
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
    } catch (error) {
      this.formError = error instanceof Error ? error.message : 'Unable to place your order. Please try again.';
    } finally {
      this.isSubmitting = false;
    }
  }

  async submitPaymentDetails(): Promise<void> {
    if (!this.lastResult || this.isPaymentSubmitting || this.paymentSubmitted) {
      return;
    }

    const utr = this.utr.trim();
    if (!/^[A-Za-z0-9/-]{6,35}$/.test(utr)) {
      this.paymentError = 'Enter a valid UTR or transaction reference (6–35 letters or numbers).';
      return;
    }

    this.paymentError = '';
    this.isPaymentSubmitting = true;
    const whatsappWindow = window.open('about:blank', '_blank');
    try {
      const result = await this.orderService.submitPayment(
        this.lastResult.order.orderId,
        this.lastResult.paymentAccessToken,
        utr
      );
      this.paymentSubmitted = true;
      this.paymentSuccess = `Payment details submitted for manual verification. Amount: ${this.currencySymbol}${result.amount}.`;
      this.paymentWhatsappUrl = this.orderService.buildPaymentWhatsAppUrl(
        { ...this.lastResult.order, totalAmount: result.amount },
        utr
      );
      if (whatsappWindow) {
        whatsappWindow.location.href = this.paymentWhatsappUrl;
      }
    } catch (error) {
      whatsappWindow?.close();
      this.paymentError = error instanceof Error ? error.message : 'Unable to submit payment details. Please try again.';
    } finally {
      this.isPaymentSubmitting = false;
    }
  }

  async copyText(value: string, label: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(value);
      this.paymentSuccess = `${label} copied.`;
    } catch {
      this.paymentError = `Could not copy ${label.toLowerCase()}. Please copy it manually.`;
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
