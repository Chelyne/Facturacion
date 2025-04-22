import { formatDate } from '@angular/common';
import { Component, OnInit, ViewChild } from '@angular/core';
import { Router } from '@angular/router';
import { AlertController, IonSlides, LoadingController, MenuController, ModalController, PopoverController } from '@ionic/angular';
import jsPDF from 'jspdf';
import { UserOptions } from 'jspdf-autotable';
import { PoppoverEditarComponent } from 'src/app/components/poppover-editar/poppover-editar.component';
import { formatearDateTime } from 'src/app/global/funciones-globales';
import { GlobalService } from 'src/app/global/global.service';
import { ModalReservaFiadoPage } from 'src/app/modals/modal-reserva-fiado/modal-reserva-fiado.page';
import { CajaChicaInterface } from 'src/app/models/CajaChica';
import { ConfirmarVentaService } from 'src/app/services/confirmar-venta.service';
import { DataBaseService } from 'src/app/services/data-base.service';
import { StorageService } from 'src/app/services/storage.service';
import { GENERAL_CONFIG } from 'src/config/generalConfig';
// tslint:disable-next-line:class-name
interface jsPDFWithPlugin extends jsPDF {
  autoTable: (options: UserOptions) => jsPDF;
 }

@Component({
  selector: 'app-reservados',
  templateUrl: './reservados.page.html',
  styleUrls: ['./reservados.page.scss'],
})
export class ReservadosPage implements OnInit {

  sede =  this.storage.datosAdmi.sede.toLocaleLowerCase();
  @ViewChild('sliderRef')slider: IonSlides;
  listaReservas = [];
  listaPagados = [];
  listaPendientes = [];
  listaAnulados = [];
  sinDatos;
  sinPagados: boolean;
  sinPendientes: boolean;
  sinAnulados: boolean;
  loading;
  cajaChica = false;
  datosCaja: CajaChicaInterface;
  valorSegment = 'pendientes';
  NroSlide = 0;

  LogoEmpresa = GENERAL_CONFIG.datosEmpresa.logo;
  RUC = GENERAL_CONFIG.datosEmpresa.ruc;
  nombreEmpresa = GENERAL_CONFIG.datosEmpresa.nombreComercial;
  fechaActualFormateado = formatDate(new Date(), 'dd-MM-yyyy', 'en');


  constructor(private menuCtrl: MenuController,
              private dataApi: DataBaseService,
              private storage: StorageService,
              private modalCtlr: ModalController,
              private confirmarVentaServ: ConfirmarVentaService,
              private router: Router,
              private alertController: AlertController,
              private servGlobal: GlobalService,
              private loadingController: LoadingController,
              private popoverCtrl: PopoverController
    ) {
    this.menuCtrl.enable(true);
   }

