import { Injectable } from '@angular/core';
import { ORDER_CONFIG } from '../config/order.config';
import {
  CartItem,
  CustomerDetails,
  OrderItemPayload,
  OrderPayload,
  PaymentSubmissionResult,
  OrderSubmissionResult
} from '../models/cart.model';

@Injectable({
  providedIn: 'root'
})
export class OrderService {
  buildOrderPayload(items: CartItem[], customer: CustomerDetails): OrderPayload {
    const now = new Date();
    const orderItems: OrderItemPayload[] = items.map(item => ({
      id: item.product.id,
      title: item.product.title,
      category: item.product.dataName,
      unitPrice: item.product.price,
      quantity: item.quantity,
      lineTotal: item.product.price * item.quantity
    }));

    const totalItems = orderItems.reduce((sum, item) => sum + item.quantity, 0);
    const totalAmount = orderItems.reduce((sum, item) => sum + item.lineTotal, 0);
    const itemsSummary = orderItems
      .map(item => `${item.title} x${item.quantity} (${ORDER_CONFIG.currencySymbol}${item.lineTotal})`)
      .join(' | ');

    return {
      orderId: this.generateOrderId(now),
      timestamp: now.toISOString(),
      customerName: customer.name.trim(),
      customerPhone: customer.phone.trim(),
      deliveryAddress: customer.address.trim(),
      notes: (customer.notes || '').trim(),
      items: orderItems,
      itemsSummary,
      totalItems,
      totalAmount,
      currency: ORDER_CONFIG.currencyCode
    };
  }

  buildWhatsAppUrl(order: OrderPayload): string {
    const lines: string[] = [
      'Hello THE EVARAA! I would like to place an order:',
      '',
      `*Order ID:* ${order.orderId}`,
      `*Customer:* ${order.customerName}`,
      `*Phone:* ${order.customerPhone}`,
      `*Delivery Address:* ${order.deliveryAddress}`
    ];

    if (order.notes) {
      lines.push(`*Notes:* ${order.notes}`);
    }

    lines.push('', '*Order Items:*');
    order.items.forEach((item, index) => {
      lines.push(
        `${index + 1}. ${item.title} x ${item.quantity} = ${ORDER_CONFIG.currencySymbol}${item.lineTotal} (${ORDER_CONFIG.currencySymbol}${item.unitPrice} each)`
      );
    });

    lines.push(
      '',
      `*Total Items:* ${order.totalItems}`,
      `*Total Amount:* ${ORDER_CONFIG.currencySymbol}${order.totalAmount}`
    );

    return `https://wa.me/${ORDER_CONFIG.whatsappNumber}?text=${encodeURIComponent(lines.join('\n'))}`;
  }

  buildPaymentWhatsAppUrl(order: OrderPayload, utr: string): string {
    const lines = [
      'Payment Submitted - COIO',
      '',
      `Order ID: ${order.orderId}`,
      `Customer Name: ${order.customerName}`,
      `Customer Phone: ${order.customerPhone}`,
      `Amount: ${ORDER_CONFIG.currencySymbol}${order.totalAmount}`,
      'Payment Method: UPI',
      `UTR Number: ${utr}`,
      'Payment Status: SUBMITTED',
      '',
      'Please verify this payment manually.'
    ];
    return `https://wa.me/${ORDER_CONFIG.whatsappNumber}?text=${encodeURIComponent(lines.join('\n'))}`;
  }

  async submitOrder(items: CartItem[], customer: CustomerDetails): Promise<OrderSubmissionResult> {
    const order = this.buildOrderPayload(items, customer);
    if (!ORDER_CONFIG.googleSheetsWebhookUrl) {
      throw new Error('Online order saving is not configured yet. Please contact COIO to place your order.');
    }
    if (!ORDER_CONFIG.merchantUpiId) {
      throw new Error('UPI payment details are not configured yet. Please contact COIO to place your order.');
      const whatsappUrl = this.buildWhatsAppUrl(order);

      const sheetConfigured = true;
      let sheetLogged = false;
      let sheetError: string | undefined;
      let firebaseLogged = false;
      let firebaseError: string | undefined;

      try {
        const response = await fetch('/.netlify/functions/order-sheet', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(order)
        });
        const payload = await response.json().catch(() => null) as { ok?: boolean; error?: string } | null;
        if (!response.ok) {
          throw new Error(payload?.error || `Google Sheets function returned HTTP ${response.status}.`);
        }
        if (!payload?.ok) {
          throw new Error(payload?.error || 'Google Sheets function returned an unexpected response.');
        }
        sheetLogged = true;
        console.info('[Google Sheets order logged]', { orderId: order.orderId, payload });
      } catch (error) {
        sheetError = error instanceof Error ? error.message : 'Unable to submit order to Google Sheets.';
        console.error('[Google Sheets order request failed]', { orderId: order.orderId, error });
      }

      try {
        const response = await fetch('/.netlify/functions/save-order', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(order)
        });
        const payload = await response.json().catch(() => null) as { ok?: boolean; error?: string } | null;
        if (!response.ok) {
          throw new Error(payload?.error || `Firebase function returned HTTP ${response.status}.`);
        }
        if (!payload?.ok) {
          throw new Error(payload?.error || 'Firebase function returned an unexpected response.');
        }
        firebaseLogged = true;
        console.info('[Firestore order write completed]', { orderId: order.orderId });
      } catch (error) {
        firebaseError = error instanceof Error ? error.message : 'Unable to save order to Firebase.';
        console.error('[Firestore order write failed]', { orderId: order.orderId, error: firebaseError });
      }

