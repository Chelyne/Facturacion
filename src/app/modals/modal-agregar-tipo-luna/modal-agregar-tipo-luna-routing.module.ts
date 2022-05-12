import { NgModule } from '@angular/core';
import { Routes, RouterModule } from '@angular/router';

import { ModalAgregarTipoLunaPage } from './modal-agregar-tipo-luna.page';

const routes: Routes = [
  {
    path: '',
    component: ModalAgregarTipoLunaPage
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class ModalAgregarTipoLunaPageRoutingModule {}
