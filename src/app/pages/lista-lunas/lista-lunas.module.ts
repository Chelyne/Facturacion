import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { IonicModule } from '@ionic/angular';

import { ListaLunasPageRoutingModule } from './lista-lunas-routing.module';

import { ListaLunasPage } from './lista-lunas.page';

@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    IonicModule,
    ListaLunasPageRoutingModule
  ],
  declarations: [ListaLunasPage]
})
export class ListaLunasPageModule {}
