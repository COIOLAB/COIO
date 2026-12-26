import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';

const routes: Routes = [
  {
    path: 'Products',
    loadChildren: () => import('./products/products.module').then(module => module.ProductsModule)
  },
  {
    path: '',
    loadChildren: () => import('./new-content/new-content.module').then(module => module.NewContentModule)
  },
  { path: '**', redirectTo: '' }
];

@NgModule({
  imports: [RouterModule.forRoot(routes, { scrollPositionRestoration: 'enabled' })],
  exports: [RouterModule]
})
export class AppRoutingModule { }
