import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { IonicModule } from '@ionic/angular';

import { ListaMisTraspasosPageRoutingModule } from './lista-mis-traspasos-routing.module';

import { ListaMisTraspasosPage } from './lista-mis-traspasos.page';

@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    IonicModule,
    ListaMisTraspasosPageRoutingModule
  ],
  declarations: [ListaMisTraspasosPage]
})
export class ListaMisTraspasosPageModule {}
