import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Subscription } from 'rxjs';
import { CatalogItem, normalizeProductImages } from '../config/accord.utils';
import { FirebaseService } from '../services/firebase.service';
import { SeoService } from '../services/seo.service';

@Component({
  selector: 'app-product-seo-page',
  template: `
    <main class="container py-5 product-seo-page">
      <a routerLink="/products" class="btn btn-link px-0 mb-3">← Back to all fragrances</a>

      <ng-container *ngIf="!loading && product as item">
        <nav aria-label="Breadcrumb" class="small text-muted mb-3">
          <a routerLink="/">Home</a> / <a routerLink="/products">Fragrances</a> / <span aria-current="page">{{ item.title }}</span>
        </nav>
        <div class="row g-4 align-items-start">
          <div class="col-md-6">
            <img class="img-fluid rounded product-seo-image"
              [src]="primaryImageUrl" [alt]="item.title + ' ' + item.subtitle + ' by THE EVARAA'"
              width="900" height="900" fetchpriority="high" />
          </div>
          <div class="col-md-6">
            <p class="text-uppercase small fw-semibold">{{ item.dataName }} fragrance family · THE EVARAA</p>
            <h1>{{ item.title }} {{ item.subtitle }}</h1>
            <p class="lead">{{ item.description }}</p>
            <p><strong>Available sizes and prices</strong></p>
            <ul>
              <li *ngFor="let size of item.sizes">{{ size.label }} — ₹{{ size.price }}</li>
            </ul>
            <h2 class="h5 mt-4">Fragrance notes</h2>
            <dl>
              <dt>Top notes</dt><dd>{{ item.notes.top }}</dd>
              <dt>Heart notes</dt><dd>{{ item.notes.middle }}</dd>
              <dt>Base notes</dt><dd>{{ item.notes.base }}</dd>
            </dl>
            <h2 class="h5 mt-4">Key accords</h2>
            <p>{{ item.accords.join(', ') }}</p>
            <a class="btn btn-dark mt-2" routerLink="/products">Explore the fragrance collection</a>
          </div>
        </div>
      </ng-container>

      <div *ngIf="loading" role="status" aria-live="polite">Loading fragrance details…</div>
      <section *ngIf="!loading && !product" class="py-5" aria-labelledby="product-not-found">
        <h1 id="product-not-found">Fragrance not found</h1>
        <p>This product may have been moved or is no longer available.</p>
        <a routerLink="/products" class="btn btn-dark">Browse all fragrances</a>
      </section>
    </main>
  `,
  styles: [`
    .product-seo-page { min-height: 55vh; }
    .product-seo-image { display: block; width: 100%; height: auto; object-fit: contain; background: #fafafa; }
    .product-seo-page a { text-underline-offset: .18em; }
  `]
})
export class ProductSeoPageComponent implements OnInit, OnDestroy {
  product: CatalogItem | null = null;
  primaryImageUrl = '';
  loading = true;
  private routeSubscription?: Subscription;

  constructor(
    private readonly route: ActivatedRoute,
    private readonly firebase: FirebaseService,
    private readonly seo: SeoService
  ) {}

  ngOnInit(): void {
    this.routeSubscription = this.route.paramMap.subscribe(params => {
      const slug = params.get('slug') || '';
      void this.loadProduct(slug);
    });
  }

  ngOnDestroy(): void {
    this.routeSubscription?.unsubscribe();
  }

  private async loadProduct(slug: string): Promise<void> {
    this.loading = true;
    this.product = null;
    if (!/^evaraa-[a-z0-9-]+$/.test(slug)) {
      this.setNotFoundSeo();
      this.loading = false;
      return;
    }

    try {
      const item = await this.firebase.getDocument<CatalogItem>('products', slug);
      if (!item || !item.title || !item.description || !Array.isArray(item.sizes) || !item.sizes.length) {
        this.setNotFoundSeo();
        return;
      }

      const normalizedImages = normalizeProductImages(item.images);
      this.product = {
        ...item,
        images: normalizedImages
      };
      this.primaryImageUrl = normalizedImages[0]?.url || '';
      const url = 'https://theevaraalifestyle.com/products/' + encodeURIComponent(item.idBase);
      const imageUrls = normalizedImages.map(img => new URL(img.url, 'https://theevaraalifestyle.com/').toString());
      const image = imageUrls[0] || 'https://theevaraalifestyle.com/assets/images/evaraa/hero-cover2.png';
      const description = item.description + ' Explore ' + item.title +
        ' Eau De Parfum by THE EVARAA. Available in ' +
        item.sizes.map(size => size.label).join(' and ') + ' sizes.';
      const offers = item.sizes.map(size => ({
        '@type': 'Offer',
        priceCurrency: 'INR',
        price: size.price,
        url
      }));

      this.seo.updatePage({
        title: item.title + ' Eau De Parfum | THE EVARAA',
        description,
        url,
        image,
        type: 'product',
        structuredData: {
          '@context': 'https://schema.org',
          '@type': 'Product',
          name: item.title + ' ' + item.subtitle,
          description: item.description,
          image: imageUrls.length ? imageUrls : [image],
          sku: item.idBase,
          category: item.dataName + ' Eau De Parfum',
          brand: { '@type': 'Brand', name: 'THE EVARAA' },
          offers
        }
      });
    } catch (error) {
      console.error('Unable to load product SEO page:', error);
      this.setNotFoundSeo();
    } finally {
      this.loading = false;
    }
  }

  private setNotFoundSeo(): void {
    this.seo.updatePage({
      title: 'Fragrance Not Found | THE EVARAA',
      description: 'The requested fragrance could not be found. Explore the THE EVARAA Eau De Parfum collection.',
      url: 'https://theevaraalifestyle.com/products',
      robots: 'noindex, follow'
    });
  }
}
