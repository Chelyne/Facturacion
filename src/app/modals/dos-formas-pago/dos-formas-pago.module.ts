import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';

import { IonicModule } from '@ionic/angular';

import { DosFormasPagoPageRoutingModule } from './dos-formas-pago-routing.module';

import { DosFormasPagoPage } from './dos-formas-pago.page';

@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    IonicModule,
    ReactiveFormsModule,
    DosFormasPagoPageRoutingModule
  ],
  declarations: [DosFormasPagoPage]
})
export class DosFormasPagoPageModule {}
