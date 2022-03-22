import { Component, OnInit, ViewChild } from '@angular/core';
import { StorageService } from '../../services/storage.service';
import { DataBaseService } from '../../services/data-base.service';
import { MenuController, LoadingController, AlertController, IonSlides } from '@ionic/angular';
import { formatearDateTime } from '../../global/funciones-globales';
import { GlobalService } from '../../global/global.service';
import { CajaChicaInterface } from 'src/app/models/CajaChica';

@Component({
  selector: 'app-cobrar',
  templateUrl: './cobrar.page.html',
  styleUrls: ['./cobrar.page.scss'],
})
export class CobrarPage implements OnInit {
  @ViewChild('sliderRef')slider: IonSlides;

  sede = this.storage.datosAdmi.sede;
  listaPorCobrarPagado = [];
  listaPorCobrarPendiente = [];
  sinDatosPagado: boolean;
  sinDatosPendiente: boolean;
  loading;

  totalCuentasCobrar = 0;

  valorSegment = 'pendientes';
  NroSlide = 0;
  datosCaja: CajaChicaInterface;
  cajaChica = false;
  constructor(
    private storage: StorageService,
    private dataApi: DataBaseService,
    private menuCtrl: MenuController,
    private loadingController: LoadingController,
    private servGlobal: GlobalService,
    private alertController: AlertController
  ) { }

  ngOnInit() {
    this.consultaPorCobrar();
    this.menuCtrl.enable(true);
  }
  ionViewDidEnter() {
    this.dataApi.validarCajaChicaVendedor('Aperturado', this.storage.datosAdmi.dni).then(data => {
      console.log('CAJA, ', data);
      if (data && data.length) {
        this.cajaChica = true;
        this.datosCaja = data[0];
      } else {
        this.cajaChica = false;
      }
    });
  }

  segmentChanged(event) {
    this.valorSegment = event.detail.value;
    switch (this.valorSegment) {
      case 'pendientes': this.NroSlide = 0; break;
      case 'pagados': this.NroSlide = 1; break;
      default:
        break;
    }
    this.slider.slideTo(this.NroSlide);
  }

  getNumSlide(slider) {
    slider.getActiveIndex().then(numero => {
      this.NroSlide = numero;
      switch (this.NroSlide) {
        case 0:
          this.valorSegment = 'pendientes'; break;
        case 1:
          this.valorSegment = 'pagados'; break;
        default:
          break;
      }
    });
    document.getElementById(this.valorSegment).scrollIntoView({
      behavior: 'smooth',
      block: 'center',
      inline: 'center'
    });
  }

  consultaPorCobrar() {
    this.totalCuentasCobrar = 0;
    // this.dataApi.obtenerListaPorCobrar(this.sede).subscribe(datos => {
    //   console.log(datos);
    //   if (datos.length) {
    //     this.listaPorCobrar = datos;
    //     this.formatearFechas();
    //     this.sinDatos = false;
    //   } else {
    //     this.sinDatos = true;
    //   }
    // });

    this.dataApi.obtenerListaPorCobrarPagadoPendiente(this.sede, true).subscribe(data => {
      if (data.length) {
        this.listaPorCobrarPagado = data;
        this.formatearFechas(this.listaPorCobrarPagado);
        this.sinDatosPagado = false;
      } else {
        this.sinDatosPagado = true;
      }
    });

    this.dataApi.obtenerListaPorCobrarPagadoPendiente(this.sede, false).subscribe(data => {
      if (data.length) {
        this.listaPorCobrarPendiente = data;
        this.formatearFechas(this.listaPorCobrarPendiente);
        this.sinDatosPendiente = false;
      } else {
        this.sinDatosPendiente = true;
      }
    });
  }

  formatearFechas(lista: any[]) {
    lista.forEach(element => {

      if (!element.pagado) {
        this.totalCuentasCobrar += element.monto;
      }

      if (!element.pagado) {
        element.fecha = formatearDateTime('DD/MM/YYYY HH:mm', element.fechaVenta);
        const fechaActual = new Date(formatearDateTime('YYYY-MM-DD')).getTime();
        const fecha = new Date(formatearDateTime('YYYY-MM-DD', element.fechaVenta)).getTime();
        const diff = fechaActual - fecha;
        element.diasRestantes = diff / (1000 * 60 * 60 * 24);
        if (element.diasRestantes > 30) {
          element.color = 'warning';
        } else if (element.diasRestantes > 60) {
          element.color = 'danger';
        } else {
          element.color = 'primary';
        }
      }

      element.fechaVenta = formatearDateTime('DD/MM/YYYY HH:mm', element.fecha);

    });
  }

  async presentAlertConfirmCobro(item: any) {
    const alert = await this.alertController.create({
      cssClass: 'my-custom-class',
      header: 'Confirme',
      message: 'Realizar cobro de  <strong>' + item.cliente.nombre.toUpperCase() + '</strong>?',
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
            this.realizarCobro(item);
          }
        }
      ]
    });

    await alert.present();
  }

  async realizarCobro(item: any) {
    await this.presentLoading('Guardando datos...');
    const ingresoEgreso = {
      monto: item.monto,
      detalles: item.detalles,
      tipo: 'ingreso',
      dniVendedor: this.storage.datosAdmi.dni,
      idCajaChica: this.datosCaja.id,
      nombreVendedor: this.storage.datosAdmi.nombre
    };
    this.dataApi.guardarIngresoEgreso(ingresoEgreso, this.storage.datosAdmi.sede).then(() => {
      this.dataApi.actualizarPagoPorCobrar(this.sede, item.id, true).then(() => {
        this.servGlobal.presentToast('Se actualizo el estado de cobro', {position: 'middle'});
      });
      this.servGlobal.presentToast('Monto guardado como ingreso', {color: 'success'});
      this.loading.dismiss();
    });
  }

  async presentLoading(mensaje: string) {
    this.loading = await this.loadingController.create({
      cssClass: 'my-custom-class',
      message: mensaje,
    });
    await this.loading.present();
  }

}
