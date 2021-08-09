import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { IonicModule } from '@ionic/angular';

import { GenerarNotaPedidoPageRoutingModule } from './generar-nota-pedido-routing.module';

import { GenerarNotaPedidoPage } from './generar-nota-pedido.page';

@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    IonicModule,
    GenerarNotaPedidoPageRoutingModule
  ],
  declarations: [GenerarNotaPedidoPage]
})
export class GenerarNotaPedidoPageModule {}
