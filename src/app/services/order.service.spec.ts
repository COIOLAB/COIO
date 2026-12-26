import { TestBed } from '@angular/core/testing';
import { ORDER_CONFIG } from '../config/order.config';
import { CartItem, CustomerDetails } from '../models/cart.model';
import { FirebaseService } from './firebase.service';
import { OrderService } from './order.service';

describe('OrderService', () => {
  let service: OrderService;
  let firebaseStub: { setDocument: jasmine.Spy };
  let fetchSpy: jasmine.Spy;
  let originalWebhookUrl: string;
  const testWebhookUrl = 'https://script.google.com/macros/s/test-deployment/exec';

  const sampleItems: CartItem[] = [
    {
      product: {
        id: 'evaraa-breeze-50ml',
        imgSrc: 'assets/images/evaraa/Final/breeze.png',
        title: 'Breeze (50 ml)',
        description: 'Fresh Eau De Parfum',
        dataName: 'Fresh',
        price: 799
      },
      quantity: 2
    }
  ];

  const sampleCustomer: CustomerDetails = {
    name: 'Aarav Shah',
    phone: '9876543210',
    address: '221B Marine Drive, Mumbai 400001',
    notes: 'Leave at reception'
  };

  beforeEach(() => {
    firebaseStub = {
      setDocument: jasmine.createSpy('setDocument').and.resolveTo(undefined)
    };

    TestBed.configureTestingModule({
      providers: [
        OrderService,
        { provide: FirebaseService, useValue: firebaseStub }
      ]
    });

    service = TestBed.inject(OrderService);
    originalWebhookUrl = ORDER_CONFIG.googleSheetsWebhookUrl;
    ORDER_CONFIG.googleSheetsWebhookUrl = testWebhookUrl;
    spyOn(window, 'open').and.returnValue({} as Window);
    fetchSpy = spyOn(window, 'fetch');
  });

  afterEach(() => {
    ORDER_CONFIG.googleSheetsWebhookUrl = originalWebhookUrl;
  });

  it('logs the order when the Google Sheets webhook returns ok: true', async () => {
    fetchSpy.and.resolveTo(
      new Response(JSON.stringify({ ok: true, orderId: 'EVARAA-20261220-1234' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      })
    );

    const result = await service.submitOrder(sampleItems, sampleCustomer);

    expect(result.sheetConfigured).toBeTrue();
    expect(result.sheetLogged).toBeTrue();
    expect(result.sheetError).toBeUndefined();
    expect(result.firebaseLogged).toBeTrue();
    expect(fetchSpy).toHaveBeenCalledTimes(1);

    const [url, init] = fetchSpy.calls.mostRecent().args as [string, RequestInit];
    expect(url).toBe(testWebhookUrl);
    expect(init.method).toBe('POST');
    expect(init.mode).toBeUndefined();
    expect(init.headers).toEqual({ 'Content-Type': 'text/plain;charset=utf-8' });

    const sentPayload = JSON.parse(String(init.body));
    expect(sentPayload.orderId).toMatch(/^EVARAA-\d{8}-\d{4}$/);
    expect(sentPayload.totalItems).toBe(2);
    expect(sentPayload.totalAmount).toBe(1598);
  });

  it('reports sheet failure on HTTP 401 instead of silently marking sheetLogged true', async () => {
    fetchSpy.and.resolveTo(new Response('Unauthorized', { status: 401 }));

    const result = await service.submitOrder(sampleItems, sampleCustomer);

    expect(result.sheetConfigured).toBeTrue();
    expect(result.sheetLogged).toBeFalse();
    expect(result.sheetError).toContain('HTTP 401');
  });

  it('reports sheet failure when the Apps Script returns ok: false', async () => {
    fetchSpy.and.resolveTo(
      new Response(JSON.stringify({ ok: false, error: 'Order sheet is not configured' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      })
    );

    const result = await service.submitOrder(sampleItems, sampleCustomer);

    expect(result.sheetLogged).toBeFalse();
    expect(result.sheetError).toBe('Order sheet is not configured');
  });

  it('reports sheet failure when the webhook returns non-JSON HTML', async () => {
    fetchSpy.and.resolveTo(
      new Response('<!doctype html><title>Sign in</title>', {
        status: 200,
        headers: { 'Content-Type': 'text/html' }
      })
    );

    const result = await service.submitOrder(sampleItems, sampleCustomer);

    expect(result.sheetLogged).toBeFalse();
    expect(result.sheetError).toContain('unexpected response');
  });
});
