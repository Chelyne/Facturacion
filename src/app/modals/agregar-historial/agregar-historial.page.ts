import { Component, OnInit } from '@angular/core';
import { ModalController } from '@ionic/angular';

@Component({
  selector: 'app-agregar-historial',
  templateUrl: './agregar-historial.page.html',
  styleUrls: ['./agregar-historial.page.scss'],
})
export class AgregarHistorialPage implements OnInit {

  constructor(private modalCtlr: ModalController) { }

  ngOnInit() {
  }
  salirDeModal(){
    this.modalCtlr.dismiss();
  }

}
