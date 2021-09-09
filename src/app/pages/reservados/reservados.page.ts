import { Component, OnInit, ViewChild } from '@angular/core';
import { IonSlides, MenuController, ModalController, LoadingController, AlertController } from '@ionic/angular';
import { DataBaseService } from '../../services/data-base.service';
import { StorageService } from '../../services/storage.service';
import { ModalReservaFiadoPage } from '../../modals/modal-reserva-fiado/modal-reserva-fiado.page';
import { formatearDateTime } from '../../global/funciones-globales';
import { ConfirmarVentaService } from '../../services/confirmar-venta.service';
import { Router } from '@angular/router';
import { VentaInterface } from '../../models/venta/venta';
import { CajaChicaInterface } from '../../models/CajaChica';
import { GlobalService } from '../../global/global.service';

@Component({
  selector: 'app-reservados',
  templateUrl: './reservados.page.html',
  styleUrls: ['./reservados.page.scss'],
})
export class ReservadosPage implements OnInit {
  sede =  this.storage.datosAdmi.sede.toLocaleLowerCase();
  listaReservasPagados = [];
  listaReservasPendientes = [];
  listaReservasAnulados = [];
  sinDatosPagados: boolean;
  sinDatosPendientes: boolean;
  sinDatosAnulados: boolean;
  loading;
  cajaChica = false;
  datosCaja: CajaChicaInterface;

  @ViewChild('sliderRef')slider: IonSlides;

  valorSegment = 'pendientes';
  NroSlide = 0;
  constructor(private menuCtrl: MenuController,
              private dataApi: DataBaseService,
              private storage: StorageService,
              private modalCtlr: ModalController,
              private confirmarVentaServ: ConfirmarVentaService,
              private router: Router,
              private loadingController: LoadingController,
              private alertController: AlertController,
              private servGlobal: GlobalService) {
    this.menuCtrl.enable(true);
   }

  ngOnInit() {
    this.consultaReservadosPendientesPagados();
  }

  ionViewDidEnter() {
    this.dataApi.validarCajaChicaVendedor('Aperturado', this.storage.datosAdmi.dni).then(data => {
      console.log('CAJA Chica, ', data);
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
      case 'anulados': this.NroSlide = 2; break;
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
        case 2:
          this.valorSegment = 'anulados'; break;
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

  consultaReservadosPendientesPagados() {
    this.dataApi.obtenerReservasFiados(this.sede, 'reservar', true).subscribe(datos => {
      console.log( 'pagados: ', datos);
      if (datos.length) {
        this.listaReservasPagados = datos;
        this.formatearFechas(this.listaReservasPagados);
        this.sinDatosPagados = false;
      } else {
        this.sinDatosPagados = true;
      }
    });

    this.dataApi.obtenerReservasFiados(this.sede, 'reservar', false).subscribe(datos => {
      console.log( 'pendientes: ', datos);
      if (datos.length) {
        let contador = 0;
        this.listaReservasPendientes = [];
        if (datos.length) {
          for (const item of datos) {
            contador++;
            if (!item.anulado){
              this.listaReservasPendientes.push(item);
              console.log('deja entrar');
            }
            if (contador === datos.length ){
              if (!this.listaReservasPendientes.length){
                this.sinDatosPendientes = true;
              }else {
                this.formatearFechas(this.listaReservasPendientes);
                this.sinDatosPendientes = false;
              }

            }
          }}
        // this.listaReservasPendientes = datos;
        // this.formatearFechas(this.listaReservasPendientes);
        // this.sinDatosPendientes = false;
      } else {
        this.sinDatosPendientes = true;
      }
    });
    this.dataApi.obtenerReservasFiadosAnulados(this.sede, 'reservar').subscribe(datos => {
      console.log( 'anulados: ', datos);
      if (datos.length) {
        this.listaReservasAnulados = datos;
        this.formatearFechas(this.listaReservasAnulados);
        this.sinDatosAnulados = false;
      } else {
        this.sinDatosAnulados = true;
      }
    });
  }

  formatearFechas(lista: any[]) {
    lista.forEach(element => {
      element.fecha = formatearDateTime('DD/MM/YYYY HH:mm', element.fecha);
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
          readonly: true,
          listaAdelantos: datos.listaAdelantos,
          idReservaFiado: datos.id,
          idCajaChica: this.datosCaja ? this.datosCaja.id : null,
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
      },
      idCajaChica: this.datosCaja.id
    };
  }

  irPagar(item: any) {
    if (this.cajaChica) {
      this.confirmarVentaServ.setVenta(this.CrearItemDeVentas(item));
      this.router.navigate(['/confirmar-venta']);
    } else {
      this.servGlobal.presentToast('Aperture su caja chica para realizar el pago.', {color: 'danger'});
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
