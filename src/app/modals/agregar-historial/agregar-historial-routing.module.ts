import { NgModule } from '@angular/core';
import { Routes, RouterModule } from '@angular/router';

import { AgregarHistorialPage } from './agregar-historial.page';

const routes: Routes = [
  {
    path: '',
    component: AgregarHistorialPage
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class AgregarHistorialPageRoutingModule {}
