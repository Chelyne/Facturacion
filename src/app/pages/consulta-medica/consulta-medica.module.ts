import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';

import { IonicModule } from '@ionic/angular';

import { ConsultaMedicaPageRoutingModule } from './consulta-medica-routing.module';

import { ConsultaMedicaPage } from './consulta-medica.page';
import { ProductoVentaComponent } from 'src/app/components/producto-venta/producto-venta.component';
import { PoppoverClientesComponent } from 'src/app/components/poppover-clientes/poppover-clientes.component';
import { PopoverVariantesComponent } from 'src/app/components/popover-variantes/popover-variantes.component';
import { PipesModule } from 'src/app/pipes/pipes.module';

@NgModule({
  imports: [
    PipesModule,
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    IonicModule,
    ConsultaMedicaPageRoutingModule
  ],
  declarations: [ConsultaMedicaPage, ProductoVentaComponent, PoppoverClientesComponent, PopoverVariantesComponent]
})
export class ConsultaMedicaPageModule {}
