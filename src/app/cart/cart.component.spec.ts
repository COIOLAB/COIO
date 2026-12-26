import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { By } from '@angular/platform-browser';
import { Router } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { CartService } from '../services/cart.service';
import { OrderService } from '../services/order.service';
import { CartComponent } from './cart.component';

describe('CartComponent', () => {
  let fixture: ComponentFixture<CartComponent>;
  let component: CartComponent;
  let cartService: CartService;
  let orderServiceStub: { submitOrder: jasmine.Spy; downloadOrderCsv: jasmine.Spy };
  let router: Router;

  beforeEach(async () => {
    localStorage.clear();
    orderServiceStub = {
      submitOrder: jasmine.createSpy('submitOrder'),
      downloadOrderCsv: jasmine.createSpy('downloadOrderCsv')
    };

    await TestBed.configureTestingModule({
      imports: [
        FormsModule,
        RouterTestingModule.withRoutes([
          { path: '', component: CartComponent },
          { path: 'Products', component: CartComponent }
        ])
      ],
      declarations: [CartComponent],
      providers: [
        CartService,
        { provide: OrderService, useValue: orderServiceStub }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(CartComponent);
    component = fixture.componentInstance;
    cartService = TestBed.inject(CartService);
    router = TestBed.inject(Router);
    spyOn(router, 'navigate').and.resolveTo(true);
    fixture.detectChanges();
  });

  it('shows empty state and navigates to /Products when browsing', () => {
    cartService.openCart();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Your cart is empty');
    const browseBtn = fixture.debugElement.query(By.css('.cart-empty-cta'));
    browseBtn.triggerEventHandler('click', null);
    expect(router.navigate).toHaveBeenCalledWith(['/Products']);
  });

  it('renders item name, size pill, validates checkout form, and prevents duplicate submission', async () => {
    cartService.addItem({
      id: 'evaraa-icon-50ml',
      imgSrc: 'assets/images/evaraa/icon.png',
      title: 'Icon (50 ml)',
      description: 'Woody aromatic',
      dataName: 'Woody',
      price: 799
    }, 1);
    cartService.openCart();
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent;
    expect(text).toContain('Icon');
    expect(text).toContain('50 ml');

    // Validation check with missing customer fields
    await component.placeOrder(cartService.currentItems);
    expect(component.formError).toContain('Please enter your name');
    expect(orderServiceStub.submitOrder).not.toHaveBeenCalled();

    // Deferred promise to verify duplicate submission guard
    let resolveSubmit!: (val: unknown) => void;
    orderServiceStub.submitOrder.and.returnValue(new Promise(resolve => {
      resolveSubmit = resolve;
    }));

    component.customer = {
      name: 'Rhea',
      phone: '9876543210',
      address: 'Bandra West, Mumbai',
      notes: ''
    };

    const firstCall = component.placeOrder(cartService.currentItems);
    expect(component.isSubmitting).toBeTrue();
    await component.placeOrder(cartService.currentItems);
    expect(orderServiceStub.submitOrder).toHaveBeenCalledTimes(1);

    resolveSubmit({
      order: {
        orderId: 'EVARAA-20261226-1234',
        timestamp: '2026-12-26T08:00:00.000Z',
        customerName: 'Rhea',
        customerPhone: '9876543210',
        deliveryAddress: 'Bandra West, Mumbai',
        notes: '',
        items: [],
        itemsSummary: 'Icon (50 ml) x1 (₹799)',
        totalItems: 1,
        totalAmount: 799,
        currency: 'INR'
      },
      whatsappUrl: 'https://wa.me/918097315540?text=test',
      sheetConfigured: true,
      sheetLogged: true,
      firebaseLogged: true
    });

    await firstCall;
    fixture.detectChanges();
    expect(component.isSubmitting).toBeFalse();
    expect(cartService.currentItems.length).toBe(0);
    expect(fixture.nativeElement.textContent).toContain('EVARAA-20261226-1234');
  });
});
