import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';

const productsRoute = () => import('./products/products.module').then(module => module.ProductsModule);
const homeRoute = () => import('./new-content/new-content.module').then(module => module.NewContentModule);

const routes: Routes = [
  { path: 'products', loadChildren: productsRoute },
  // Keep legacy capitalized links working while using a normalized URL.
  { path: 'Products', redirectTo: 'products', pathMatch: 'full' },
  { path: '', loadChildren: homeRoute },
  { path: '**', redirectTo: '' }
];

@NgModule({
  imports: [RouterModule.forRoot(routes, { scrollPositionRestoration: 'enabled' })],
  exports: [RouterModule]
})
export class AppRoutingModule { }
