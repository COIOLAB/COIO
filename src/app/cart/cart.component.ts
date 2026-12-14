import { Component, HostListener } from '@angular/core';
import { Router } from '@angular/router';
import { ORDER_CONFIG } from '../config/order.config';
import { CartItem, CustomerDetails, OrderSubmissionResult } from '../models/cart.model';
import { CartService } from '../services/cart.service';
import { OrderService } from '../services/order.service';
import { PhoneOtpService } from '../services/phone-otp.service';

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
  otpSent = false;
  phoneVerified = false;
  otpCode = '';
  isSendingOtp = false;
  isVerifyingOtp = false;
  formError = '';
  lastResult: OrderSubmissionResult | null = null;

  constructor(
    private readonly cartService: CartService,
    private readonly orderService: OrderService,
    private readonly phoneOtpService: PhoneOtpService,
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
    this.resetPhoneVerification();
  }

  onPhoneChanged(): void {
    this.resetPhoneVerification();
  }

  private resetPhoneVerification(): void {
    this.otpSent = false;
    this.phoneVerified = false;
    this.otpCode = '';
    this.phoneOtpService.clearRecaptcha();
  }

  async sendPhoneOtp(): Promise<void> {
    if (this.isSendingOtp || this.phoneVerified) return;
    this.formError = '';
    this.isSendingOtp = true;
    try {
      await this.phoneOtpService.sendOtp(this.customer.phone);
      this.otpSent = true;
    } catch (error) {
      this.formError = error instanceof Error ? error.message : 'Could not send OTP. Check the phone number and try again.';
    } finally {
      this.isSendingOtp = false;
    }
  }

  async verifyPhoneOtp(): Promise<void> {
    if (this.isVerifyingOtp || !this.otpSent) return;
    this.formError = '';
    this.isVerifyingOtp = true;
    try {
      await this.phoneOtpService.verifyOtp(this.otpCode);
      this.phoneVerified = true;
      this.formError = '';
    } catch (error) {
      this.formError = error instanceof Error ? error.message : 'OTP verification failed. Please check the code.';
    } finally {
      this.isVerifyingOtp = false;
    }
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

    if (!this.phoneVerified) {
      this.formError = 'Please verify your mobile number with OTP before placing the order.';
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
}
