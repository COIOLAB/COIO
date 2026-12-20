import { Component, OnInit } from '@angular/core';
import { faStar, faAnchor } from '@fortawesome/free-solid-svg-icons';
import { FirebaseService } from '../services/firebase.service';

export interface Review {
  name: string;
  review: string;
  rating: number;
  approved?: boolean;
}

@Component({
  selector: 'app-review-list',
  templateUrl: './review-list.component.html',
  styleUrls: ['./review-list.component.css']
})
export class ReviewListComponent implements OnInit {
  star = faStar;
  reviewList: Review[] = [
    {
      name: 'Rhea',
      review: 'Noir has become my signature evening fragrance! The leather, saffron, and warm amber dry-down lasts effortlessly all night and feels truly luxurious.',
      rating: 5
    },
    {
      name: 'Aarav',
      review: 'Breeze is crisp, refreshing, and perfect for humid Mumbai days. Love the clean marine opening and smooth sandalwood finish.',
      rating: 5
    },
    {
      name: 'Dr. Ananya',
      review: 'Ordered the Combo Set 02 (Noir, Breeze, Aura) for gifting and kept one for myself. Gorgeous packaging and balanced European oils that hold their aura.',
      rating: 5
    },
    {
      name: 'Devansh',
      review: 'Icon and Wanted punch far above their price point. Smooth cedar, bourbon vanilla, and warm spices without being overpowering.',
      rating: 5
    }
  ];

  constructor(private readonly firebaseService: FirebaseService) {}

  ngOnInit(): void {
    this.loadFirebaseReviews();
  }

  generateRange(length: number): number[] {
    const safeLength = Math.max(0, Math.min(5, Math.floor(length || 0)));
    return Array.from({ length: safeLength }, (_, i) => i + 1);
  }

  private async loadFirebaseReviews(): Promise<void> {
    try {
      const remoteReviews = await this.firebaseService.getCollection<Review>('reviews');
      const approvedReviews = remoteReviews.filter(
        item => item.approved === true &&
          typeof item.name === 'string' &&
          typeof item.review === 'string' &&
          Number.isFinite(item.rating)
      );
      if (approvedReviews.length) {
        this.reviewList = approvedReviews.map(item => ({
          name: item.name,
          review: item.review,
          rating: Math.max(0, Math.min(5, Math.floor(item.rating)))
        }));
      }
    } catch (error) {
      // Keep bundled testimonials visible if Firestore is unavailable.
      console.warn('Firebase reviews unavailable; using local reviews.', error);
    }
  }
}
