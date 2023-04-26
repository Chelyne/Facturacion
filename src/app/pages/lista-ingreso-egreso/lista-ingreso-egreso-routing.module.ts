import { NgModule } from '@angular/core';
import { Routes, RouterModule } from '@angular/router';

import { ListaIngresoEgresoPage } from './lista-ingreso-egreso.page';

const routes: Routes = [
  {
    path: '',
    component: ListaIngresoEgresoPage
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class ListaIngresoEgresoPageRoutingModule {}
