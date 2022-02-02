import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';

import { IonicModule } from '@ionic/angular';

import { ConsultaMedicaPageRoutingModule } from './consulta-medica-routing.module';

import { ConsultaMedicaPage } from './consulta-medica.page';
import { PipesModule } from 'src/app/pipes/pipes.module';
import { ComponentesModule } from 'src/app/components/componentes.module';

@NgModule({
  imports: [
    PipesModule,
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    IonicModule,
    ConsultaMedicaPageRoutingModule,
    ComponentesModule
  ],
  declarations: [ConsultaMedicaPage]
})
export class ConsultaMedicaPageModule {}
