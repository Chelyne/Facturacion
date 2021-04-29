import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { IonicModule } from '@ionic/angular';

import { FiadosPageRoutingModule } from './fiados-routing.module';

import { FiadosPage } from './fiados.page';

@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    IonicModule,
    FiadosPageRoutingModule
  ],
  declarations: [FiadosPage]
})
export class FiadosPageModule {}
