import { DOCUMENT } from '@angular/common';
import { Injectable, Inject, Renderer2, RendererFactory2 } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';

export interface SeoPageData {
  title: string;
  description: string;
  url: string;
  image?: string;
  imageAlt?: string;
  type?: string;
  robots?: string;
  structuredData?: Record<string, unknown>;
}

@Injectable({ providedIn: 'root' })
export class SeoService {
  private readonly renderer: Renderer2;
  private readonly canonicalLink: HTMLLinkElement;

  constructor(
    private readonly title: Title,
    private readonly meta: Meta,
    rendererFactory: RendererFactory2,
    @Inject(DOCUMENT) private readonly document: Document
  ) {
    this.renderer = rendererFactory.createRenderer(null, null);
    let canonical = this.document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = this.renderer.createElement('link') as HTMLLinkElement;
      canonical.rel = 'canonical';
      this.renderer.appendChild(this.document.head, canonical);
    }
    this.canonicalLink = canonical;
  }

  updatePage(data: SeoPageData): void {
    const description = data.description.trim().replace(/\\s+/g, ' ').slice(0, 160);
    this.title.setTitle(data.title);
    this.meta.updateTag({ name: 'description', content: description });
    this.meta.updateTag({ name: 'robots', content: data.robots || 'index, follow, max-image-preview:large' });
    this.meta.updateTag({ property: 'og:type', content: data.type || 'website' });
    this.meta.updateTag({ property: 'og:site_name', content: 'THE EVARAA' });
    this.meta.updateTag({ property: 'og:title', content: data.title });
    this.meta.updateTag({ property: 'og:description', content: description });
    this.meta.updateTag({ property: 'og:url', content: data.url });
    this.meta.updateTag({ property: 'og:locale', content: 'en_IN' });
    this.meta.updateTag({ name: 'twitter:card', content: data.image ? 'summary_large_image' : 'summary' });
    this.meta.updateTag({ name: 'twitter:title', content: data.title });
    this.meta.updateTag({ name: 'twitter:description', content: description });

    if (data.image) {
      this.meta.updateTag({ property: 'og:image', content: data.image });
      this.meta.updateTag({ property: 'og:image:alt', content: data.imageAlt || data.title });
      this.meta.updateTag({ name: 'twitter:image', content: data.image });
      this.meta.updateTag({ name: 'twitter:image:alt', content: data.imageAlt || data.title });
    } else {
      this.meta.removeTag('property="og:image"');
      this.meta.removeTag('property="og:image:alt"');
      this.meta.removeTag('name="twitter:image"');
      this.meta.removeTag('name="twitter:image:alt"');
    }

    this.canonicalLink.href = data.url;
    this.setStructuredData(data.structuredData);
  }

  setStructuredData(value?: Record<string, unknown>): void {
    const existing = this.document.getElementById('evaraa-seo-jsonld');
    if (existing?.parentNode) {
      this.renderer.removeChild(this.document.head, existing);
    }
    if (!value) {
      return;
    }

    const script = this.renderer.createElement('script') as HTMLScriptElement;
    script.id = 'evaraa-seo-jsonld';
    script.type = 'application/ld+json';
    // Escape HTML-significant characters so catalog text cannot terminate the script element.
    script.text = JSON.stringify(value)
      .replace(/</g, '\\u003c')
      .replace(/>/g, '\\u003e')
      .replace(/&/g, '\\u0026');
    this.renderer.appendChild(this.document.head, script);
  }
}
