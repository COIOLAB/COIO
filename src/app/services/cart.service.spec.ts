import { TestBed } from '@angular/core/testing';
import { Product } from '../models/cart.model';
import { CartService, CartToast } from './cart.service';

describe('CartService', () => {
  let service: CartService;

  const sampleProduct: Product = {
    id: 'evaraa-noir-50ml',
    imgSrc: 'assets/images/evaraa/noir.png',
    title: 'Noir (50 ml)',
    description: 'Leather and saffron.',
    dataName: 'Woody',
    price: 849
  };

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [CartService] });
    service = TestBed.inject(CartService);
  });

  it('adds items, updates quantities, emits toast feedback, and removes items', () => {
    const toasts: Array<CartToast | null> = [];
    const sub = service.toast$.subscribe(toast => toasts.push(toast));

    service.addItem(sampleProduct, 2);
    expect(service.currentItems.length).toBe(1);
    expect(service.getQuantity(sampleProduct.id)).toBe(2);
    expect(toasts[toasts.length - 1]?.message).toContain('Noir (50 ml)');

    service.increment(sampleProduct.id);
    expect(service.getQuantity(sampleProduct.id)).toBe(3);

    service.decrement(sampleProduct.id);
    expect(service.getQuantity(sampleProduct.id)).toBe(2);

    service.removeItem(sampleProduct.id);
    expect(service.currentItems.length).toBe(0);
    expect(toasts[toasts.length - 1]?.message).toContain('Removed Noir (50 ml)');

    sub.unsubscribe();
  });
});
