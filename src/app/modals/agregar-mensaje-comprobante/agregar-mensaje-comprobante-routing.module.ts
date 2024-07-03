import { NgModule } from '@angular/core';
import { Routes, RouterModule } from '@angular/router';

import { AgregarMensajeComprobantePage } from './agregar-mensaje-comprobante.page';

const routes: Routes = [
  {
    path: '',
    component: AgregarMensajeComprobantePage
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class AgregarMensajeComprobantePageRoutingModule {}
