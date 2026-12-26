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
      description: 'Shop THE EVARAA Eau De Parfum in India. Explore fresh, floral and woody fragrances made with premium European fragrance oils and blended in Mumbai.',
      url: 'https://theevaraalifestyle.com/',
      image: 'https://theevaraalifestyle.com/assets/images/evaraa/hero-cover2.png',
      imageAlt: 'THE EVARAA luxury Eau De Parfum fragrance collection',
      structuredData: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'Organization',
            name: 'THE EVARAA',
            url: 'https://theevaraalifestyle.com/',
            logo: 'https://theevaraalifestyle.com/assets/images/evaraa/logo.png',
            description: 'Eau De Parfum fragrances and lifestyle gifting, blended and packaged in Mumbai, India.'
          },
          {
            '@type': 'WebSite',
            name: 'THE EVARAA',
            url: 'https://theevaraalifestyle.com/'
          }
        ]
      }
    });
  }

  setFilter(filter: string): void {
    sessionStorage.setItem('filter', filter);
    this.router.navigate(['/products']);
  }
}
