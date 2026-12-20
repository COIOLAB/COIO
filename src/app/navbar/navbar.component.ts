import { Component, ElementRef, ViewChild } from '@angular/core';
import { CartService } from '../services/cart.service';

@Component({
  selector: 'app-navbar',
  templateUrl: './navbar.component.html',
  styleUrls: ['./navbar.component.css']
})
export class NavbarComponent {
  @ViewChild('navbarCollapse') navbarCollapse?: ElementRef<HTMLElement>;
  readonly cartCount$ = this.cartService.totalCount$;

  constructor(private readonly cartService: CartService) {}

  closeMenu(): void {
    this.navbarCollapse?.nativeElement.classList.remove('show');
  }

  openCart(): void {
    this.closeMenu();
    this.cartService.openCart();
  }

  ScrollToBottom(){
    this.closeMenu();
    window.scrollTo({
      top: document.body.scrollHeight,
      behavior: 'smooth' // Optional: Smooth scrolling animation
    });
  }
}
