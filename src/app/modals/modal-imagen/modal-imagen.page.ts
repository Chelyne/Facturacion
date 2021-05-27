import { Component, Input, OnInit, ViewChild } from '@angular/core';
import { ModalController, IonSlides } from '@ionic/angular';
import { timer } from 'rxjs';

@Component({
  selector: 'app-modal-imagen',
  templateUrl: './modal-imagen.page.html',
  styleUrls: ['./modal-imagen.page.scss'],
})
export class ModalImagenPage implements OnInit {
  @ViewChild('slideFotos', {static: false}) slideFotos: IonSlides;


  @Input()imagenes;
  @Input()indice;
  sliderOpt = {
    zoom: {
      maxRatio: 2,
    },
  };
  mostrar = false;
  constructor(private modalCtrl: ModalController) { }

  ngOnInit() {
    timer(100).subscribe(() => {
      this.mostrar = true;
    });
  }

  ionViewDidEnter() {
    this.slideFotos.slideTo(this.indice);
  }

  cerrarModal() {
    this.modalCtrl.dismiss();
  }
}
