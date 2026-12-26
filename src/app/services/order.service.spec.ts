import { TestBed } from '@angular/core/testing';
import { CartItem, CustomerDetails } from '../models/cart.model';
import { OrderService } from './order.service';

describe('OrderService', () => {
  let service: OrderService;
  let fetchSpy: jasmine.Spy;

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
    TestBed.configureTestingModule({
      providers: [OrderService]
    });

    service = TestBed.inject(OrderService);
    spyOn(window, 'open').and.returnValue({} as Window);
    fetchSpy = spyOn(window, 'fetch');
  });

  it('logs the order through the Netlify function when it returns ok: true', async () => {
    const successfulResponse = () => new Response(JSON.stringify({ ok: true, orderId: 'EVARAA-20261220-1234' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
    fetchSpy.and.returnValues(Promise.resolve(successfulResponse()), Promise.resolve(successfulResponse()));

    const result = await service.submitOrder(sampleItems, sampleCustomer);

    expect(result.sheetConfigured).toBeTrue();
    expect(result.sheetLogged).toBeTrue();
    expect(result.sheetError).toBeUndefined();
    expect(result.firebaseLogged).toBeTrue();
    expect(fetchSpy).toHaveBeenCalledTimes(2);

    const [url, init] = fetchSpy.calls.mostRecent().args as [string, RequestInit];
    expect(url).toBe('/.netlify/functions/order-sheet');
    expect(init.method).toBe('POST');
    expect(init.mode).toBeUndefined();
    expect(init.headers).toEqual({ 'Content-Type': 'application/json' });
    expect(fetchSpy.calls.argsFor(1)[0]).toBe('/.netlify/functions/save-order');

    const sentPayload = JSON.parse(String(init.body));
    expect(sentPayload.orderId).toMatch(/^EVARAA-\d{8}-\d{4}$/);
    expect(sentPayload.totalItems).toBe(2);
    expect(sentPayload.totalAmount).toBe(1598);
  });

  it('reports sheet failure on HTTP 401 instead of silently marking sheetLogged true', async () => {
    fetchSpy.and.returnValues(
      Promise.resolve(new Response('Unauthorized', { status: 401 })),
      Promise.resolve(new Response(JSON.stringify({ ok: true }), { status: 200 }))
    );

    const result = await service.submitOrder(sampleItems, sampleCustomer);

    expect(result.sheetConfigured).toBeTrue();
    expect(result.sheetLogged).toBeFalse();
    expect(result.sheetError).toContain('HTTP 401');
  });

  it('reports sheet failure when the Apps Script returns ok: false', async () => {
    fetchSpy.and.returnValues(
      Promise.resolve(new Response(JSON.stringify({ ok: false, error: 'Order sheet is not configured' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      })),
      Promise.resolve(new Response(JSON.stringify({ ok: true }), { status: 200 }))
    );

    const result = await service.submitOrder(sampleItems, sampleCustomer);

    expect(result.sheetLogged).toBeFalse();
    expect(result.sheetError).toBe('Order sheet is not configured');
  });

  it('reports sheet failure when the webhook returns non-JSON HTML', async () => {
    fetchSpy.and.returnValues(
      Promise.resolve(new Response('<!doctype html><title>Sign in</title>', {
        status: 200,
        headers: { 'Content-Type': 'text/html' }
      })),
      Promise.resolve(new Response(JSON.stringify({ ok: true }), { status: 200 }))
    );

    const result = await service.submitOrder(sampleItems, sampleCustomer);

    expect(result.sheetLogged).toBeFalse();
    expect(result.sheetError).toContain('unexpected response');
  });
});
