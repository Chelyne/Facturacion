import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { IonicModule } from '@ionic/angular';

import { AgregarHistorialPageRoutingModule } from './agregar-historial-routing.module';

import { AgregarHistorialPage } from './agregar-historial.page';

@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    IonicModule,
    AgregarHistorialPageRoutingModule
  ],
  declarations: [AgregarHistorialPage]
})
export class AgregarHistorialPageModule {}
