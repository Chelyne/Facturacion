import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { PopoverVariantesComponent } from './popover-variantes/popover-variantes.component';
import { ProductoVentaComponent } from 'src/app/components/producto-venta/producto-venta.component';
import { PoppoverClientesComponent } from './poppover-clientes/poppover-clientes.component';
import { PipesModule } from '../pipes/pipes.module';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { IonicModule } from '@ionic/angular';
import { PopoverWhatsappComponent } from './popover-whatsapp/popover-whatsapp.component';



@NgModule({
  imports: [CommonModule, PipesModule, FormsModule, ReactiveFormsModule, IonicModule],
  declarations: [PopoverVariantesComponent, ProductoVentaComponent, PoppoverClientesComponent, PopoverWhatsappComponent],
  exports: [
    PopoverVariantesComponent, ProductoVentaComponent, PoppoverClientesComponent, PopoverWhatsappComponent
  ]
})
export class ComponentesModule { }
