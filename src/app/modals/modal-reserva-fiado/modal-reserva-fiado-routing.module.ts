import { NgModule } from '@angular/core';
import { Routes, RouterModule } from '@angular/router';

import { ModalReservaFiadoPage } from './modal-reserva-fiado.page';

const routes: Routes = [
  {
    path: '',
    component: ModalReservaFiadoPage
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class ModalReservaFiadoPageRoutingModule {}
