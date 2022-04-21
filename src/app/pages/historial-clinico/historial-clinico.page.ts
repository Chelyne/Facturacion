import { Component, OnInit } from '@angular/core';
import { MenuController, ModalController, PopoverController } from '@ionic/angular';
import { DataBaseService } from 'src/app/services/data-base.service';
import { formatearDateTime } from 'src/app/global/funciones-globales';
import { ModalVerDetalleHistorialPage } from '../../modals/modal-ver-detalle-historial/modal-ver-detalle-historial.page';
import { AgregarHistorialPage } from '../../modals/agregar-historial/agregar-historial.page';
import { PoppoverClientesComponent } from '../../components/poppover-clientes/poppover-clientes.component';
import { GlobalService } from '../../global/global.service';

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
    private modalCtlr: ModalController,
    private popoverController: PopoverController,
    private globalSrv: GlobalService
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
        this.dataPaciente = data;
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
  async abrirModalAgregarHistorial(nombreCliente1: string, dniCliente1: string){
    const modal =  await this.modalCtlr.create({
      component: AgregarHistorialPage,
      componentProps: {
        dataModal: {
          nombreCliente: nombreCliente1,
          dniCliente: dniCliente1
        }
      },
      cssClass: 'modal-fullscreen'
    });
    await modal.present();
  }

  agregarHistorial(){
    let dniCliente;
    let nombreCliente;
    // console.log('this.dataPaciente', this.dataPaciente);
    if (this.sinDatos === undefined || this.sinDatos ){
      this.globalSrv.presentToast('No se pudo obtener datos del cliente', {color: 'danger'});
    }else {
      dniCliente = this.dataPaciente[0].dniCliente;
      nombreCliente = this.dataPaciente[0].nombreCliente;
      this.abrirModalAgregarHistorial(nombreCliente, dniCliente);
    }
    console.log(dniCliente, nombreCliente);
  }
  async abrirPoppoverClientes(ev: any) {
    console.log(ev);
    const popover = await this.popoverController.create({
      component: PoppoverClientesComponent,
      cssClass: 'poppoverCliente',
      event: ev,
      translucent: true,
      mode: 'ios',
      componentProps: {
      }
    });
    await popover.present();

    const { data } = await popover.onWillDismiss();
    if (data && data.cliente) {
      console.log(data.cliente.nombre, data.cliente.numDoc);
      this.abrirModalAgregarHistorial(data.cliente.nombre, data.cliente.numDoc);

    }
  }

  async editarHistorialClinico(historial: any) {
    console.log('editar: ', historial);
    const modal =  await this.modalCtlr.create({
      component: AgregarHistorialPage,
      componentProps: {
        historial: historial,
        dataModal: {
          nombreCliente: historial.nombreCliente,
          dniCliente: historial.dniCliente
        }
      },
      cssClass: 'modal-fullscreen'
    });
    await modal.present();
  }

  eliminarHistorialClinico(historial: any) {
    console.log('ELIMINAR: ', historial);
    this.globalSrv.crearAlertController('Esta seguro de eliminar este historial?', 'Aceptar', () => {
      this.dataApi.eliminarHistorialClinico(historial.dniCliente, historial.id).then(res => {
        if (res === 'exito') {
          this.globalSrv.presentToast('Eliminado correctamente', {color: 'success'});
        } else {
          this.globalSrv.presentToast('No se pudo eliminar el historial clinico', {color: 'danger'});
        }
      });
    });
  }


}
