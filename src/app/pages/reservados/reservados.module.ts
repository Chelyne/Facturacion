import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { IonicModule } from '@ionic/angular';

import { ReservadosPageRoutingModule } from './reservados-routing.module';

import { ReservadosPage } from './reservados.page';
import { ModalReservaFiadoPage } from '../../modals/modal-reserva-fiado/modal-reserva-fiado.page';

@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    IonicModule,
    ReservadosPageRoutingModule
  ],
  declarations: [ReservadosPage, ModalReservaFiadoPage]
})
export class ReservadosPageModule {}
