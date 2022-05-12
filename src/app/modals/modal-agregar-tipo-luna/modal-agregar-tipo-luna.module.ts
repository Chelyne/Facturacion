import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';

import { IonicModule } from '@ionic/angular';

import { ModalAgregarTipoLunaPageRoutingModule } from './modal-agregar-tipo-luna-routing.module';

import { ModalAgregarTipoLunaPage } from './modal-agregar-tipo-luna.page';

@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    IonicModule,
    ModalAgregarTipoLunaPageRoutingModule
  ],
  declarations: [ModalAgregarTipoLunaPage]
})
export class ModalAgregarTipoLunaPageModule {}
