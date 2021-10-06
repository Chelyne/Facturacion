import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';

import { IonicModule } from '@ionic/angular';

import { GenerarComprobantePageRoutingModule } from './generar-comprobante-routing.module';

import { GenerarComprobantePage } from './generar-comprobante.page';

@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    IonicModule,
    GenerarComprobantePageRoutingModule
  ],
  declarations: [GenerarComprobantePage]
})
export class GenerarComprobantePageModule {}
