import { Component, HostListener, OnInit } from '@angular/core';
import { ORDER_CONFIG } from '../config/order.config';
import { Product } from '../models/cart.model';
import { CartService } from '../services/cart.service';
import { FirebaseService } from '../services/firebase.service';

export interface SizeOption {
  label: string;
  price: number;
}

export interface CatalogItem {
  idBase: string;
  title: string;
  subtitle: string;
  description: string;
  dataName: 'Fresh' | 'Floral' | 'Woody' | 'Combo';
  images: string[];
  accords: string[];
  notes: {
    top: string;
    middle: string;
    base: string;
  };
  sizes: SizeOption[];
}

@Component({
  selector: 'app-products',
  templateUrl: './products.component.html',
  styleUrls: ['./products.component.css']
})
export class ProductsComponent implements OnInit {
  readonly currencySymbol = ORDER_CONFIG.currencySymbol;
  readonly totalCount$ = this.cartService.totalCount$;
  readonly totalAmount$ = this.cartService.totalAmount$;

  activeFilter = 'all';
  selectedSizeIndex: Record<string, number> = {};
  cardSlideIndex: Record<string, number> = {};

  modalItem: CatalogItem | null = null;
  modalSlideIndex = 0;

  cards: CatalogItem[] = [
    {
      idBase: 'evaraa-breeze',
      title: 'Breeze',
      subtitle: 'Eau De Parfum',
      description: 'A fresh and aromatic composition blending marine coolness with herbs and woods.',
      dataName: 'Fresh',
      images: [
        'assets/images/evaraa/breeze.png',
        'assets/images/evaraa/about-collection.png'
      ],
      accords: ['Fresh', 'Citrus', 'Aquatic', 'Ozonic'],
      notes: {
        top: 'Sea Water, Lavender, Mint, Green Notes, Rosemary, Calone, Coriander',
        middle: 'Sandalwood, Neroli, Geranium, Jasmine',
        base: 'Musk, Oakmoss, Cedar, Tobacco, Ambergris'
      },
      sizes: [
        { label: '20 ml', price: 399 },
        { label: '50 ml', price: 799 }
      ]
    },
    {
      idBase: 'evaraa-nomad',
      title: 'Nomad',
      subtitle: 'Eau De Parfum',
      description: 'An energetic blend of fresh citrus, warm spices and refined aromatic woods.',
      dataName: 'Fresh',
      images: [
        'assets/images/evaraa/nomad.png',
        'assets/images/evaraa/about-collection.png'
      ],
      accords: ['Fresh', 'Citrus', 'Aquatic', 'Ozonic'],
      notes: {
        top: 'Calabrian Bergamot, Pepper',
        middle: 'Sichuan Pepper, Lavender, Pink Pepper, Vetiver, Patchouli, Geranium, Elemi',
        base: 'Ambroxan, Cedar, Labdanum'
      },
      sizes: [
        { label: '20 ml', price: 399 },
        { label: '50 ml', price: 799 }
      ]
    },
    {
      idBase: 'evaraa-sense',
      title: 'Sense',
      subtitle: 'Eau De Parfum',
      description: 'Crisp fruits, watery accords, warm spice and musky driftwood finish.',
      dataName: 'Fresh',
      images: [
        'assets/images/evaraa/sense.png',
        'assets/images/evaraa/about-collection.png'
      ],
      accords: ['Fresh', 'Citrus', 'Aquatic', 'Ozonic'],
      notes: {
        top: 'Apple, Bergamot, Lemon, Cinnamon',
        middle: 'Watery Notes, Plum, Orange Blossom, Cardamom',
        base: 'Ambergris, Musk, Patchouli, Driftwood'
      },
      sizes: [
        { label: '20 ml', price: 399 },
        { label: '50 ml', price: 799 }
      ]
    },
    {
      idBase: 'evaraa-belle',
      title: 'Belle',
      subtitle: 'Eau De Parfum',
      description: 'A rich and elegant white floral fragrance capturing timeless femininity.',
      dataName: 'Floral',
      images: [
        'assets/images/evaraa/belle.png',
        'assets/images/evaraa/about-collection.png'
      ],
      accords: ['Floral', 'Fruity', 'Musky', 'Powdery'],
      notes: {
        top: 'Jasmine',
        middle: 'Tuberose',
        base: 'Rangoon Creeper'
      },
      sizes: [
        { label: '20 ml', price: 399 },
        { label: '50 ml', price: 799 }
      ]
    },
    {
      idBase: 'evaraa-allure',
      title: 'Allure',
      subtitle: 'Eau De Parfum',
      description: 'Vibrant pear & citrus opening into white florals and sensual bourbon vanilla.',
      dataName: 'Floral',
      images: [
        'assets/images/evaraa/allure.png',
        'assets/images/evaraa/spin-test/allure-ingredients.png',
        'assets/images/evaraa/about-collection.png'
      ],
      accords: ['Floral', 'Fruity', 'Musky', 'Powdery'],
      notes: {
        top: 'Pear, Tangerine, Bergamot',
        middle: 'Orange Blossom, Neroli Essence, Neroli, Jasmine Sambac',
        base: 'Bourbon Vanilla, Amber, White Musk, Benzoin'
      },
      sizes: [
        { label: '20 ml', price: 399 },
        { label: '50 ml', price: 799 }
      ]
    },
    {
      idBase: 'evaraa-aura',
      title: 'Aura',
      subtitle: 'Eau De Parfum',
      description: 'Luminous white blooms resting on a warm, creamy vanilla and cedarwood base.',
      dataName: 'Floral',
      images: [
        'assets/images/evaraa/aura.png',
        'assets/images/evaraa/spin-test/aura-ingredients.png',
        'assets/images/evaraa/about-collection.png'
      ],
      accords: ['Floral', 'Fruity', 'Musky', 'Powdery'],
      notes: {
        top: 'Orange Blossom, Bergamot',
        middle: 'Tuberose, Indian Jasmine',
        base: 'Madagascar Vanilla, White Musk, Virginian Cedar'
      },
      sizes: [
        { label: '20 ml', price: 399 },
        { label: '50 ml', price: 799 }
      ]
    },
    {
      idBase: 'evaraa-icon',
      title: 'Icon',
      subtitle: 'Eau De Parfum',
      description: 'A charismatic blend of aromatic spices, smoky tobacco and rich sandalwood.',
      dataName: 'Woody',
      images: [
        'assets/images/evaraa/icon.png',
        'assets/images/evaraa/about-collection.png'
      ],
      accords: ['Woody', 'Smoky', 'Amber', 'Earthy'],
      notes: {
        top: 'Lavender, Cardamom, Bergamot, Artemisia',
        middle: 'Tobacco, Cinnamon, Cedar, Iris',
        base: 'Vanilla, Musk, Sandalwood, Amber'
      },
      sizes: [
        { label: '20 ml', price: 399 },
        { label: '50 ml', price: 799 }
      ]
    },
    {
      idBase: 'evaraa-wanted',
      title: 'Wanted',
      subtitle: 'Eau De Parfum',
      description: 'A bold and addictive composition of spicy ginger warmth, rich woods and smooth vanilla.',
      dataName: 'Woody',
      images: [
        'assets/images/evaraa/wanted.png',
        'assets/images/evaraa/about-collection.png'
      ],
      accords: ['Woody', 'Smoky', 'Amber', 'Earthy'],
      notes: {
        top: 'Ginger',
        middle: 'Woody Notes',
        base: 'Bourbon Vanilla'
      },
      sizes: [
        { label: '20 ml', price: 399 },
        { label: '50 ml', price: 799 }
      ]
    },
    {
      idBase: 'evaraa-noir',
      title: 'Noir',
      subtitle: 'Eau De Parfum',
      description: 'Rich and sophisticated leather balanced with saffron spice, olibanum and deep amber.',
      dataName: 'Woody',
      images: [
        'assets/images/evaraa/noir.png',
        'assets/images/evaraa/about-collection.png'
      ],
      accords: ['Woody', 'Smoky', 'Amber', 'Earthy'],
      notes: {
        top: 'Raspberry, Saffron, Thyme',
        middle: 'Olibanum, Jasmine',
        base: 'Leather, Suede, Woody Notes, Amber'
      },
      sizes: [
        { label: '20 ml', price: 449 },
        { label: '50 ml', price: 849 }
      ]
    },
    {
      idBase: 'evaraa-combo-01',
      title: 'Combo Set 01',
      subtitle: '3 x 20ml Eau De Parfum',
      description: 'A curated gift trio featuring Wanted (Woody), Nomad (Fresh) & Allure (Floral) in THE EVARAA keepsake box.',
      dataName: 'Combo',
      images: [
        'assets/images/evaraa/combo-box.png',
        'assets/images/evaraa/about-collection.png'
      ],
      accords: ['Woody', 'Fresh', 'Floral', 'Gift Set'],
      notes: {
        top: 'Wanted (Ginger, Woody Notes, Bourbon Vanilla)',
        middle: 'Nomad (Bergamot, Pepper, Vetiver, Ambroxan)',
        base: 'Allure (Pear, Orange Blossom, Bourbon Vanilla)'
      },
      sizes: [{ label: '3 x 20 ml', price: 899 }]
    },
    {
      idBase: 'evaraa-combo-02',
      title: 'Combo Set 02',
      subtitle: '3 x 20ml Eau De Parfum',
      description: 'A curated gift trio featuring Noir (Woody), Breeze (Fresh) & Aura (Floral) in THE EVARAA keepsake box.',
      dataName: 'Combo',
      images: [
        'assets/images/evaraa/combo-box.png',
        'assets/images/evaraa/about-collection.png'
      ],
      accords: ['Woody', 'Aquatic', 'Floral', 'Gift Set'],
      notes: {
        top: 'Noir (Saffron, Leather, Woody Notes, Amber)',
        middle: 'Breeze (Sea Water, Lavender, Sandalwood, Musk)',
        base: 'Aura (Orange Blossom, Tuberose, Madagascar Vanilla)'
      },
      sizes: [{ label: '3 x 20 ml', price: 899 }]
    },
    {
      idBase: 'evaraa-combo-03',
      title: 'Combo Set 03',
      subtitle: '3 x 20ml Eau De Parfum',
      description: 'A curated gift trio featuring Icon (Woody), Sense (Fresh) & Belle (Floral) in THE EVARAA keepsake box.',
      dataName: 'Combo',
      images: [
        'assets/images/evaraa/combo-box.png',
        'assets/images/evaraa/about-collection.png'
      ],
      accords: ['Spicy', 'Fresh', 'White Floral', 'Gift Set'],
      notes: {
        top: 'Icon (Lavender, Cardamom, Tobacco, Sandalwood)',
        middle: 'Sense (Apple, Watery Notes, Plum, Driftwood)',
        base: 'Belle (Jasmine, Tuberose, Rangoon Creeper)'
      },
      sizes: [{ label: '3 x 20 ml', price: 899 }]
    }
  ];

