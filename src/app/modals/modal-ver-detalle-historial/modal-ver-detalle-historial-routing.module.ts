import { NgModule } from '@angular/core';
import { Routes, RouterModule } from '@angular/router';

import { ModalVerDetalleHistorialPage } from './modal-ver-detalle-historial.page';

const routes: Routes = [
  {
    path: '',
    component: ModalVerDetalleHistorialPage
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class ModalVerDetalleHistorialPageRoutingModule {}
