import { Component, OnInit } from '@angular/core';
import { MenuController, ModalController } from '@ionic/angular';
import { DataBaseService } from 'src/app/services/data-base.service';
import { formatearDateTime } from 'src/app/global/funciones-globales';
import { ModalVerDetalleHistorialPage } from '../../modals/modal-ver-detalle-historial/modal-ver-detalle-historial.page';
import { AgregarHistorialPage } from '../../modals/agregar-historial/agregar-historial.page';

@Component({
  selector: 'app-historial-clinico',
  templateUrl: './historial-clinico.page.html',
  styleUrls: ['./historial-clinico.page.scss'],
})
export class HistorialClinicoPage implements OnInit {
  // textoBuscar = '';
  sinDatos: boolean;
  dataPaciente;
  constructor(
    private menuCtrl: MenuController,
    private dataApi: DataBaseService,
    private modalCtlr: ModalController
    ) {}

  ngOnInit() {
    this.menuCtrl.enable(true);
  }
   buscarPaciente(event) {
    const texto = event.target.value;
    // this.textoBuscar = texto;
    // console.log(this.textoBuscar);
    // buscar en base de datos
    this.getDataPaciente(texto);

  }
  getDataPaciente(dniPaciente: string) {
    this.dataPaciente = [];
    this.dataApi.obtenerHistorialPaciente(dniPaciente).subscribe( data => {
      console.log(data);
      if (data.length) {
        this.dataPaciente = data;
        this.sinDatos = false;
        // console.log(this.dataProducto);
      } else {
        this.sinDatos = true;
      }
    });
  }
  async abrirModalDetalleHistorial(data){
    const modal =  await this.modalCtlr.create({
      component: ModalVerDetalleHistorialPage,
      componentProps: {
        dataHistorial: data
      },
      cssClass: 'modal-fullscreen'
    });
    await modal.present();
  }
  async abrirModalAgregarHistorial(data){
    const modal =  await this.modalCtlr.create({
      component: AgregarHistorialPage,
      componentProps: {
        dataHistorial: data
      },
      cssClass: 'modal-fullscreen'
    });
    await modal.present();
  }


}
