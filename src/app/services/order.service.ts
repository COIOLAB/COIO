import { Injectable } from '@angular/core';
import { ORDER_CONFIG } from '../config/order.config';
import {
  CartItem,
  CustomerDetails,
  OrderItemPayload,
  OrderPayload,
  OrderSubmissionResult
} from '../models/cart.model';
import { FirebaseService } from './firebase.service';

@Injectable({
  providedIn: 'root'
})
export class OrderService {
  constructor(private readonly firebaseService: FirebaseService) {}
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

  async submitOrder(items: CartItem[], customer: CustomerDetails): Promise<OrderSubmissionResult> {
    const order = this.buildOrderPayload(items, customer);
    const whatsappUrl = this.buildWhatsAppUrl(order);

    const sheetConfigured = Boolean(ORDER_CONFIG.googleSheetsWebhookUrl);
    let sheetLogged = false;
    let sheetError: string | undefined;
    let firebaseLogged = false;
    let firebaseError: string | undefined;

    if (sheetConfigured) {
      try {
        // Apps Script handles text/plain without a CORS preflight and returns
        // Access-Control-Allow-Origin: * when deployed with "Who has access: Anyone".
        const response = await fetch(ORDER_CONFIG.googleSheetsWebhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify(order)
        });
        if (!response.ok) {
          throw new Error(`Google Sheets webhook returned HTTP ${response.status}.`);
        }
        const payload = await response.json().catch(() => null) as { ok?: boolean; error?: string } | null;
        if (!payload?.ok) {
          throw new Error(payload?.error || 'Google Sheets webhook returned an unexpected response.');
        }
        sheetLogged = true;
        console.info('[Google Sheets order logged]', { orderId: order.orderId, payload });
      } catch (error) {
        sheetError = error instanceof Error ? error.message : 'Unable to submit order to Google Sheets.';
        console.error('[Google Sheets order request failed]', { orderId: order.orderId, error });
      }
    }

    const customerUid = this.firebaseService.currentUserUid;
    if (!customerUid) {
      firebaseError = 'Sign in with a verified customer account before saving an order to Firestore. WhatsApp ordering is still available.';
    } else {
      try {
        await this.firebaseService.setDocument('orders', order.orderId, {
          ...order,
          customerUid,
          status: 'pending'
        });
        firebaseLogged = true;
        console.info('[Firestore order write completed]', { orderId: order.orderId });
      } catch (error) {
      firebaseError = error instanceof Error ? error.message : 'Unable to save order to Firebase.';
        console.error('[Firestore order write failed]', { orderId: order.orderId, error });
      }
    }

    this.openWhatsApp(whatsappUrl);

    return {
      order,
      whatsappUrl,
      sheetConfigured,
      sheetLogged,
      sheetError,
      firebaseLogged,
      firebaseError
    };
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
    const rand = Math.floor(1000 + Math.random() * 9000);
    return `EVARAA-${yyyy}${mm}${dd}-${rand}`;
  }
}
