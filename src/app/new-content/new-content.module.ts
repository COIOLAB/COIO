import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { RouterModule, Routes } from '@angular/router';
import { NewContentComponent } from './new-content.component';
import { ReviewListComponent } from '../review-list/review-list.component';

const routes: Routes = [{ path: '', component: NewContentComponent }];

@NgModule({
  declarations: [NewContentComponent, ReviewListComponent],
  imports: [CommonModule, FontAwesomeModule, RouterModule.forChild(routes)]
})
export class NewContentModule { }
