import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { IonicModule } from '@ionic/angular';

import { ModalVerDetalleHistorialPageRoutingModule } from './modal-ver-detalle-historial-routing.module';

import { ModalVerDetalleHistorialPage } from './modal-ver-detalle-historial.page';

@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    IonicModule,
    ModalVerDetalleHistorialPageRoutingModule
  ],
  declarations: [ModalVerDetalleHistorialPage]
})
export class ModalVerDetalleHistorialPageModule {}
