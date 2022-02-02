import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';

import { IonicModule } from '@ionic/angular';

import { PuntoVentaPageRoutingModule } from './punto-venta-routing.module';

import { PuntoVentaPage } from './punto-venta.page';
import { PipesModule } from '../../pipes/pipes.module';
import { NgxQRCodeModule } from '@techiediaries/ngx-qrcode';
import { ModalReservaFiadoPage } from '../../modals/modal-reserva-fiado/modal-reserva-fiado.page';
import { ComponentesModule } from 'src/app/components/componentes.module';

@NgModule({
  imports: [
    PipesModule,
    CommonModule,
    FormsModule,
    IonicModule,
    PuntoVentaPageRoutingModule,
    NgxQRCodeModule,
    ReactiveFormsModule,
    ComponentesModule
  ],
  declarations: [PuntoVentaPage, ModalReservaFiadoPage],
})
export class PuntoVentaPageModule {}
