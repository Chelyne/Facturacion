import { Component, OnInit, Input } from '@angular/core';
import { PopoverController } from '@ionic/angular';
import * as moment from 'moment';

@Component({
  selector: 'app-popover-meses',
  templateUrl: './popover-meses.component.html',
  styleUrls: ['./popover-meses.component.scss'],
})
export class PopoverMesesComponent implements OnInit {
  @Input() mes;
  mesActual;
  anioActual;
  meses = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
  mesesMostrar = [];
  constructor(private popoverController: PopoverController) { }

  ngOnInit() {
    console.log(this.mes);
    this.mesActual = moment().month();
    this.anioActual = moment().year();
    for (let index = 0; index <= this.mesActual; index++) {
      const data = {
        numero: index,
        mes: this.meses[index],
        anio: this.anioActual
      };
      this.mesesMostrar.push(data);
    }
    this.mesesMostrar = this.mesesAnteriores().concat(this.mesesMostrar);
  }

  mesesAnteriores() {
    const mesesAnteriores = [];
    for (let index = 8; index <= 11; index++) {
      const data = {
        numero: index,
        mes: this.meses[index],
        anio: this.anioActual - 1
      };
      mesesAnteriores.push(data);
    }
    console.log(mesesAnteriores);
    return mesesAnteriores;
  }

  popAction(valor: number, anio1: number) {
    this.popoverController.dismiss({
      action: {
        mes: valor,
        anio: anio1
      }
    });
  }

}
