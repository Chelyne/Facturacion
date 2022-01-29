import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { IonicModule } from '@ionic/angular';

import { ModalMultifocalPageRoutingModule } from './modal-multifocal-routing.module';

import { ModalMultifocalPage } from './modal-multifocal.page';

@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    IonicModule,
    ModalMultifocalPageRoutingModule
  ],
  declarations: [ModalMultifocalPage]
})
export class ModalMultifocalPageModule {}
