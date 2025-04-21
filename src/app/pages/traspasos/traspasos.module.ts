import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';

import { IonicModule } from '@ionic/angular';

import { TraspasosPageRoutingModule } from './traspasos-routing.module';

import { TraspasosPage } from './traspasos.page';

@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    IonicModule,
    TraspasosPageRoutingModule,
    ReactiveFormsModule
  ],
  declarations: [TraspasosPage]
})
export class TraspasosPageModule {}
