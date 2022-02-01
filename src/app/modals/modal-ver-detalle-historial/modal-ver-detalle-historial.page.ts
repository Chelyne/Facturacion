import { Component, OnInit, Input } from '@angular/core';
import { ModalController} from '@ionic/angular';


@Component({
  selector: 'app-modal-ver-detalle-historial',
  templateUrl: './modal-ver-detalle-historial.page.html',
  styleUrls: ['./modal-ver-detalle-historial.page.scss'],
})
export class ModalVerDetalleHistorialPage implements OnInit {
  @Input() dataHistorial;

  constructor(private modalCtrl: ModalController) { }

  ngOnInit() {
    console.log(this.dataHistorial);
  }
  cerrarModal(){
    this.modalCtrl.dismiss();
  }

}
