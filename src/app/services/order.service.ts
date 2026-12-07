import { Injectable } from '@angular/core';
import { ORDER_CONFIG } from '../config/order.config';
import {
  CartItem,
  CustomerDetails,
  OrderItemPayload,
  OrderPayload,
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

    const encodedText = encodeURIComponent(lines.join('\n'));
    return `https://wa.me/${ORDER_CONFIG.whatsappNumber}?text=${encodedText}`;
  }

  async submitOrder(items: CartItem[], customer: CustomerDetails): Promise<OrderSubmissionResult> {
    const order = this.buildOrderPayload(items, customer);
    const whatsappUrl = this.buildWhatsAppUrl(order);
    const webhookUrl = ORDER_CONFIG.googleSheetsWebhookUrl.trim();

    let sheetLogged = false;
    let sheetError: string | undefined;

    if (webhookUrl) {
      try {
        // Use text/plain + no-cors so Google Apps Script Web App accepts POST without a CORS preflight failure.
        await fetch(webhookUrl, {
          method: 'POST',
          mode: 'no-cors',
          keepalive: true,
          headers: {
            'Content-Type': 'text/plain;charset=utf-8'
          },
          body: JSON.stringify(order)
        });
        sheetLogged = true;
      } catch (err) {
        sheetError = err instanceof Error ? err.message : 'Failed to reach Google Sheets webhook';
      }
    }

    this.openWhatsApp(whatsappUrl);

    return {
      order,
      whatsappUrl,
      sheetConfigured: Boolean(webhookUrl),
      sheetLogged,
      sheetError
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
