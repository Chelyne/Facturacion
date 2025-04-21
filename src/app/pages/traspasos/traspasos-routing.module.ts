import { NgModule } from '@angular/core';
import { Routes, RouterModule } from '@angular/router';

import { TraspasosPage } from './traspasos.page';

const routes: Routes = [
  {
    path: '',
    component: TraspasosPage
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class TraspasosPageRoutingModule {}
