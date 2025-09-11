import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { IonicModule } from '@ionic/angular';

import { VerQrYapePageRoutingModule } from './ver-qr-yape-routing.module';

import { VerQrYapePage } from './ver-qr-yape.page';

@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    IonicModule,
    VerQrYapePageRoutingModule
  ],
  declarations: [VerQrYapePage]
})
export class VerQrYapePageModule {}