      const paymentAccessToken = this.createPaymentAccessToken();
      const response = await this.postToSheet({
        action: 'createOrder',
        order,
        paymentAccessToken
      });
      if (!response.ok) {
        throw new Error(response.error || 'Unable to save your order. Please try again.');
      }

      return {
        order,
        whatsappUrl: '',
        upiUri: this.buildUpiUri(order),
        paymentAccessToken,
        sheetConfigured: true,
        sheetLogged: true
      };

      // whatsappUrl,
      // sheetConfigured,
      // sheetLogged,
      // sheetError,
      // firebaseLogged,
      // firebaseError
    }

  async submitPayment(orderId: string, paymentAccessToken: string, utr: string): Promise < PaymentSubmissionResult > {
      const response = await this.postToSheet({
        action: 'submitPayment',
        orderId,
        paymentAccessToken,
        utr: utr.trim()
      });
      if(!response.ok || typeof response.amount !== 'number' || typeof response.submittedAt !== 'string') {
      throw new Error(response.error || 'Unable to submit payment details. Please try again.');
    }
    return { amount: response.amount, submittedAt: response.submittedAt };
  }

  private buildUpiUri(order: OrderPayload): string {
    const params = new URLSearchParams({
      pa: ORDER_CONFIG.merchantUpiId,
      pn: ORDER_CONFIG.merchantDisplayName,
      am: order.totalAmount.toFixed(2),
      cu: ORDER_CONFIG.currencyCode,
      tn: order.orderId
    });
    return `upi://pay?${params.toString()}`;
  }

  private createPaymentAccessToken(): string {
    const bytes = new Uint8Array(32);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
  }

  private async postToSheet(payload: Record<string, unknown>): Promise<{
    ok: boolean;
    error?: string;
    amount?: number;
    submittedAt?: string;
  }> {
    const response = await fetch(ORDER_CONFIG.googleSheetsWebhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload)
    });
    if (!response.ok) {
      throw new Error('Unable to reach the order sheet. Please try again.');
    }
    return response.json();
  }

  downloadOrderCsv(order: OrderPayload): void {
    const headers = [
      'Order ID',
      'Timestamp',
      'Customer Name',
      'Phone',
      'Delivery Address',
      'Notes',
      'Items',
      'Total Qty',
      `Total Amount (${order.currency})`
    ];

    const row = [
      order.orderId,
      order.timestamp,
      order.customerName,
      order.customerPhone,
      order.deliveryAddress,
      order.notes,
      order.itemsSummary,
      String(order.totalItems),
      String(order.totalAmount)
    ];

    const escapeCsv = (value: string) => `"${value.replace(/"/g, '""')}"`;
    const csvContent = '\uFEFF' + [headers.map(escapeCsv).join(','), row.map(escapeCsv).join(',')].join('\r\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `${order.orderId}.csv`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
  }

  private openWhatsApp(url: string): void {
    const opened = window.open(url, '_blank', 'noopener');
    if (!opened) {
      window.location.href = url;
    }
  }

  private generateOrderId(date: Date): string {
    const yyyy = date.getFullYear();
    const mm = String(date.getMonth() + 1).padStart(2, '0');
    const dd = String(date.getDate()).padStart(2, '0');
    const random = new Uint32Array(1);
    crypto.getRandomValues(random);
    const rand = String(10000000 + (random[0] % 90000000));
    return `EVARAA-${yyyy}${mm}${dd}-${rand}`;
  }
}
