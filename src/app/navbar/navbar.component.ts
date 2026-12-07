import { Component } from '@angular/core';
import { CartService } from '../services/cart.service';

@Component({
  selector: 'app-navbar',
  templateUrl: './navbar.component.html',
  styleUrls: ['./navbar.component.css']
})
export class NavbarComponent {
  readonly cartCount$ = this.cartService.totalCount$;

  constructor(private readonly cartService: CartService) {}

  openCart(): void {
    this.cartService.openCart();
  }

  ScrollToBottom(){
    window.scrollTo({
      top: document.body.scrollHeight,
      behavior: 'smooth' // Optional: Smooth scrolling animation
    });
  }
}
