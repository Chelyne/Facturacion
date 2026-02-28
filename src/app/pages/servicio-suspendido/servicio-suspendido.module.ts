import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { IonicModule } from '@ionic/angular';

import { ServicioSuspendidoPageRoutingModule } from './servicio-suspendido-routing.module';

import { ServicioSuspendidoPage } from './servicio-suspendido.page';

@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    IonicModule,
    ServicioSuspendidoPageRoutingModule
  ],
  declarations: [ServicioSuspendidoPage]
})
export class ServicioSuspendidoPageModule {}
