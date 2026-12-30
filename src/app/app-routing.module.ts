import { NgModule } from '@angular/core';
import { PreloadAllModules, RouterModule, Routes } from '@angular/router';
import { ProductsComponent } from './products/products.component';
import { NewContentComponent } from './new-content/new-content.component';
import { ProductSeoPageComponent } from './products/product-seo-page.component';

const routes: Routes = [
  { path: 'products/:slug', component: ProductSeoPageComponent },
  { path: 'products', component: ProductsComponent },
  { path: 'Products', redirectTo: 'products', pathMatch: 'full' },
  { path: '', component: NewContentComponent },
  { path: '**', redirectTo: '' }
];

@NgModule({
  imports: [RouterModule.forRoot(routes, { preloadingStrategy: PreloadAllModules, scrollPositionRestoration: 'enabled' })],
  exports: [RouterModule]
})
export class AppRoutingModule { }
