import { Component, Input, OnInit } from '@angular/core';
import { PopoverController } from '@ionic/angular';
import { ProductoInterface, VariantesInterface } from 'src/app/models/ProductoInterface';

@Component({
  selector: 'app-popover-variantes',
  templateUrl: './popover-variantes.component.html',
  styleUrls: ['./popover-variantes.component.scss'],
})
export class PopoverVariantesComponent implements OnInit {
  @Input() producto: ProductoInterface;

  constructor(private popoverCtrl: PopoverController) { }

  ngOnInit() {
    console.log('producto')
  }

  seleccionVariante(varianteSelect: VariantesInterface) {
    console.log('VARIANTE SELECCIONADA EN POPOVER', varianteSelect);
    const varianteValidada: VariantesInterface = {
      medida: varianteSelect.medida,
      factor: parseFloat(`${varianteSelect.factor}`) || 1,
      precio: parseFloat(`${varianteSelect.precio}`) || 0
    };
    console.log('VARIANTE SELECCIONADA EN POPOVER', varianteValidada);


    this.popoverCtrl.dismiss({
      variante: varianteValidada
    });
  }
}
