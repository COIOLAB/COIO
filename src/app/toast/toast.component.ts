import { Component } from '@angular/core';
import { CartService } from '../services/cart.service';

@Component({
  selector: 'app-toast',
  template: `
    <div class="evaraa-toast-region" aria-live="polite" aria-atomic="true">
      <div class="evaraa-toast" *ngIf="toast$ | async as toast" role="status">
        <span class="evaraa-toast-check" aria-hidden="true">&#10003;</span>
        <span class="evaraa-toast-msg">{{ toast.message }}</span>
        <button
          *ngIf="toast.actionLabel"
          type="button"
          class="evaraa-toast-action"
          (click)="openCart()">
          {{ toast.actionLabel }}
        </button>
        <button
          type="button"
          class="evaraa-toast-close"
          aria-label="Dismiss notification"
          (click)="dismiss()">
          &times;
        </button>
      </div>
    </div>
  `,
  styles: [`
    .evaraa-toast-region {
      position: fixed;
      top: 76px;
      right: 16px;
      z-index: 1055;
      pointer-events: none;
      max-width: calc(100vw - 32px);
    }

    .evaraa-toast {
      pointer-events: auto;
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 10px 14px;
      border-radius: 10px;
      border: 1px solid #2b2b2b;
      background: #0a0a0a !important;
      color: #ffffff !important;
      box-shadow: 0 10px 28px rgba(0, 0, 0, 0.22);
      font-size: 13px;
      animation: toastSlideIn 0.22s ease;
    }

    .evaraa-toast-check {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 22px;
      height: 22px;
      border-radius: 50%;
      background: #FFD814 !important;
      color: #111111 !important;
      font-weight: 700;
      font-size: 12px;
      flex-shrink: 0;
    }

    .evaraa-toast-msg {
      color: #ffffff !important;
      font-weight: 500;
      line-height: 1.35;
    }

    .evaraa-toast-action {
      border: 0 !important;
      border-radius: 999px;
      padding: 4px 10px;
      background: #FFD814 !important;
      color: #111111 !important;
      font-size: 12px;
      font-weight: 700;
      white-space: nowrap;
      cursor: pointer;
    }

    .evaraa-toast-action:hover {
      background: #F7CA00 !important;
    }

    .evaraa-toast-close {
      border: 0 !important;
      background: transparent !important;
      color: #cccccc !important;
      font-size: 18px;
      line-height: 1;
      padding: 0 2px;
      cursor: pointer;
    }

    .evaraa-toast-close:hover {
      color: #ffffff !important;
    }

    @keyframes toastSlideIn {
      from {
        opacity: 0;
        transform: translateY(-8px);
      }
      to {
        opacity: 1;
        transform: translateY(0);
      }
    }

    @media (max-width: 575.98px) {
      .evaraa-toast-region {
        left: 16px;
        right: 16px;
        top: 72px;
      }

      .evaraa-toast {
        width: 100%;
      }
    }
  `]
})
export class ToastComponent {
  readonly toast$ = this.cartService.toast$;

  constructor(private readonly cartService: CartService) {}

  openCart(): void {
    this.cartService.dismissToast();
    this.cartService.openCart();
  }

  dismiss(): void {
    this.cartService.dismissToast();
  }
}
