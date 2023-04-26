import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { IonicModule } from '@ionic/angular';

import { ListaIngresoEgresoPageRoutingModule } from './lista-ingreso-egreso-routing.module';

import { ListaIngresoEgresoPage } from './lista-ingreso-egreso.page';

@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    IonicModule,
    ListaIngresoEgresoPageRoutingModule
  ],
  declarations: [ListaIngresoEgresoPage]
})
export class ListaIngresoEgresoPageModule {}
