import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { IonicModule } from '@ionic/angular';

import { ModalDetallesTraspasoPageRoutingModule } from './modal-detalles-traspaso-routing.module';

import { ModalDetallesTraspasoPage } from './modal-detalles-traspaso.page';

@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    IonicModule,
    ModalDetallesTraspasoPageRoutingModule
  ],
  declarations: [ModalDetallesTraspasoPage]
})
export class ModalDetallesTraspasoPageModule {}
