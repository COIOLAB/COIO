import { Component, OnInit } from '@angular/core';
import { ORDER_CONFIG } from '../config/order.config';
import { Product } from '../models/cart.model';
import { CartService } from '../services/cart.service';

@Component({
  selector: 'app-products',
  templateUrl: './products.component.html',
  styleUrls: ['./products.component.css']
})
export class ProductsComponent implements OnInit {
  readonly currencySymbol = ORDER_CONFIG.currencySymbol;
  readonly totalCount$ = this.cartService.totalCount$;
  readonly totalAmount$ = this.cartService.totalAmount$;

  activeFilter: string = 'all';

  // Update `price` values (in INR) below to match your actual catalog pricing.
  cards: Product[] = [
    {
      id: 'evaraa-breeze-50ml',
      imgSrc: 'assets/images/evaraa/breeze.png',
      title: 'Breeze • 50ml Eau De Parfum',
      description: 'A fresh and aromatic composition blending marine coolness with herbs and woods.\nTop: Sea Water, Lavender, Mint, Green Notes, Rosemary, Calone, Coriander\nMiddle: Sandalwood, Neroli, Geranium, Jasmine\nBase: Musk, Oakmoss, Cedar, Tobacco, Ambergris\nAccord: Fresh • Citrus • Aquatic • Ozonic',
      dataName: 'Fresh',
      price: 799
    },
    {
      id: 'evaraa-nomad-50ml',
      imgSrc: 'assets/images/evaraa/nomad.png',
      title: 'Nomad • 50ml Eau De Parfum',
      description: 'An energetic blend of fresh citrus, warm spices and refined aromatic woods.\nTop: Calabrian Bergamot, Pepper\nMiddle: Sichuan Pepper, Lavender, Pink Pepper, Vetiver, Patchouli, Geranium, Elemi\nBase: Ambroxan, Cedar, Labdanum\nAccord: Fresh • Citrus • Aquatic • Ozonic',
      dataName: 'Fresh',
      price: 799
    },
    {
      id: 'evaraa-sense-50ml',
      imgSrc: 'assets/images/evaraa/sense.png',
      title: 'Sense • 50ml Eau De Parfum',
      description: 'Crisp fruits, watery accords, warm spice and musky driftwood finish.\nTop: Apple, Bergamot, Lemon, Cinnamon\nMiddle: Watery Notes, Plum, Orange Blossom, Cardamom\nBase: Ambergris, Musk, Patchouli, Driftwood\nAccord: Fresh • Citrus • Aquatic • Ozonic',
      dataName: 'Fresh',
      price: 799
    },
    {
      id: 'evaraa-belle-50ml',
      imgSrc: 'assets/images/evaraa/belle.png',
      title: 'Belle • 50ml Eau De Parfum',
      description: 'A rich and elegant white floral fragrance capturing timeless femininity.\nTop: Jasmine\nMiddle: Tuberose\nBase: Rangoon Creeper\nAccord: Floral • Fruity • Musky • Powdery',
      dataName: 'Floral',
      price: 799
    },
    {
      id: 'evaraa-allure-50ml',
      imgSrc: 'assets/images/evaraa/allure.png',
      title: 'Allure • 50ml Eau De Parfum',
      description: 'Vibrant pear & citrus opening into white florals and sensual bourbon vanilla.\nTop: Pear, Tangerine, Bergamot\nMiddle: Orange Blossom, Neroli Essence, Neroli, Jasmine Sambac\nBase: Bourbon Vanilla, Amber, White Musk, Benzoin\nAccord: Floral • Fruity • Musky • Powdery',
      dataName: 'Floral',
      price: 799
    },
    {
      id: 'evaraa-aura-50ml',
      imgSrc: 'assets/images/evaraa/aura.png',
      title: 'Aura • 50ml Eau De Parfum',
      description: 'Luminous white blooms resting on a warm, creamy vanilla and cedarwood base.\nTop: Orange Blossom, Bergamot\nMiddle: Tuberose, Indian Jasmine\nBase: Madagascar Vanilla, White Musk, Virginian Cedar\nAccord: Floral • Fruity • Musky • Powdery',
      dataName: 'Floral',
      price: 799
    },
    {
      id: 'evaraa-icon-50ml',
      imgSrc: 'assets/images/evaraa/icon.png',
      title: 'Icon • 50ml Eau De Parfum',
      description: 'A charismatic blend of aromatic spices, smoky tobacco and rich sandalwood.\nTop: Lavender, Cardamom, Bergamot, Artemisia\nMiddle: Tobacco, Cinnamon, Cedar, Iris\nBase: Vanilla, Musk, Sandalwood, Amber\nAccord: Woody • Smoky • Amber • Earthy',
      dataName: 'Woody',
      price: 799
    },
    {
      id: 'evaraa-wanted-50ml',
      imgSrc: 'assets/images/evaraa/wanted.png',
      title: 'Wanted • 50ml Eau De Parfum',
      description: 'A bold and addictive composition of spicy ginger warmth, rich woods and smooth vanilla.\nTop: Ginger\nMiddle: Woody Notes\nBase: Bourbon Vanilla\nAccord: Woody • Smoky • Amber • Earthy',
      dataName: 'Woody',
      price: 799
    },
    {
      id: 'evaraa-noir-50ml',
      imgSrc: 'assets/images/evaraa/noir.png',
      title: 'Noir • 50ml Eau De Parfum',
      description: 'Rich and sophisticated leather balanced with saffron spice, olibanum and deep amber.\nTop: Raspberry, Saffron, Thyme\nMiddle: Olibanum, Jasmine\nBase: Leather, Suede, Woody Notes, Amber\nAccord: Woody • Smoky • Amber • Earthy',
      dataName: 'Woody',
      price: 849
    },
    {
      id: 'evaraa-combo-01',
      imgSrc: 'assets/images/evaraa/combo-box.png',
      title: 'Combo Set 01 • 3 x 20ml EDP',
      description: 'A curated gift trio featuring Wanted (Woody), Nomad (Fresh) & Allure (Floral).\nInside: 3 x 20ml Eau De Parfum in THE EVARAA signature keepsake box.',
      dataName: 'Combo',
      price: 899
    },
    {
      id: 'evaraa-combo-02',
      imgSrc: 'assets/images/evaraa/combo-box.png',
      title: 'Combo Set 02 • 3 x 20ml EDP',
      description: 'A curated gift trio featuring Noir (Woody), Breeze (Fresh) & Aura (Floral).\nInside: 3 x 20ml Eau De Parfum in THE EVARAA signature keepsake box.',
      dataName: 'Combo',
      price: 899
    },
    {
      id: 'evaraa-combo-03',
      imgSrc: 'assets/images/evaraa/combo-box.png',
      title: 'Combo Set 03 • 3 x 20ml EDP',
      description: 'A curated gift trio featuring Icon (Woody), Sense (Fresh) & Belle (Floral).\nInside: 3 x 20ml Eau De Parfum in THE EVARAA signature keepsake box.',
      dataName: 'Combo',
      price: 899
    }
  ];

  constructor(private readonly cartService: CartService) {}

  ngOnInit(): void {
    this.ScrollToTop();
    const filter: string | null = sessionStorage.getItem('filter');
    this.activeFilter = filter ? filter : 'all';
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

  shouldShow(card: Product): boolean {
    return this.activeFilter === 'all' || card.dataName === this.activeFilter;
  }

  get filteredCards(): Product[] {
    return this.activeFilter !== 'all'
      ? this.cards.filter(e => e.dataName === this.activeFilter)
      : this.cards;
  }

  addToCart(product: Product): void {
    this.cartService.addItem(product, 1);
  }

  increment(productId: string): void {
    this.cartService.increment(productId);
  }

  decrement(productId: string): void {
    this.cartService.decrement(productId);
  }

  getQuantity(productId: string): number {
    return this.cartService.getQuantity(productId);
  }

  openCart(): void {
    this.cartService.openCart();
  }
}
