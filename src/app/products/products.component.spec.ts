import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { By } from '@angular/platform-browser';
import { RouterTestingModule } from '@angular/router/testing';
import { CatalogItem } from '../config/accord.utils';
import { CartService } from '../services/cart.service';
import { FirebaseService } from '../services/firebase.service';
import { ProductCardComponent } from './product-card/product-card.component';
import { ProductDetailModalComponent } from './product-detail-modal/product-detail-modal.component';
import { ProductsComponent } from './products.component';

describe('ProductsComponent', () => {
  let fixture: ComponentFixture<ProductsComponent>;
  let component: ProductsComponent;
  let firebaseStub: { getCollection: jasmine.Spy };
  let cartService: CartService;

  const mockCatalog: CatalogItem[] = [
    {
      idBase: 'evaraa-breeze',
      orderSeq: 1,
      title: 'Breeze',
      subtitle: 'Eau De Parfum',
      description: 'Fresh marine fragrance.',
      dataName: 'Fresh',
      gender: 'Male',
      images: [
        { url: 'assets/images/evaraa/blue-box-back.png', orderseq: 5 },
        { url: 'assets/images/evaraa/breeze.png', orderseq: 1 },
        { url: 'assets/images/evaraa/blue-box-front.png', orderseq: 4 }
      ],
      accords: ['Marine', 'Citrus'],
      notes: { top: 'Sea Water', middle: 'Neroli', base: 'Cedar' },
      sizes: [{ label: '20 ml', price: 399 }, { label: '50 ml', price: 799 }]
    },
    {
      idBase: 'evaraa-belle',
      orderSeq: 2,
      title: 'Belle',
      subtitle: 'Eau De Parfum',
      description: 'Elegant white floral.',
      dataName: 'Floral',
      gender: 'Female',
      images: [{ url: 'assets/images/evaraa/belle.png', orderseq: 1 }],
      accords: ['White Floral', 'Floral'],
      notes: { top: 'Jasmine', middle: 'Tuberose', base: 'Creeper' },
      sizes: [{ label: '20 ml', price: 399 }, { label: '50 ml', price: 799 }]
    },
    {
      idBase: 'evaraa-combo-01',
      orderSeq: 3,
      title: 'Combo Set 01',
      subtitle: '3 x 20ml Eau De Parfum',
      description: 'Curated gift trio.',
      dataName: 'Combo',
      gender: 'Unisex',
      images: [{ url: 'assets/images/evaraa/combo-box.png', orderseq: 1 }],
      accords: ['Woody', 'Gift Set'],
      notes: { top: 'Ginger', middle: 'Vetiver', base: 'Vanilla' },
      sizes: [{ label: '3 x 20 ml', price: 899 }]
    }
  ];

  beforeEach(async () => {
    localStorage.clear();
    sessionStorage.clear();
    firebaseStub = {
      getCollection: jasmine.createSpy('getCollection').and.resolveTo(mockCatalog)
    };

    await TestBed.configureTestingModule({
      imports: [FormsModule, RouterTestingModule],
      declarations: [ProductsComponent, ProductCardComponent, ProductDetailModalComponent],
      providers: [
        CartService,
        { provide: FirebaseService, useValue: firebaseStub }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(ProductsComponent);
    component = fixture.componentInstance;
    cartService = TestBed.inject(CartService);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  });

  it('excludes Gift Set from accord filter options', () => {
    expect(component.accordOptions).not.toContain('Gift Set');
    expect(component.accordSectionOpen).toBeFalse();
    expect(component.genderSectionOpen).toBeFalse();
    expect(component.priceSectionOpen).toBeFalse();
  });

  it('displays Male/Female/Unisex text badges instead of symbols', () => {
    const badges = fixture.debugElement.queryAll(By.css('.gender-badge'));
    const texts = badges.map(el => el.nativeElement.textContent.trim());
    expect(texts).toEqual(['Male', 'Female', 'Unisex']);
    expect(texts.join(' ')).not.toMatch(/[♂♀⚥]/);
  });

  it('filters by search query, accord, gender, and price, and supports removable chips', () => {
    component.searchQuery = 'marine';
    expect(component.filteredCards.map(c => c.idBase)).toEqual(['evaraa-breeze']);

    component.clearSearch();
    component.setGenderFilter('Female');
    expect(component.filteredCards.map(c => c.idBase)).toEqual(['evaraa-belle']);

    component.setAccordFilter('Floral');
    expect(component.activeFilterChips.length).toBe(2);

    component.resetFilters();
    expect(component.filteredCards.length).toBe(3);
  });

  it('sorts by price ascending, price descending, and newest, hiding popularity when absent', () => {
    expect(component.hasPopularityData).toBeFalse();

    component.sortBy = 'price-asc';
    expect(component.filteredCards.map(c => c.idBase)).toEqual(['evaraa-breeze', 'evaraa-belle', 'evaraa-combo-01']);

    component.sortBy = 'price-desc';
    expect(component.filteredCards[0].idBase).toBe('evaraa-combo-01');

    component.sortBy = 'newest';
    expect(component.filteredCards[0].idBase).toBe('evaraa-combo-01');
  });

  it('sorts product images by ascending orderseq before displaying', () => {
    const firstCardImg = fixture.debugElement.query(By.css('app-product-card .card-media-img'));
    expect(firstCardImg.nativeElement.getAttribute('src')).toBe('assets/images/evaraa/breeze.png');
    expect(component.cards[0].images.map(img => img.orderseq)).toEqual([1, 4, 5]);
  });

  it('opens product detail modal with related products and adds selected quantity to cart', () => {
    const cardDe = fixture.debugElement.query(By.css('app-product-card'));
    cardDe.triggerEventHandler('openDetailsClick', null);
    fixture.detectChanges();

    expect(component.modalItem?.idBase).toBe('evaraa-breeze');
    expect(component.getRelatedProducts(component.modalItem).length).toBe(2);

    const modalDe = fixture.debugElement.query(By.css('app-product-detail-modal'));
    modalDe.triggerEventHandler('addToCartWithQty', 2);
    expect(cartService.currentItems[0].quantity).toBe(2);
    expect(cartService.currentItems[0].product.id).toBe('evaraa-breeze-50ml');
  });
});
