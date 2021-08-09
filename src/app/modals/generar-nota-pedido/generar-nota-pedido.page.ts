import { Component, OnInit } from '@angular/core';
import { ModalController } from '@ionic/angular';
import { isNullOrUndefined } from 'util';
import { GlobalService } from '../../global/global.service';

@Component({
  selector: 'app-generar-nota-pedido',
  templateUrl: './generar-nota-pedido.page.html',
  styleUrls: ['./generar-nota-pedido.page.scss'],
})
export class GenerarNotaPedidoPage implements OnInit {

  tipoPresa: string;
  listaExtras = [
    {
      nombre: 'Mayonesa',
      agregado: false,
    },
    {
      nombre: 'Mostaza',
      agregado: false,
    },
    {
      nombre: 'Ketchup',
      agregado: false,
    },
    {
      nombre: 'Vinagreta',
      agregado: false,
    },
    {
      nombre: 'Ajie',
      agregado: false,
    },
    {
      nombre: 'Papas',
      agregado: false,
    },
    {
      nombre: 'Ensalada',
      agregado: false,
    }
  ];
  nombreSecundario: string;
  tipoPedido = 'recojo en local';
  listaPresa = [];
  constructor(private modalCtrl: ModalController, private servGlobal: GlobalService) { }

  ngOnInit() {
  }

  selectPresa(presa: string) {
    console.log('PRESA', presa);
    this.tipoPresa = presa;
  }

  changeItem(item) {
    console.log(item);

    if (item.agregado) {
      // quitar
      item.agregado = false;
    } else {
      item.agregado = true;
      // agergar
    }
  }

  agregarPresa(){
    console.log('agregando presa');
    if (this.listaPresa.length < 4){
      if (!isNullOrUndefined(this.tipoPresa)){
        this.listaPresa.push(this.tipoPresa);
      }else{
        this.servGlobal.presentToast('Por Favor elija una presa', {position: 'top', color: 'danger'});
      }
    }else{
      this.servGlobal.presentToast('No puede agregar más de 4 presas', {position: 'top', color: 'danger'});
    }
    this.tipoPresa = null;
    console.log('lista presa', this.listaPresa );
  }

  quitarPresa(presa: string) {
    const i = this.listaPresa.indexOf( presa );
    if ( i !== -1 ) {
        this.listaPresa.splice( i, 1 );
    }
  }

  cerrarModal() {
    this.modalCtrl.dismiss();
  }

  generarNota() {
    this.modalCtrl.dismiss({
      data: {
        nombreSecundario: this.nombreSecundario,
        tipoPedido: this.tipoPedido,
        tipoPresa: this.tipoPresa,
        listaPresa: this.listaPresa,
        listaExtras: this.listaExtras
      }
    });
  }

}
