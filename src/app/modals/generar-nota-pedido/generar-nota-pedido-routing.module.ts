import { NgModule } from '@angular/core';
import { Routes, RouterModule } from '@angular/router';

import { GenerarNotaPedidoPage } from './generar-nota-pedido.page';

const routes: Routes = [
  {
    path: '',
    component: GenerarNotaPedidoPage
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class GenerarNotaPedidoPageRoutingModule {}
