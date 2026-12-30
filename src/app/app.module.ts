import { NgModule } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { BrowserModule } from '@angular/platform-browser';

import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';
import { NavbarComponent } from './navbar/navbar.component';
import { WhatsappComponent } from './whatsapp/whatsapp.component';
import { ContentComponent } from './content/content.component';
import { NewContentComponent } from './new-content/new-content.component';
import { ProductsComponent } from './products/products.component';
import { FooterComponent } from './footer/footer.component';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { ReviewListComponent } from './review-list/review-list.component';
import { CartComponent } from './cart/cart.component';
import { QRCodeModule } from 'angularx-qrcode';
import { ProductCardComponent } from './products/product-card/product-card.component';
import { ProductDetailModalComponent } from './products/product-detail-modal/product-detail-modal.component';
import { ProductSeoPageComponent } from './products/product-seo-page.component';
import { ToastComponent } from './toast/toast.component';

@NgModule({
  declarations: [
    AppComponent,
    NavbarComponent,
    WhatsappComponent,
    ContentComponent,
    NewContentComponent,
    ProductsComponent,
    FooterComponent,
    ReviewListComponent,
    CartComponent,
    ProductCardComponent,
    ProductDetailModalComponent,
    ProductSeoPageComponent,
    ToastComponent
  ],
  imports: [
    BrowserModule,
    FormsModule,
    AppRoutingModule,
    FontAwesomeModule,
    QRCodeModule
  ],
  providers: [],
  bootstrap: [AppComponent]
})
export class AppModule { }
