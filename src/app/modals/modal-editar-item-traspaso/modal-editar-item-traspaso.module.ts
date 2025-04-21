import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';

import { IonicModule } from '@ionic/angular';

import { ModalEditarItemTraspasoPageRoutingModule } from './modal-editar-item-traspaso-routing.module';

import { ModalEditarItemTraspasoPage } from './modal-editar-item-traspaso.page';

@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    IonicModule,
    ModalEditarItemTraspasoPageRoutingModule,
    ReactiveFormsModule
  ],
  declarations: [ModalEditarItemTraspasoPage]
})
export class ModalEditarItemTraspasoPageModule {}
