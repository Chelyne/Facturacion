import { NgModule } from '@angular/core';
import { Routes, RouterModule } from '@angular/router';

import { ModalMultifocalPage } from './modal-multifocal.page';

const routes: Routes = [
  {
    path: '',
    component: ModalMultifocalPage
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class ModalMultifocalPageRoutingModule {}