  constructor(
    private readonly cartService: CartService,
    private readonly firebaseService: FirebaseService
  ) { }

  ngOnInit(): void {
    this.ScrollToTop();
    const filter: string | null = sessionStorage.getItem('filter');
    this.activeFilter = filter ? filter : 'all';
    this.loadFirebaseCatalog();\n    for (const card of this.cards) {
      this.selectedSizeIndex[card.idBase] = card.sizes.length > 1 ? 1 : 0;
      this.cardSlideIndex[card.idBase] = 0;
    }
  }

  private async loadFirebaseCatalog(): Promise<void> {\n    try {\n      const remoteCards = await this.firebaseService.getCollection<CatalogItem>('products');\n      if (remoteCards.length) {\n        this.cards = remoteCards;\n        for (const card of this.cards) {\n          this.selectedSizeIndex[card.idBase] = card.sizes.length > 1 ? 1 : 0;\n          this.cardSlideIndex[card.idBase] = 0;\n        }\n      }\n    } catch (error) {\n      // Keep the bundled catalog available if Firebase is not configured or offline.\n      console.warn('Firebase catalog unavailable; using local catalog.', error);\n    }\n  }\n\n  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    this.closeModal();
  }

  ScrollToTop(): void {
    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });
  }

  setFilter(filter: string): void {
    this.activeFilter = filter;
  }

  get filteredCards(): CatalogItem[] {
    return this.activeFilter !== 'all'
      ? this.cards.filter(e => e.dataName === this.activeFilter)
      : this.cards;
  }

  getActiveSize(item: CatalogItem): SizeOption {
    const idx = this.selectedSizeIndex[item.idBase] ?? 0;
    return item.sizes[idx] || item.sizes[0];
  }

  selectSize(item: CatalogItem, index: number, event?: Event): void {
    event?.stopPropagation();
    this.selectedSizeIndex[item.idBase] = index;
  }

  getProductId(item: CatalogItem): string {
    const size = this.getActiveSize(item);
    return `${item.idBase}-${size.label.replace(/\s+/g, '').toLowerCase()}`;
  }

  private toCartProduct(item: CatalogItem): Product {
    const size = this.getActiveSize(item);
    return {
      id: this.getProductId(item),
      imgSrc: item.images[0],
      title: `${item.title} (${size.label})`,
      description: item.description,
      dataName: item.dataName,
      price: size.price
    };
  }

  getCardSlide(item: CatalogItem): number {
    return this.cardSlideIndex[item.idBase] ?? 0;
  }

  prevCardImage(item: CatalogItem, event: Event): void {
    event.stopPropagation();
    const current = this.getCardSlide(item);
    this.cardSlideIndex[item.idBase] = (current - 1 + item.images.length) % item.images.length;
  }

  nextCardImage(item: CatalogItem, event: Event): void {
    event.stopPropagation();
    const current = this.getCardSlide(item);
    this.cardSlideIndex[item.idBase] = (current + 1) % item.images.length;
  }

  setCardImage(item: CatalogItem, index: number, event: Event): void {
    event.stopPropagation();
    this.cardSlideIndex[item.idBase] = index;
  }

  openModal(item: CatalogItem): void {
    this.modalItem = item;
    this.modalSlideIndex = this.getCardSlide(item);
  }

  closeModal(): void {
    this.modalItem = null;
  }

  prevModalSlide(): void {
    if (!this.modalItem) return;
    this.modalSlideIndex = (this.modalSlideIndex - 1 + this.modalItem.images.length) % this.modalItem.images.length;
  }

  nextModalSlide(): void {
    if (!this.modalItem) return;
    this.modalSlideIndex = (this.modalSlideIndex + 1) % this.modalItem.images.length;
  }

  addToCart(item: CatalogItem, event?: Event): void {
    event?.stopPropagation();
    this.cartService.addItem(this.toCartProduct(item), 1);
  }

  increment(item: CatalogItem, event?: Event): void {
    event?.stopPropagation();
    this.cartService.increment(this.getProductId(item));
  }

  decrement(item: CatalogItem, event?: Event): void {
    event?.stopPropagation();
    this.cartService.decrement(this.getProductId(item));
  }

  getQuantity(item: CatalogItem): number {
    return this.cartService.getQuantity(this.getProductId(item));
  }

  openCart(event?: Event): void {
    event?.stopPropagation();
    this.cartService.openCart();
  }
}