  ngOnInit() {
    this.consultaReservados();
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

  async consultaReservados() {
    // this.dataApi.obtenerReservasFiados(this.sede, 'reservar').subscribe(datos => {
    //   console.log(datos);
    //   if (datos.length) {
    //     this.listaReservas = datos;
    //     this.formatearFechas();
    //     this.sinDatos = false;
    //   } else {
    //     this.sinDatos = true;
    //   }
    // });

    await this.dataApi.obtenerReservasPagadosPendientes(this.sede, 'reservar', true).subscribe(data => {
      console.log(data);
      if (data.length) {
        this.listaPagados = data;
        this.formatearFechas(this.listaPagados);
        this.sinPagados = false;
      } else {
        this.sinPagados = true;
        this.listaPagados = [];
      }
    });

    await this.dataApi.obtenerReservasPendientesSinAnular(this.sede, 'reservar', false).subscribe(data => {
      console.log(data);
      if (data.length) {
        this.listaPendientes = data;
        this.formatearFechas(this.listaPendientes);
        this.sinPendientes = false;
      } else {
        this.sinPendientes = true;
        this.listaPendientes = [];
      }
    });

    await this.dataApi.obtenerReservasAnulados(this.sede, 'reservar').subscribe(data => {
      console.log('anulados', data);
      if (data.length) {
        this.listaAnulados = data;
        this.formatearFechas(this.listaAnulados);
        this.sinAnulados = false;
      } else {
        this.sinAnulados = true;
        this.listaAnulados = [];
      }
    });
  }

  formatearFechas(lista: any[]) {
    lista.forEach(element => {
      element.fechaSinFormato = formatearDateTime('DD-MM-YYYY', element.fecha);
      element.fecha = formatearDateTime('DD/MM/YYYY HH:mm', element.fecha);
      const fechaActual = new Date(formatearDateTime('YYYY-MM-DD')).getTime();
      const fecha = new Date(formatearDateTime('YYYY-MM-DD', element.fechaEntrega)).getTime();
      // console.log(fecha, fechaActual);
      const diff = fecha - fechaActual;
      element.diasRestantes = diff / (1000 * 60 * 60 * 24);
      if (element.diasRestantes > 3) {
        element.color = 'success';
      } else if (element.diasRestantes > 1 && element.diasRestantes <= 3) {
        element.color = 'warning';
      } else if (element.diasRestantes <= 1) {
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
          fechaProximaCita: datos.fechaProximaCita,
          readonly: true,
          listaAdelantos: datos.listaAdelantos || [],
          idReserva: datos.id,
          idCajaChica: this.datosCaja ? this.datosCaja.id : null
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
      paginaAnterior: 'reservados',
      idCajaChica: this.datosCaja.id,
      cliente: item.cliente,
      listaItemsDeVenta: item.productos,
      listaRegalo: item.listaRegalo || [],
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
  ComprobarCajaParaAnular(ev: any, item: any){
    if (this.cajaChica) {
      this.popoverAnularReserva(ev,item);
    } else {
      this.servGlobal.presentToast('Aperture su caja para anular la reserva', {position: 'top'});
    }
  }

  async popoverAnularReserva(ev: any, item: any){
    if (item.adelanto && item.adelanto > 0) {
      const popover = await this.popoverCtrl.create({
        component: PoppoverEditarComponent,
        event: ev,
        translucent: true,
        mode: 'ios',
        componentProps: {
          devolucion: true
        }
      });
      await popover.present();
  
      const { data } = await popover.onWillDismiss();
      console.log(data);
      if (data) {
        switch (data.action) {
          case 'efectivo': console.log('a4'); 
            item.tipoPago = 'efectivo';
            this.confirmeAnular(item);
            break;
          case 'tarjeta': console.log('ticked');  
            item.tipoPago = 'tarjeta';
            this.confirmeAnular(item);
            break;
          case 'yape': console.log('ticked');
            this.confirmeAnular(item);
            item.tipoPago = 'yape';
            break;
        }
      }
    } else {
      this.confirmeAnular(item);
    }
  }

  async confirmeAnular(item: any) {
    console.log('Vamos a anular: ', item);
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
      idCajaChica: this.datosCaja.id,
      nombreVendedor: this.storage.datosAdmi.nombre,
      tipoPago: item.tipoPago || 'efectivo'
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
  reporteProductosPendientes(){
    console.log('reporte de productos de productos pendientes');
    this.genererarReporteProductosPdf();
  }
  genererarReporteProductosPdf(){
   return this.formatearDatosReporte().then(resp => {
      const doc = new jsPDF('portrait', 'px', 'a4') as jsPDFWithPlugin;

      doc.setFontSize(18);
      // doc.setFont('bold');
      doc.text('Reporte de Productos Reservados Pendientes ', 90, 30);
      doc.addImage(this.LogoEmpresa, 'JPEG', 370, 20, 50, 25);
      doc.setLineWidth(0.5);
      doc.line(90, 35, 370, 35);
      doc.rect(30, 50, 387, 30); // empty square
      doc.setFontSize(12);

      doc.text( 'Empresa: ' + this.nombreEmpresa, 40, 60);
      doc.text( 'RUC: ' + this.RUC, 40, 70);
      doc.text( 'Establecimiento: '  + (this.sede.toUpperCase()), 160, 70);
      doc.text( 'Fecha Reporte: ' + this.fechaActualFormateado, 160, 60);

        // tslint:disable-next-line:max-line-length
      if (resp.length){
        doc.autoTable({
          head: [['#', 'Cliente', 'Producto', 'Fecha Entrega']],
          body: resp,
          startY: 90,
          theme: 'grid',
        });
        }
        else{
      doc.text( 'No hay productos en reserva' , 20, 90);
      }
      window.open(doc.output('bloburl').toString(), '_blank');

    });
  }
  async formatearDatosReporte(){
    // tslint:disable-next-line:prefer-const
    let datosProductosPendientes = [];
    let formato: any;
    let contador = 0;
    for (const reserva of this.listaPendientes) {
      for (const  prod of reserva.productos) {
        contador++;
        console.log('prod', prod);
        formato = [
          contador,
          reserva.cliente.nombre,
          prod.producto.nombre,
          reserva.fechaEntrega ? reserva.fechaEntrega.split('-').reverse().join('-') : null,
        ];
        datosProductosPendientes.push(formato);
      }
    }
    console.log(datosProductosPendientes);
    return datosProductosPendientes;

  }

}
