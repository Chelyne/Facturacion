import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';

import { IonicModule } from '@ionic/angular';

import { AgregarMensajeComprobantePageRoutingModule } from './agregar-mensaje-comprobante-routing.module';

import { AgregarMensajeComprobantePage } from './agregar-mensaje-comprobante.page';

@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    IonicModule,
    AgregarMensajeComprobantePageRoutingModule
  ],
  declarations: [AgregarMensajeComprobantePage]
})
export class AgregarMensajeComprobantePageModule {}
