import { Component, OnInit, Input } from '@angular/core';
import { ModalController} from '@ionic/angular';


@Component({
  selector: 'app-modal-ver-detalle-historial',
  templateUrl: './modal-ver-detalle-historial.page.html',
  styleUrls: ['./modal-ver-detalle-historial.page.scss'],
})
export class ModalVerDetalleHistorialPage implements OnInit {
  @Input() dataHistorial;
  @Input() listaHistorial;

  constructor(private modalCtrl: ModalController) { }

  ngOnInit() {
    console.log(this.listaHistorial);
    if (this.listaHistorial && this.listaHistorial.length) {
      this.dataHistorial = this.listaHistorial[0];
    }
    console.log(this.dataHistorial);
  }

  cambiarDataHistorial(item: any) {
    this.dataHistorial = item;
  }

  cargarHitorial() {
    this.modalCtrl.dismiss({
      data: this.dataHistorial
    });
  }

  cerrarModal(){
    this.modalCtrl.dismiss();
  }

}
