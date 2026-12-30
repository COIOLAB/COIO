import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { SeoService } from '../services/seo.service';

@Component({
  selector: 'app-new-content',
  templateUrl: './new-content.component.html',
  styleUrls: ['./new-content.component.css']
})
export class NewContentComponent implements OnInit {
  constructor(private readonly router: Router, private readonly seo: SeoService) {}

  ngOnInit(): void {
    this.seo.updatePage({
      title: 'THE EVARAA | Luxury Eau De Parfum & Fragrances in India',
      description: 'Discover THE EVARAA Eau De Parfum: fresh, floral and woody fragrances crafted with premium European fragrance oils and blended in Mumbai. Explore signature scents and gift sets.',
      url: 'https://theevaraalifestyle.com/',
      image: 'https://theevaraalifestyle.com/assets/images/evaraa/hero-cover2.png',
      structuredData: {
        '@context': 'https://schema.org',
        '@type': 'Organization',
        name: 'THE EVARAA',
        url: 'https://theevaraalifestyle.com/',
        logo: 'https://theevaraalifestyle.com/assets/images/evaraa/logo.png',
        description: 'Eau De Parfum fragrances and lifestyle gifting, blended and packaged in Mumbai, India.'
      }
    });
  }

  setFilter(filter: string): void {
    sessionStorage.setItem('filter', filter);
    this.router.navigate(['/products']);
  }
}
