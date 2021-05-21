import { Component, OnInit } from '@angular/core';
import { MenuController, ModalController, AlertController, LoadingController } from '@ionic/angular';
import { DataBaseService } from '../../services/data-base.service';
import { StorageService } from '../../services/storage.service';
import { ModalReservaFiadoPage } from '../../modals/modal-reserva-fiado/modal-reserva-fiado.page';
import { formatearDateTime } from '../../global/funciones-globales';
import { ConfirmarVentaService } from '../../services/confirmar-venta.service';
import { Router } from '@angular/router';
import { VentaInterface } from '../../models/venta/venta';
import { GlobalService } from '../../global/global.service';
import * as moment from 'moment';

@Component({
  selector: 'app-reservados',
  templateUrl: './reservados.page.html',
  styleUrls: ['./reservados.page.scss'],
})
export class ReservadosPage implements OnInit {
  sede =  this.storage.datosAdmi.sede.toLocaleLowerCase();
  listaReservas = [];
  sinDatos;
  loading;
  cajaChica = false;
  constructor(private menuCtrl: MenuController,
              private dataApi: DataBaseService,
              private storage: StorageService,
              private modalCtlr: ModalController,
              private confirmarVentaServ: ConfirmarVentaService,
              private router: Router,
              private alertController: AlertController,
              private servGlobal: GlobalService,
              private loadingController: LoadingController
    ) {
    this.menuCtrl.enable(true);
   }

  ngOnInit() {
    this.consultaReservados();
  }

  ionViewDidEnter() {
    this.dataApi.validarCajaChicaVendedor('Aperturado', this.storage.datosAdmi.dni).then(data => {
      console.log('CAJA, ', data);
      if (data) {
        this.cajaChica = true;
      } else {
        this.cajaChica = false;
      }
    });
  }

  consultaReservados() {
    this.dataApi.obtenerReservasFiados(this.sede, 'reservar').subscribe(datos => {
      console.log(datos);
      if (datos.length) {
        this.listaReservas = datos;
        this.formatearFechas();
        this.sinDatos = false;
      } else {
        this.sinDatos = true;
      }
    });
  }

  formatearFechas() {
    this.listaReservas.forEach(element => {
      element.fechaSinFormato = formatearDateTime('DD-MM-YYYY', element.fecha);
      element.fecha = formatearDateTime('DD/MM/YYYY HH:mm', element.fecha);
      const fechaActual = new Date(formatearDateTime('YYYY-MM-DD')).getTime();
      const fecha = new Date(formatearDateTime('YYYY-MM-DD', element.fechaEntrega)).getTime();
      console.log(fecha, fechaActual);
      const diff = fecha - fechaActual;
      element.diasRestantes = diff / (1000 * 60 * 60 * 24);
      if (element.diasRestantes > 3) {
        element.color = 'success';
      } else if (element.diasRestantes > 1 && element.diasRestantes <= 3) {
        element.color = 'warning';
      } else if (element.diasRestantes === 1) {
        element.color = 'danger';
      } else {
        element.color = 'light';
      }
    });
  }

  async modalReservaFiado(datos: any){
    const modal =  await this.modalCtlr.create({
      component: ModalReservaFiadoPage,
      componentProps: {
        dataModal: {
          evento: 'reservar',
          cliente: datos.cliente,
          productos: datos.productos,
          adelanto: datos.adelanto,
          descripcion: datos.descripcion,
          fechaEntrega: datos.fechaEntrega,
          readonly: true
        }
      }
    });
    return await modal.present();
  }

  calcularTotalGeneral(array: []) {
    let totalGeneral = 0;
    array.forEach((producto: any) => {
      totalGeneral += producto.totalxprod;
    });
    return totalGeneral;
  }

  CrearItemDeVentas(item): any{
    return {
      cliente: item.cliente,
      listaItemsDeVenta: item.productos,
      montoNeto: this.calcularTotalGeneral(item.productos),
      extra: {
        adelanto: item.adelanto,
        id: item.id,
        evento: 'reservar'
      }
    };
  }

  irPagar(item: any) {
    if (this.cajaChica) {
      this.confirmarVentaServ.setVenta(this.CrearItemDeVentas(item));
      this.router.navigate(['/confirmar-venta']);
    } else {
      this.servGlobal.presentToast('Aperture su caja para realizar el pago', {position: 'top'});
    }
  }

  async confirmeAnular(item: any) {
    const alert = await this.alertController.create({
      cssClass: 'my-custom-class',
      header: 'Confirme',
      message: 'Anular reserva de <strong>' + item.cliente.nombre.toLocaleUpperCase() + '</strong>?',
      mode: 'ios',
      buttons: [
        {
          text: 'Cancelar',
          role: 'cancel',
          cssClass: 'secondary',
          handler: (blah) => {
            console.log('Confirm Cancel: blah');
          }
        }, {
          text: 'Aceptar',
          handler: () => {
            console.log('Confirm Okay');
            if (item.adelanto > 0) {
              this.anularReserva(item);
            } else {
              this.servGlobal.presentToast('El delanto es cero, no hay nada que devolver');
              this.dataApi.actualizarEstadoReserva(this.sede, item.id, true).then(() => {
                this.servGlobal.presentToast('Reserva anulada');
              }).catch(() => {
              this.servGlobal.presentToast('Ocurrio un error al actualizar estado de reserva', {color: 'danger'});
              });
            }
          }
        }
      ]
    });

    await alert.present();
  }

  async anularReserva(item: any) {
    await this.presentLoading('Anulando...');
    const ingresoEgreso = {
      monto: parseFloat(item.adelanto),
      detalles: 'Reserva anulada de ' + item.cliente.nombre,
      tipo: 'egreso',
      dniVendedor: this.storage.datosAdmi.dni,
      nombreVendedor: this.storage.datosAdmi.nombre
    };
    console.log(item.fechaSinFormato, ingresoEgreso);
    item.fechaSinFormato =  formatearDateTime('DD-MM-YYYY');
    console.log(item.fechaSinFormato);

    this.dataApi.guardarIngresoEgresoFecha(ingresoEgreso, this.sede, item.fechaSinFormato).then(() => {
      this.dataApi.actualizarEstadoReserva(this.sede, item.id, true).then(() => {
        this.servGlobal.presentToast('Reserva anulada');
        this.loading.dismiss();
      }).catch(() => {
      this.servGlobal.presentToast('Ocurrio un error al actualizar estado de reserva', {color: 'danger'});
      this.loading.dismiss();
      });
    }).catch(() => {
      this.servGlobal.presentToast('Ocurrio un error al generar egreso', {color: 'danger'});
      this.loading.dismiss();
    });
  }

  async presentLoading(mensaje: string) {
    this.loading = await this.loadingController.create({
      cssClass: 'my-custom-class',
      message: mensaje,
      duration: 12000
    });
    await this.loading.present();
  }

}
