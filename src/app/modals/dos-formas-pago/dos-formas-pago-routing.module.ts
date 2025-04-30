import { NgModule } from '@angular/core';
import { Routes, RouterModule } from '@angular/router';

import { DosFormasPagoPage } from './dos-formas-pago.page';

const routes: Routes = [
  {
    path: '',
    component: DosFormasPagoPage
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class DosFormasPagoPageRoutingModule {}
