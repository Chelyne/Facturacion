import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';

import { IonicModule } from '@ionic/angular';

import { ModalReservaFiadoPageRoutingModule } from './modal-reserva-fiado-routing.module';

import { ModalReservaFiadoPage } from './modal-reserva-fiado.page';

@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    IonicModule,    
    //ReactiveFormsModule,
    ModalReservaFiadoPageRoutingModule
  ],
  declarations: [ModalReservaFiadoPage]
})
export class ModalReservaFiadoPageModule {}
