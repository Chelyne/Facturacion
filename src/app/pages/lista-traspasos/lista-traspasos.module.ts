import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { IonicModule } from '@ionic/angular';

import { ListaTraspasosPageRoutingModule } from './lista-traspasos-routing.module';

import { ListaTraspasosPage } from './lista-traspasos.page';

@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    IonicModule,
    ListaTraspasosPageRoutingModule
  ],
  declarations: [ListaTraspasosPage]
})
export class ListaTraspasosPageModule {}
