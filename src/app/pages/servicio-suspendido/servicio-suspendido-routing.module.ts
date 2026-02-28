import { NgModule } from '@angular/core';
import { Routes, RouterModule } from '@angular/router';

import { ServicioSuspendidoPage } from './servicio-suspendido.page';

const routes: Routes = [
  {
    path: '',
    component: ServicioSuspendidoPage
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class ServicioSuspendidoPageRoutingModule {}
