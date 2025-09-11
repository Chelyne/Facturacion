import { NgModule } from '@angular/core';
import { Routes, RouterModule } from '@angular/router';

import { ListaLunasPage } from './lista-lunas.page';

const routes: Routes = [
  {
    path: '',
    component: ListaLunasPage
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class ListaLunasPageRoutingModule {}
