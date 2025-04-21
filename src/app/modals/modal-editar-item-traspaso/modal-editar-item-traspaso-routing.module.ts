import { NgModule } from '@angular/core';
import { Routes, RouterModule } from '@angular/router';

import { ModalEditarItemTraspasoPage } from './modal-editar-item-traspaso.page';

const routes: Routes = [
  {
    path: '',
    component: ModalEditarItemTraspasoPage
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class ModalEditarItemTraspasoPageRoutingModule {}
