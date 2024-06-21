import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { IonicModule } from '@ionic/angular';

import { CambiosDevolucionesPageRoutingModule } from './cambios-devoluciones-routing.module';

import { CambiosDevolucionesPage } from './cambios-devoluciones.page';

@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    IonicModule,
    CambiosDevolucionesPageRoutingModule
  ],
  declarations: [CambiosDevolucionesPage]
})
export class CambiosDevolucionesPageModule {}
