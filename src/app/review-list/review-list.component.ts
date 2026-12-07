import { Component } from '@angular/core';
import { faStar,faAnchor } from '@fortawesome/free-solid-svg-icons';
@Component({
  selector: 'app-review-list',
  templateUrl: './review-list.component.html',
  styleUrls: ['./review-list.component.css']
})
export class ReviewListComponent {
  star=faStar;
  generateRange(length: number): number[] {
    return Array.from({ length }, (_, i) => i + 1);
  }
  reviewList:review[]=[
    {
      name:'Rhea',
      review:'Noir has become my signature evening fragrance! The leather, saffron, and warm amber dry-down lasts effortlessly all night and feels truly luxurious.',
      rating:5
    },
    {
      name:'Aarav',
      review:'Breeze is crisp, refreshing, and perfect for humid Mumbai days. Love the clean marine opening and smooth sandalwood finish.',
      rating:5
    },
    {
      name:'Dr. Ananya',
      review:'Ordered the Combo Set 02 (Noir, Breeze, Aura) for gifting and kept one for myself. Gorgeous packaging and balanced European oils that hold their aura.',
      rating:5
    },
    {
      name:'Devansh',
      review:'Icon and Wanted punch far above their price point. Smooth cedar, bourbon vanilla, and warm spices without being overpowering.',
      rating:5
    }
  ]

}

class review{
  name:string | undefined;
  review:string|undefined;
  rating:number=0;
}