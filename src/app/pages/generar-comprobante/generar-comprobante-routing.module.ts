import { NgModule } from '@angular/core';
import { Routes, RouterModule } from '@angular/router';

import { GenerarComprobantePage } from './generar-comprobante.page';

const routes: Routes = [
  {
    path: '',
    component: GenerarComprobantePage
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class GenerarComprobantePageRoutingModule {}
