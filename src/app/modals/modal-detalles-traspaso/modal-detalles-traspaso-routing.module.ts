import { NgModule } from '@angular/core';
import { Routes, RouterModule } from '@angular/router';

import { ModalDetallesTraspasoPage } from './modal-detalles-traspaso.page';

const routes: Routes = [
  {
    path: '',
    component: ModalDetallesTraspasoPage
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class ModalDetallesTraspasoPageRoutingModule {}
