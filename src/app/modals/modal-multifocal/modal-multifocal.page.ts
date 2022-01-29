import { Component, OnInit } from '@angular/core';
import { ModalController } from '@ionic/angular';

@Component({
  selector: 'app-modal-multifocal',
  templateUrl: './modal-multifocal.page.html',
  styleUrls: ['./modal-multifocal.page.scss'],
})
export class ModalMultifocalPage implements OnInit {
  dip;
  _R;
  _C;
  _H;
  _V;
  _D;
  _P;
  _AH;

  constructor(private modalCtrl: ModalController) { }

  ngOnInit() {
  }
  cerrarModal(){
    this.modalCtrl.dismiss();
  }
  DevolverDatosModal() {
    const data = {
      dip: this.dip,
      _R: this._R,
      _C: this._C,
      _H: this._H,
      _V: this._V,
      _D: this._D,
      _P: this._P,
      _AH: this._AH
    };
    console.log(data);
    this.modalCtrl.dismiss({
      datos: data
    }).then(() => {
      this._R = null;
      this._C = null;
      this._H = null;
      this._V = null;
      this._D = null;
      this._P = null;
      this._AH = null;
      // this.dataApi.eliminarVentaCongelada(this.storage.datosAdmi.sede, venta.id);
    });
  }

}
