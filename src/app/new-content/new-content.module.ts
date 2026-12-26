import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Routes } from '@angular/router';
import { NewContentComponent } from './new-content.component';

const routes: Routes = [{ path: '', component: NewContentComponent }];

@NgModule({
  declarations: [NewContentComponent],
  imports: [CommonModule, RouterModule.forChild(routes)]
})
export class NewContentModule { }
