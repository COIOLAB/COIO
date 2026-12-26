import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Subscription } from 'rxjs';
import { CatalogItem } from '../config/accord.utils';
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
            <img *ngIf="item.images?.length"
              class="img-fluid rounded product-seo-image"
              [src]="item.images[0]" [alt]="item.title + ' ' + item.subtitle + ' by THE EVARAA'"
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
              <dt>Top notes</dt><dd>{{ item.notes?.top }}</dd>
              <dt>Heart notes</dt><dd>{{ item.notes?.middle }}</dd>
              <dt>Base notes</dt><dd>{{ item.notes?.base }}</dd>
            </dl>
            <h2 class="h5 mt-4">Key accords</h2>
            <p>{{ (item.accords || []).join(', ') }}</p>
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
      const validSizes = (item?.sizes || []).filter(size =>
        typeof size.price === 'number' && Number.isFinite(size.price) && size.price > 0 && !!size.label
      );
      if (!item || !item.title || !item.description || !validSizes.length || !item.idBase) {
        this.setNotFoundSeo('https://theevaraalifestyle.com/products/' + encodeURIComponent(slug));
        return;
      }

      this.product = { ...item, sizes: validSizes };
      const url = 'https://theevaraalifestyle.com/products/' + encodeURIComponent(slug);
      const images = (item.images || [])
        .filter((image): image is string => typeof image === 'string' && image.trim().length > 0)
        .map(image => new URL(image, 'https://theevaraalifestyle.com/').toString());
      const image = images[0];
      const description = item.description + ' Explore ' + item.title +
        ' Eau De Parfum by THE EVARAA. Available in ' +
        validSizes.map(size => size.label).join(' and ') + ' sizes.';
      const prices = validSizes.map(size => size.price);
      const productData: Record<string, unknown> = {
        '@type': 'Product',
        name: [item.title, item.subtitle].filter(Boolean).join(' '),
        description: item.description,
        sku: item.idBase,
        category: item.dataName + ' Eau De Parfum',
        brand: { '@type': 'Brand', name: 'THE EVARAA' },
        mainEntityOfPage: { '@type': 'WebPage', '@id': url },
        offers: {
          '@type': 'AggregateOffer',
          priceCurrency: 'INR',
          lowPrice: Math.min(...prices),
          highPrice: Math.max(...prices),
          offerCount: validSizes.length,
          url
        }
      };
      if (images.length) {
        productData['image'] = images;
      }

      this.seo.updatePage({
        title: item.title + ' Eau De Parfum | THE EVARAA',
        description,
        url,
        image,
        imageAlt: item.title + ' ' + item.subtitle + ' Eau De Parfum by THE EVARAA',
        type: 'product',
        structuredData: {
          '@context': 'https://schema.org',
          '@graph': [
            productData,
            {
              '@type': 'BreadcrumbList',
              itemListElement: [
                { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://theevaraalifestyle.com/' },
                { '@type': 'ListItem', position: 2, name: 'Fragrances', item: 'https://theevaraalifestyle.com/products' },
                { '@type': 'ListItem', position: 3, name: item.title, item: url }
              ]
            }
          ]
        }
      });
    } catch (error) {
      console.error('Unable to load product SEO page:', error);
      this.setNotFoundSeo('https://theevaraalifestyle.com/products/' + encodeURIComponent(slug));
    } finally {
      this.loading = false;
    }
  }

  private setNotFoundSeo(url = 'https://theevaraalifestyle.com/products'): void {
    this.seo.updatePage({
      title: 'Fragrance Not Found | THE EVARAA',
      description: 'The requested fragrance could not be found. Explore the THE EVARAA Eau De Parfum collection.',
      url,
      robots: 'noindex, follow'
    });
  }
}
