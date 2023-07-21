import { Component, OnInit, ViewChild } from '@angular/core';
import { ModalController, AlertController, PopoverController } from '@ionic/angular';
import { DbDataService } from '../../services/db-data.service';
import { StorageService } from '../../services/storage.service';
import { formatDate, DatePipe } from '@angular/common';
import { VentaInterface } from '../../models/venta/venta';
import { MontoALetras } from '../../global/monto-a-letra';
import * as moment from 'moment';
import jsPDF from 'jspdf';
import { NgxQrcodeElementTypes, NgxQrcodeErrorCorrectionLevels, QrcodeComponent } from '@techiediaries/ngx-qrcode';
import { ItemDeVentaInterface } from '../../models/venta/item-de-venta';
import { GENERAL_CONFIG } from '../../../config/generalConfig';
import { DataBaseService } from '../../services/data-base.service';
import { formatearDateTime } from '../../global/funciones-globales';
import { PoppoverEditarComponent } from '../../components/poppover-editar/poppover-editar.component';
import { UserOptions } from 'jspdf-autotable';
import { BoletasFacturasService } from '../../services/boletas-facturas.service';
import { GlobalService } from 'src/app/global/global.service';
import { PopoverWhatsappComponent } from 'src/app/components/popover-whatsapp/popover-whatsapp.component';
import { PopoverMetodosPagoComponent } from 'src/app/components/popover-metodos-pago/popover-metodos-pago.component';
// tslint:disable-next-line:class-name
interface jsPDFWithPlugin extends jsPDF {

  autoTable: (options: UserOptions) => jsPDF;
 }

@Component({
  selector: 'app-modal-ventas',
  templateUrl: './modal-ventas.page.html',
  styleUrls: ['./modal-ventas.page.scss'],
  providers: [
    DatePipe
  ]
})
export class ModalVentasPage implements OnInit {
  RUC = GENERAL_CONFIG.datosEmpresa.ruc;
  LogoEmpresa = GENERAL_CONFIG.datosEmpresa.logo;
  nombreEmpresa = GENERAL_CONFIG.datosEmpresa.razon_social;
  urlFacturacion = GENERAL_CONFIG.datosEmpresa.dominio;

  listaVentas: VentaInterface[];
  sede = this.storage.datosAdmi.sede.toLowerCase();
  rol = this.storage.datosAdmi.rol;
  verNotasVenta = false;

  elementType = NgxQrcodeElementTypes.CANVAS;
  correctionLevel = NgxQrcodeErrorCorrectionLevels.HIGH;
  @ViewChild('qr') qr: QrcodeComponent;
  valueQR;

  constructor(
    private modalCtrl: ModalController,
    private dataApi: DataBaseService,
    private storage: StorageService,
    private alertController: AlertController,
    private popoverCtrl: PopoverController,
    private comprobanteSrv: BoletasFacturasService,
    private servGlobal: GlobalService,
    private popoverController: PopoverController
  ) {}

  ngOnInit() {
    // this.consultaVentas();
    this.consultaVentasFacturaBoleta();
  }

  ionViewWillEnter() {
    this.generarQR('20331066703' +  '|'  + '03' + 'B001' + '000626' + '40.00' + '2-01-21' + '987654321');
  }

  enviarWhatsapp(venta: any, numero: string) {
    // let numero;
    // if (venta && venta.cliente && venta.cliente.celular) {
    //   numero = venta.cliente.celular;
    // }
    // tslint:disable-next-line:max-line-length
    const url = GENERAL_CONFIG.datosEmpresa.dominio + '/print/' + venta.vendedor.sede.toLocaleLowerCase() + '/'
    + venta.fechaEmision.split(' ', 1) + '/' + venta.idVenta;
    window.open('https://api.whatsapp.com/send/?phone=51' + numero + '&text=%20Hola,%20puedes%20visualizar%20tu%20comprobante%20electronico%20aqui:%20' + url  + '&app_absent=0', '_blank');
  }

  async presentPopoverWhatsapp(ev: any, venta: any) {
    const popover = await this.popoverController.create({
      component: PopoverWhatsappComponent,
      cssClass: 'popover-whatsapp',
      event: ev,
      translucent: true
    });
    await popover.present();
    const { data } = await popover.onWillDismiss();
    console.log(data);
    if (data && data.data.numero) {
      this.enviarWhatsapp(venta, data.data.numero);
    } else {
      this.servGlobal.presentToast('Complete el numero de whatsapp', {color: 'danger'});
    }
  }

  generarQR(value: string) {
    this.valueQR = value;
  }

  cerrarModal() {
    this.modalCtrl.dismiss();
  }
  verNotas() {
    if (this.verNotasVenta === false) {
      console.log('inicia')
      this.consultaVentas();
      this.verNotasVenta = true;
    } else {
      this.consultaVentasFacturaBoleta();
      this.verNotasVenta = false;
    }
  }

  consultaVentas() {
    const fecha  = formatDate(new Date(), 'dd-MM-yyyy', 'en');
    console.log(fecha);
    this.dataApi.obtenerVentasPorDiaObs(this.storage.datosAdmi.sede, fecha).subscribe(datos => {
      console.log(datos);
      if (datos.length > 0) {
        this.listaVentas = datos;
        this.convertirFecha(this.listaVentas);
      }
    });
  }
  consultaVentasFacturaBoleta() {
    const fecha  = formatDate(new Date(), 'dd-MM-yyyy', 'en');
    console.log(fecha);
    this.dataApi.obtenerVentasPorDiaBoletaFacturaObs(this.storage.datosAdmi.sede, fecha).subscribe(datos => {
      console.log('sin formatear ', datos);
      if (datos.length > 0) {
        this.listaVentas = datos;
        this.convertirFecha(this.listaVentas);
      }
    });
  }

  convertirFecha(lista) {
    lista.forEach(element => {
      // element.fecha = moment.unix(element.fecha).format('DD/MM/yyyy');
      element.fechaEmision = new Date(moment.unix(element.fechaEmision.seconds).format('D MMM YYYY H:mm'));
      element.fechaEmision = formatDate(element.fechaEmision, 'dd-MM-yyyy HH:mm:ss', 'en');
    });
  }

  getImage() {
    const canvas = document.querySelector('canvas') as HTMLCanvasElement;
    const imageData = canvas.toDataURL('image/jpeg').toString();
    return imageData;
  }

  obtenerTipoComprobante(serie: string) {
    const letra = serie[0];
    switch (letra) {
      case 'B':
        return 'boleta';
      case 'F':
        return 'factura';
      case 'N':
        return 'n. venta';
    }
  }

  digitosFaltantes(caracter: string, num: number) {
    let final = '';
    for ( let i = 0; i < num; i++) {
      final = final + caracter;
    }
    return final;
  }

  convertirMayuscula(letra: string) {
    const textoAreaDividido = letra.split(' ');
    let letraCompleta = '';
    for (const iterator of textoAreaDividido) {
      letraCompleta = letraCompleta + iterator.charAt(0).toUpperCase() + iterator.slice(1) + ' ';
    }
    return letraCompleta;
  }

  calcularIGVincluido(montoTotalPagar: number){
    const montoBase = montoTotalPagar / 1.18;
    return(montoTotalPagar - montoBase);
  }

  obtenerProductosVenta(id: string) {
    console.log('obteniedo');
    return this.dataApi.obtenerProductosDeVenta(id, this.storage.datosAdmi.sede).then((productos: any) => {
      console.log('obtenido', productos);
      if (productos) {
        return productos;
      }
    });
  }

  async confirmarAnular(venta: VentaInterface, typoAccion: string) {
    const alert = await this.alertController.create({
      cssClass: 'my-custom-class',
      header: 'Confirme',
      message: 'Esta seguro de <strong>Anular venta</strong>?',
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
            this.generarComprobante(venta, typoAccion);
          }
        }
      ]
    });

    await alert.present();
  }

  anularVenta(ventaSelect: VentaInterface){
    // NOTE - FechaEmision:
    //      formato que regresa, fechaEmision: "13-01-2021 12:24:00"
    console.log('la venta debería anularse', ventaSelect);
    // console.log(compraSelect.anulado);
    const fechaString = `${ventaSelect.fechaEmision}`;
    const fechaEmisionFormateada = fechaString.split(' ')[0];
    console.log(fechaEmisionFormateada);

    if (ventaSelect.estadoVenta === 'registrado'){
      this.dataApi.toggleAnularVenta(ventaSelect.idVenta, 'anulado', this.sede, fechaEmisionFormateada);
    } else {
      this.dataApi.toggleAnularVenta(ventaSelect.idVenta, 'registrado', this.sede, fechaEmisionFormateada);
    }
  }

  anularItemsDeVenta(listaItemsDeVenta: ItemDeVentaInterface[]){
    for (const itemVenta of listaItemsDeVenta) {
      console.log('itemDeVenta a Decrementar', itemVenta);
      if (itemVenta.producto.id) {
        this.dataApi.incrementarStockProducto(itemVenta.producto.id, this.sede, itemVenta.cantidad * itemVenta.factor);
      }
    }
  }

  generarmensaje(typoAccion: string, estadoVenta: string): string{
    if (estadoVenta === 'anulado'){
      return '===== COPIA DE COMPROBANTE ANULADO =====';
    }
    if (typoAccion === 'copia' ) {
      return '===== COPIA DE COMPROBANTE =====';
    } else if (typoAccion === 'anular' ) {
      return '===== COMPROBANTE ANULADO  =====';
    }
    return '';
  }
  async popoverComprobante(ev: any , venta: VentaInterface){
    // console.log('popover comprobante');
    // this.generarComprobante(venta, typoAccion);
    const popover = await this.popoverCtrl.create({
      component: PoppoverEditarComponent,
      event: ev,
      translucent: true,
      mode: 'ios',
      componentProps: {
        formato: true
      }
    });
    await popover.present();

    const { data } = await popover.onWillDismiss();
    console.log(data);
    if (data) {
      switch (data.action) {
        case 'a4': console.log('a4'); this.generarComprobanteA4(venta); break;
        case 'ticked': console.log('ticked');  this.generarComprobante(venta, 'copia'); break;
      }
    }
  }
  async popoverCambiarMetodoPago(ev: any , venta: VentaInterface){
    console.log('popover comprobante');
    // this.generarComprobante(venta, typoAccion);
    const popover = await this.popoverCtrl.create({
      component: PopoverMetodosPagoComponent,
      event: ev,
      translucent: true,
      mode: 'ios',
      componentProps: {
        formato: true
      }
    });
    await popover.present();

    const { data } = await popover.onWillDismiss();
    console.log(data);
    if (data) {
      switch (data.action.tipo) {
        case 'yape': console.log('yape'); this.confirmarMetodoPago(venta,data.action.tipo) ; break;
        case 'tarjeta': console.log('tarjeta'), this.confirmarMetodoPago(venta,data.action.tipo);  break;
        case 'efectivo': console.log('efectivo'), this.confirmarMetodoPago(venta,data.action.tipo);  break;
      }
    }
  }
  async confirmarMetodoPago(venta: VentaInterface, typoAccion: string) {
    console.log('venta', venta)
    const alert = await this.alertController.create({
      cssClass: 'my-custom-class',
      header: 'Confirme',
      message: 'Esta seguro de  cambiar <strong>'+ venta.serieComprobante + '- '+ venta.numeroComprobante
      +'</strong>  con monto de s/. <strong>'+venta.montoPagado.toFixed(2) +'</strong>  en <strong>'+ venta.tipoPago+ '</strong> a <strong>'+typoAccion.toUpperCase()+ '</strong> ?',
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
            this.UpdateMetodoPago(venta,typoAccion);
          }
        }
      ]
    });

    await alert.present();
  }
  async UpdateMetodoPago(venta: VentaInterface, New_metPago: string){
    const fecha  = formatDate(new Date(), 'dd-MM-yyyy', 'en');
    await this.dataApi.actualizarVentaMetodoPago( this.sede,fecha,venta.idVenta, New_metPago ).then(() => {
      console.log('se actualizó bien');
      this.servGlobal.presentToast('Se actualizó correctamente los datos',{color:'success'})
      // console.log('Actualizado: ', producto.nombre, ' de ', producto.cantStock, ' a ', cantidad);
    }).catch(err => this.servGlobal.presentToast('No se pudo actualizar  los datos',{color:'danger'}));

  }

  generarComprobante(venta: VentaInterface, typoAccion: string) {
    this.generarQR(this.RUC +  '|'  + '03' +  '|' + venta.serieComprobante +  '|' + venta.numeroComprobante +  '|' +
        venta.totalPagarVenta +  '|' + venta.fechaEmision +  '|' + venta.cliente.numDoc);
    console.log(venta);
    if (typoAccion === 'anular' ) {
      this.anularVenta(venta);
    }
    this.obtenerProductosVenta(venta.idListaProductos).then((datos: ItemDeVentaInterface[]) => {
      console.log(datos);
      venta.listaItemsDeVenta =  datos;
      if (typoAccion === 'anular' && venta.listaItemsDeVenta.length) {
        this.anularItemsDeVenta(venta.listaItemsDeVenta);
      }
      const tipoComprobante = this.obtenerTipoComprobante(venta.serieComprobante);
      console.log(tipoComprobante);
      console.log(venta);
      const qr = this.getImage();
      switch (tipoComprobante) {
        case 'boleta': {
          let index = 39;
          const doc = new jsPDF( 'p', 'mm', [45, index  + (venta.listaItemsDeVenta.length * 7) + 7 + 30 + 14]);
          doc.addImage(this.LogoEmpresa, 'JPEG', 11, 1, 22, 8);
          doc.setFont('helvetica');
          doc.setFontSize(5.4);
          doc.text(this.nombreEmpresa, 22.5, 12, {align: 'center'});
          doc.text(GENERAL_CONFIG.sedes[this.sede].direccion.direccionCorta, 22.5, 14, {align: 'center'});
          doc.setFontSize(6);
          doc.text(GENERAL_CONFIG.sedes[this.sede].direccion.referencia, 22.5, 16, {align: 'center'});
          doc.text('Telefono: ' + GENERAL_CONFIG.sedes[this.sede].telefono, 22.5, 19, {align: 'center'});
          doc.text('Ruc: ' + this.RUC, 22.5, 21, {align: 'center'});
          doc.text('Boleta de Venta electrónica', 22.5, 25, {align: 'center'});
          // tslint:disable-next-line:max-line-length
          doc.text(venta.serieComprobante + '-' + this.digitosFaltantes('0', (8 - venta.numeroComprobante.length)) + venta.numeroComprobante, 22.5, 27, {align: 'center'});
          doc.text(venta.cliente.tipoDoc.toUpperCase() + ': ' + venta.cliente.numDoc , 22.5, 31, {align: 'center'});
          doc.text( 'Cliente:', 22.5, 33, {align: 'center'});
          doc.text( this.convertirMayuscula(venta.cliente.nombre), 22.5, 35, {align: 'center'});
          // tslint:disable-next-line:max-line-length
          doc.text('Fecha: ' + formatearDateTime('DD/MM/YYYY', venta.fechaEmision) + '  ' + 'Hora: ' + formatearDateTime('HH:mm a', venta.fechaEmision), 22.5, 37, {align: 'center'});
          doc.setFontSize(5);

          for (const c of venta.listaItemsDeVenta) {
            doc.text( '__________________________________________', 22.5, index, {align: 'center'});
            index = index + 3;
            if (c.producto.nombre.length > 40) {
              doc.text(c.producto.nombre.toUpperCase().slice(0, 38), 2, index);
              doc.text(c.producto.nombre.toUpperCase().slice(38, c.producto.nombre.length), 2, index + 2);
              index = index + 2;
            } else {
              doc.text(c.producto.nombre.toUpperCase(), 2, index);
            }
            // tslint:disable-next-line:max-line-length
            // tslint:disable-next-line:max-line-length
            doc.text( c.cantidad.toFixed(2) + '    ' + c.medida + '      ' + c.precio.toFixed(2), 2, index + 3, {align: 'justify'});
            doc.text((c.totalxprod).toFixed(2), 43, index + 3, {align: 'right'} );

            doc.text( '__________________________________________', 22.5, index +  3, {align: 'center'});
            index = index + 3;
          }
          doc.text('SubTotal: S/ ', 35, index + 3, {align: 'right'});
          doc.text(venta.montoBase ? venta.montoBase.toFixed(2) : '0.00', 43, index + 3, {align: 'right'});
          doc.text('Descuento: S/ ', 35, index + 5, {align: 'right'});
          doc.text(venta.descuentoVenta ? venta.descuentoVenta.toFixed(2) : '0.00', 43, index + 5, {align: 'right'});
          doc.text('I.G.V.: S/ ', 35, index + 7, {align: 'right'});
          doc.text(venta.igv ? venta.igv.toFixed(2) : '0.00', 43, index + 7, {align: 'right'});
          index = index + 6;
          doc.text('ICBP(0.30): S/ ', 35, index + 3, {align: 'right'});
          doc.text(venta.cantidadBolsa ? (venta.cantidadBolsa * 0.3).toFixed(2) : '0.00', 43, index + 3, {align: 'right'});
          doc.text('Importe Total: S/ ', 35, index + 5, {align: 'right'});
          doc.text(venta.totalPagarVenta.toFixed(2), 43, index + 5, {align: 'right'});
          doc.text('Vuelto: S/ ', 35, index + 7, {align: 'right'});
          // tslint:disable-next-line:max-line-length
          doc.text(venta.montoPagado - venta.totalPagarVenta > 0 ? (venta.montoPagado - venta.totalPagarVenta).toFixed(2) : '0.00', 43, index + 7, {align: 'right'});
          doc.setFontSize(3.5);
          // doc.text('SON ' + this.NumeroALetras(this.venta.totalPagarVenta), 2, index + 9, {align: 'left'});
          doc.text(MontoALetras(venta.totalPagarVenta), 2, index + 9, {align: 'left'});
          doc.setFontSize(4);
          doc.text('Vendedor: ' + this.convertirMayuscula(venta.vendedor.nombre), 2, index + 11, {align: 'left'});
          // doc.text(this.venta.vendedor.nombre.toUpperCase(), 43, index + 11, {align: 'right'});

          doc.text('Forma de Pago: ' + this.convertirMayuscula(venta.tipoPago) , 2, index + 13, {align: 'left'});
          // doc.text(this.venta.tipoPago.toUpperCase(), 43, index + 13, {align: 'right'});

          doc.addImage(qr, 'JPEG', 15, index + 14, 15, 15);
          index = index + 30;
          // doc.text('===== COPIA DE COMPROBANTE =====', 22.5, index + 2, {align: 'center'});
          doc.text(this.generarmensaje(typoAccion, venta.estadoVenta), 22.5, index + 2, {align: 'center'});
          index = index + 2;
          doc.setFontSize(4);
          // tslint:disable-next-line:max-line-length
          doc.text('Representación impresa del comprobante de pago\r de Venta Electrónica, esta puede ser consultada en\r ' + this.urlFacturacion + ' /buscar \r Pasado los 30 días, no hay lugar a reclamos  \r NO ACEPTAMOS DEVOLUCIONES', 22.5, index + 3, {align: 'center'});
          doc.text('GRACIAS POR SU COMPRA', 22.5, index + 12, {align: 'center'});
          // doc.save('tiket' + '.pdf');
          if (typoAccion === 'descargar' ) {
            doc.save(venta.serieComprobante + '-' + venta.numeroComprobante + '.pdf');
          }
          doc.autoPrint();
          // window.open(doc.output('bloburl').toString(), '_blank');
          // doc.output('dataurlnewwindow');
          // const canvas = document.getElementById('pdf');
          // IMPRIME EN LA MISMA PAGINA
          const hiddFrame = document.createElement('iframe');
          hiddFrame.style.position = 'fixed';
          hiddFrame.style.width = '1px';
          hiddFrame.style.height = '1px';
          hiddFrame.style.opacity = '0.01';
          const isSafari = /^((?!chrome|android).)*safari/i.test(window.navigator.userAgent);
          if (isSafari) {
            // fallback in safari
            hiddFrame.onload = () => {
              try {
                hiddFrame.contentWindow.document.execCommand('print', false, null);
              } catch (e) {
                hiddFrame.contentWindow.print();
              }
            };
          }
          hiddFrame.src = doc.output('bloburl').toString();
          document.body.appendChild(hiddFrame);
          break;
        }
        case'factura': {
          console.log('es una facura');
          let index = 0;
          let numerador = 12;
          const doc = new jsPDF( 'p', 'mm', [45, 47  + (venta.listaItemsDeVenta.length * 7) + 19 + 25 + 12]);
          doc.addImage(this.LogoEmpresa, 'JPEG', 11, 1, 22, 8);
          doc.setFont('helvetica');
          doc.setFontSize(5.4);
          doc.text(this.nombreEmpresa, 22.5, numerador, {align: 'center'});
          doc.text(GENERAL_CONFIG.sedes[this.sede].direccion.direccionCorta, 22.5, numerador + 2, {align: 'center'});
          doc.setFontSize(6);
          doc.text(GENERAL_CONFIG.sedes[this.sede].direccion.referencia, 22.5, numerador + 4, {align: 'center'});
          doc.text('Telefono: ' + GENERAL_CONFIG.sedes[this.sede].telefono, 22.5, numerador + 7 , {align: 'center'});
          doc.text('Ruc: ' + this.RUC, 22.5, numerador + 9, {align: 'center'});
          doc.text('Factura de Venta electrónica', 22.5, numerador + 13, {align: 'center'});
          // tslint:disable-next-line:max-line-length
          doc.text(venta.serieComprobante + '-' + this.digitosFaltantes('0', (8 - venta.numeroComprobante.length)) + venta.numeroComprobante, 22.5, numerador + 15, {align: 'center'});
          doc.text(this.convertirMayuscula(venta.cliente.tipoDoc) + ': ' + + venta.cliente.numDoc , 2, numerador + 19, {align: 'left'});
          doc.text('Cliente:', 2, numerador + 21, {align: 'left'});
          numerador = numerador + 21;
          if (venta.cliente.nombre.length  >= 40){
            const prue = venta.cliente.nombre.split(' ');
            let contador = 0;
            let count = 0;
            let restante = '';
            let primero = '';
            for (const iterator of prue) {
              count++;
              contador = contador + iterator.length + 1;
              if (contador >= 40) {
                restante = restante + ' ' + iterator;
              }else {
                if (count === 1) {
                primero =  iterator;
                }
                else{
                primero = primero + ' ' + iterator;
                }
              }
              console.log(count);
            }
            doc.text(this.convertirMayuscula(primero), 2, numerador + 2, {align: 'left'});
            doc.text(this.convertirMayuscula(restante), 2, numerador + 4, {align: 'left'});
            console.log('1' + primero, '2' + restante);
            numerador = numerador + 4;
            }else {
            doc.text((this.convertirMayuscula(venta.cliente.nombre)), 2, numerador + 2, {align: 'left'});
            numerador = numerador + 2;
            }
          if (venta.cliente.direccion && venta.cliente.direccion.length  >= 40){
            const prue = venta.cliente.direccion.split(' ');
            let contador = 0;
            let count = 0;
            let restante = '';
            let primero = '';
            for (const iterator of prue) {
              count++;
              contador = contador + iterator.length + 1;
              if (contador >= 40) {
                restante = restante + ' ' + iterator;
              }else {
                if (count === 1) {
                primero =  iterator;
                }
                else{
                primero = primero + ' ' + iterator;
                }
              }
              console.log(count);
            }
            doc.text('Direccion:', 2, numerador + 2, {align: 'left'});
            doc.text(this.convertirMayuscula(primero), 2, numerador + 4, {align: 'left'});
            doc.text(this.convertirMayuscula(restante), 2, numerador + 6, {align: 'left'});
            console.log('1' + primero, '2' + restante);
            numerador = numerador + 6;
            }else if (venta.cliente.direccion) {
              doc.text('Direccion:', 2,  numerador + 2, {align: 'left'});
              doc.text((this.convertirMayuscula(venta.cliente.direccion)), 2,  numerador + 4, {align: 'left'});
              numerador = numerador + 4;
            }
          // tslint:disable-next-line:max-line-length
          doc.text('Fecha: ' + formatearDateTime('DD/MM/YYYY', venta.fechaEmision) + '  ' + 'Hora: ' + formatearDateTime('HH:mm a', venta.fechaEmision), 22.5, numerador + 3, {align: 'center'});
          doc.setFontSize(5);
          index = numerador + 5;
          for (const c of venta.listaItemsDeVenta) {
            doc.text( '__________________________________________', 22.5, index, {align: 'center'});
            index = index + 3;
            if (c.producto.nombre.length > 40) {
              doc.text(c.producto.nombre.toUpperCase().slice(0, 38), 2, index);
              doc.text(c.producto.nombre.toUpperCase().slice(38, c.producto.nombre.length), 2, index + 2);
              index = index + 2;
            } else {
              doc.text(c.producto.nombre.toUpperCase(), 2, index);
            }
            // tslint:disable-next-line:max-line-length
            // tslint:disable-next-line:max-line-length
            doc.text( c.cantidad.toFixed(2) + '    ' + c.medida + '      ' + c.precio.toFixed(2), 2, index + 3, {align: 'justify'});
            doc.text((c.totalxprod).toFixed(2), 43, index + 3, {align: 'right'} );

            doc.text( '__________________________________________', 22.5, index +  3, {align: 'center'});
            index = index + 3;
          }
          doc.text('OP. GRAVADAS:', 2, index + 3, {align: 'left'});
          doc.text( (venta.totalPagarVenta / 1.18).toFixed(2), 43, index + 3, {align: 'right'});
          doc.text('OP. INAFECTA:', 2, index + 5, {align: 'left'});
          doc.text( (0).toFixed(2), 43, index + 5, {align: 'right'});
          doc.text('OP. EXONERADA:', 2, index + 7, {align: 'left'});
          doc.text( (0).toFixed(2), 43, index + 7, {align: 'right'});
          doc.text('OP. GRATUITA', 2, index + 9, {align: 'left'});
          doc.text( (0).toFixed(2), 43, index + 9, {align: 'right'});
          doc.text('OP. EXPORTACIÓN', 2, index + 11, {align: 'left'});
          doc.text( (0).toFixed(2), 43, index + 11, {align: 'right'});
          doc.text('DESCUENTO', 2, index + 13, {align: 'left'});
          doc.text(venta.descuentoVenta ? (venta.descuentoVenta).toFixed(2) : '0.00', 43, index + 13, {align: 'right'});
          doc.text('I.G.V. (18%)', 2, index + 15, {align: 'left'});
          doc.text( (this.calcularIGVincluido(venta.totalPagarVenta)).toFixed(2), 43, index + 15, {align: 'right'});
          doc.text('ICBP(0.30)', 2, index + 17, {align: 'left'});
          doc.text(venta.cantidadBolsa ? (venta.cantidadBolsa * 0.30).toFixed(2) : '0.00', 43, index + 17, {align: 'right'});
          doc.text('I.S.C.', 2, index + 19, {align: 'left'});
          doc.text( (0).toFixed(2), 43, index + 19, {align: 'right'});
          doc.text( '__________________________________________', 22.5, index + 19, {align: 'center'});
          index = index + 19;
          doc.text('TOTAL IMPORTE:', 2, index + 3, {align: 'left'});
          doc.text('s/ ' + venta.totalPagarVenta.toFixed(2), 43, index + 3, {align: 'right'});
          doc.setFontSize(3);
          // doc.text('SON ' + this.NumeroALetras(this.venta.totalPagarVenta), 2, index + 5, {align: 'left'});
          doc.text(MontoALetras(venta.totalPagarVenta), 2, index + 5, {align: 'left'});
          doc.setFontSize(4);
          doc.text('Vendedor: ' + this.convertirMayuscula(venta.vendedor.nombre), 2, index + 7, {align: 'left'});
          doc.text('Forma de Pago: ' + this.convertirMayuscula(venta.tipoPago) , 2, index + 9, {align: 'left'});
          doc.addImage(qr, 'JPEG', 15, index + 10, 15, 15);
          index = index + 25;
          doc.text(this.generarmensaje(typoAccion, venta.estadoVenta), 22.5, index + 2, {align: 'center'});
          index = index + 2;
          doc.setFontSize(4);
          // tslint:disable-next-line:max-line-length
          doc.text('Representación impresa del comprobante de pago\r de Factura Electrónica, esta puede ser consultada en\r' + this.urlFacturacion + '/buscar \r Pasado los 30 días, no hay lugar a reclamos \r NO ACEPTAMOS DEVOLUCIONES', 22.5, index + 3, {align: 'center'});
          doc.text('GRACIAS POR SU COMPRA', 22.5, index + 12, {align: 'center'});
          // doc.save('tiket' + '.pdf');
          if (typoAccion === 'descargar' ) {
            doc.save(venta.serieComprobante + '-' + venta.numeroComprobante + '.pdf');
          }
          doc.autoPrint();
          // window.open(doc.output('bloburl').toString(), '_blank');
          // doc.output('dataurlnewwindow');
          // IMPRIME EN LA MISMA PAGINA
          const hiddFrame = document.createElement('iframe');
          hiddFrame.style.position = 'fixed';
          hiddFrame.style.width = '1px';
          hiddFrame.style.height = '1px';
          hiddFrame.style.opacity = '0.01';
          const isSafari = /^((?!chrome|android).)*safari/i.test(window.navigator.userAgent);
          if (isSafari) {
            // fallback in safari
            hiddFrame.onload = () => {
              try {
                hiddFrame.contentWindow.document.execCommand('print', false, null);
              } catch (e) {
                hiddFrame.contentWindow.print();
              }
            };
          }
          hiddFrame.src = doc.output('bloburl').toString();
          document.body.appendChild(hiddFrame);
          break;
        }
        case 'n. venta': {
          // tslint:disable-next-line:no-shadowed-variable
          let index = 39;
          // tslint:disable-next-line:no-shadowed-variable
          const doc = new jsPDF( 'p', 'mm', [45, index  + (venta.listaItemsDeVenta.length * 7) + 9 + 24 + 12]);
          doc.addImage(this.LogoEmpresa, 'JPEG', 11, 1, 22, 8);
          doc.setFont('helvetica');
          doc.setFontSize(5.4);
          doc.text(this.nombreEmpresa, 22.5, 12, {align: 'center'});
          doc.text(GENERAL_CONFIG.sedes[this.sede].direccion.direccionCorta, 22.5, 14, {align: 'center'});
          doc.setFontSize(6);
          doc.text(GENERAL_CONFIG.sedes[this.sede].direccion.referencia, 22.5, 16, {align: 'center'});
          doc.text('Telefono: ' + GENERAL_CONFIG.sedes[this.sede].telefono, 22.5, 19, {align: 'center'});
          doc.text('Ruc: ' + this.RUC, 22.5, 21, {align: 'center'});
          doc.text('Nota de Venta electrónica', 22.5, 25, {align: 'center'});
          // tslint:disable-next-line:max-line-length
          doc.text(venta.serieComprobante + '-' + this.digitosFaltantes('0', (8 - venta.numeroComprobante.length)) + venta.numeroComprobante, 22.5, 27, {align: 'center'});
          doc.text(venta.cliente.tipoDoc.toUpperCase() + ': ' + venta.cliente.numDoc , 22.5, 31, {align: 'center'});
          doc.text( 'Cliente:', 22.5, 33, {align: 'center'});
          doc.text( this.convertirMayuscula(venta.cliente.nombre), 22.5, 35, {align: 'center'});
          // tslint:disable-next-line:max-line-length
          doc.text('Fecha: ' + formatearDateTime('DD/MM/YYYY', venta.fechaEmision) + '  ' + 'Hora: ' + formatearDateTime('HH:mm a', venta.fechaEmision), 22.5, 37, {align: 'center'});
          doc.setFontSize(5);

          for (const c of venta.listaItemsDeVenta) {
            doc.text( '__________________________________________', 22.5, index, {align: 'center'});
            index = index + 3;
            if (c.producto.nombre.length > 40) {
              doc.text(c.producto.nombre.toUpperCase().slice(0, 38), 2, index);
              doc.text(c.producto.nombre.toUpperCase().slice(38, c.producto.nombre.length), 2, index + 2);
              index = index + 2;
            } else {
              doc.text(c.producto.nombre.toUpperCase(), 2, index);
            }
            // tslint:disable-next-line:max-line-length
            // tslint:disable-next-line:max-line-length
            doc.text( c.cantidad.toFixed(2) + '    ' + c.medida + '      ' + c.precio.toFixed(2), 2, index + 3, {align: 'justify'});
            doc.text((c.totalxprod).toFixed(2), 43, index + 3, {align: 'right'} );

            doc.text( '__________________________________________', 22.5, index +  3, {align: 'center'});
            index = index + 3;
          }
          if (venta.bolsa) {
            console.log(venta.bolsa, venta.cantidadBolsa);
            doc.text('BOLSA PLASTICA ', 2, index + 3);
            // tslint:disable-next-line:max-line-length
            doc.text( venta.cantidadBolsa.toFixed(2) + '    ' + 'Unidad' + '      ' + (0.3).toFixed(2), 2, index + 5, {align: 'justify'});
            doc.text((venta.cantidadBolsa * 0.30).toFixed(2), 43, index + 5, {align: 'right'} );
            // doc.text((this.cantidadBolsa * 0.3).toFixed(2), 43, index + 3, {align: 'right'});
            doc.text( '__________________________________________', 22.5, index +  5, {align: 'center'});
            index = index + 5;
          }
          if (venta.descuentoVenta > 0) {
            doc.text('SubTotal: S/ ', 35, index + 3, {align: 'right'});
            doc.text((venta.montoNeto + (venta.cantidadBolsa * 0.30)).toFixed(2), 43, index + 3, {align: 'right'});
            doc.text('Descuento: S/ ', 35, index + 5, {align: 'right'});
            doc.text(venta.descuentoVenta.toFixed(2), 43, index + 5, {align: 'right'});
            index = index + 4;
          }
          doc.text('Importe Total: S/ ', 35, index + 3, {align: 'right'});
          doc.text(venta.totalPagarVenta.toFixed(2), 43, index + 3, {align: 'right'});
          const vuelto = venta.montoPagado - venta.totalPagarVenta;
          if ((vuelto) > 0) {
            doc.text('Vuelto: S/ ', 35, index + 5, {align: 'right'});
            doc.text((vuelto).toFixed(2), 43, index + 5, {align: 'right'});
          }
          doc.setFontSize(3.5);
          // doc.text('SON ' + this.NumeroALetras(this.venta.totalPagarVenta), 2, index + 9, {align: 'left'});
          doc.text(MontoALetras(venta.totalPagarVenta), 2, index + 7, {align: 'left'});
          doc.setFontSize(4);
          doc.text('Vendedor: ' + this.convertirMayuscula(venta.vendedor.nombre), 2, index + 9, {align: 'left'});
          // doc.text(this.venta.vendedor.nombre.toUpperCase(), 43, index + 11, {align: 'right'});

          doc.text('Forma de Pago: ' + this.convertirMayuscula(venta.tipoPago) , 2, index + 11, {align: 'left'});

          doc.setFontSize(5);
          // doc.text('===== COPIA DE COMPROBANTE =====', 22.5, index + 15, {align: 'center'});
          doc.text(this.generarmensaje(typoAccion, venta.estadoVenta), 22.5, index + 15, {align: 'center'});

          doc.text('GRACIAS POR SU PREFERENCIA', 22.5, index + 19, {align: 'center'}); // 13
          doc.text('DOCUMENTO NO VALIDO PARA SUNAT', 22.5, index + 21, {align: 'center'});
          doc.text('RECLAME SU COMPROBANTE', 22.5, index + 23, {align: 'center'});
          doc.text('VERIFIQUE SU COMPRA \r NO SE ACEPTAN DEVOLUCIONES', 22.5, index + 25, {align: 'center'});
          doc.text( '__________________________________________', 22.5, index + 28, {align: 'center'});
          index = index + 26;
          // doc.text('EL VETERINARIO TE RECUERDA:', 2, index + 3, {align: 'left'});
          // doc.text('-Desparasitar a tu mascota cada 2 meses', 2, index + 6, {align: 'left'});
          // doc.text('-Completar todas sus vacunas', 2, index + 8, {align: 'left'});
          // doc.text('-Cuida el aseo e higiene de tu engreido', 2, index + 10, {align: 'left'});
          if (typoAccion === 'descargar' ) {
            doc.save(venta.serieComprobante + '-' + venta.numeroComprobante + '.pdf');
          }

          doc.autoPrint();
          // doc.output('datauristring');
          // window.open(doc.output('bloburl').toString(), '_blank');
          // IMPRIME EN LA MISMA PAGINA
          const hiddFrame = document.createElement('iframe');
          hiddFrame.style.position = 'fixed';
          hiddFrame.style.width = '1px';
          hiddFrame.style.height = '1px';
          hiddFrame.style.opacity = '0.01';
          const isSafari = /^((?!chrome|android).)*safari/i.test(window.navigator.userAgent);
          if (isSafari) {
            // fallback in safari
            hiddFrame.onload = () => {
              try {
                hiddFrame.contentWindow.document.execCommand('print', false, null);
              } catch (e) {
                hiddFrame.contentWindow.print();
              }
            };
          }
          hiddFrame.src = doc.output('bloburl').toString();
          document.body.appendChild(hiddFrame);
          break;
        }
      }
    });
  }
  async generarComprobanteA4(venta: VentaInterface){
    this.generarQR(this.RUC +  '|'  + '03' +  '|' + venta.serieComprobante +  '|' + venta.numeroComprobante +  '|' +
        venta.totalPagarVenta +  '|' + venta.fechaEmision +  '|' + venta.cliente.numDoc);
    await this.obtenerProductosVenta(venta.idListaProductos).then((datos: ItemDeVentaInterface[]) => {
      console.log(datos);
      venta.listaItemsDeVenta =  datos;
      const arrayProductos = [];
      // tslint:disable-next-line:no-shadowed-variable
      for (const data of datos) {
        console.log('datos de productos', data);
        let formato: any;
        formato = [
          data.cantidad,
          this.convertirMayuscula(data.producto.nombre),
          data.producto.precio.toFixed(2),
          data.totalxprod.toFixed(2)
        ];
        arrayProductos.push(formato);
      }
      const tipoComprobante = this.obtenerTipoComprobante(venta.serieComprobante);
      console.log(tipoComprobante);
      console.log(venta);
      const qr = this.getImage();
      const doc = new jsPDF('portrait', 'px', 'a4') as jsPDFWithPlugin;
      doc.setFont('Arial Narrow');
      // DIRECCIONES
      doc.setFontSize(8);
      doc.text(GENERAL_CONFIG.sedes[this.sede].direccion.direccionCorta, 200, 30, {align: 'center'} );
      doc.text(GENERAL_CONFIG.sedes[this.sede].direccion.referencia, 200, 37, {align: 'center'} );
      doc.text('Telefono: ' + GENERAL_CONFIG.sedes[this.sede].telefono, 200, 44, {align: 'center'} );
      doc.text('Email: ' + GENERAL_CONFIG.datosEmpresa.email , 200, 51, {align: 'center'} );
      doc.text( GENERAL_CONFIG.datosEmpresa.dominio, 200, 58, {align: 'center'} );
      const index = 100;
      doc.setFont('Arial Narrow');
      doc.setFontSize(11);
      // CUADRO
      doc.rect(300, 20, 130, 90); // empty square
      doc.text('R.U.C. ' + this.RUC, 365, 30, {align: 'center'} );
      doc.text(venta.tipoComprobante.toUpperCase() + ' ELECTRONICA', 365, 40, {align: 'center'} );
      doc.text(venta.serieComprobante + venta.numeroComprobante, 365, index , {align: 'center'} );
      doc.addImage(qr, 'JPEG', 340, 43, 50, 50 );
      // PRIMERA COLUMNA
      doc.addImage(this.LogoEmpresa, 'JPEG', 20, 20, index, index / 2);
      doc.text('FECHA ', 20, index - 20);
      doc.text(venta.cliente.tipoDoc.toUpperCase(), 20, index - 10);
      doc.text('SR (ES) ', 20, index);
      doc.text('DIRECCIÓN ', 20, index + 10);
      // tslint:disable-next-line:max-line-length
      doc.text(formatearDateTime('DD/MM/YYYY', venta.fechaEmision) + '  '  + formatearDateTime('HH:mm a', venta.fechaEmision), 300, index + 20);
      // DATOS
      doc.text( formatearDateTime('DD/MM/YYYY', venta.fechaEmision), 70, index - 20);
      doc.text(venta.cliente.numDoc, 70, index - 10 );
      doc.text(venta.cliente.nombre ? this.convertirMayuscula(venta.cliente.nombre) : '', 70, index);
      doc.text(venta.cliente.direccion ? this.convertirMayuscula(venta.cliente.direccion) : '', 70, index + 10);
      // SEGUNDA COLUMNA
      doc.text('TÉRMINO ', 200, index - 20);
      doc.text('VENDEDOR ', 200, index - 10);
      // DATOS
      doc.text(this.convertirMayuscula(venta.tipoPago), 250, index - 20);
      doc.text(this.convertirMayuscula(venta.vendedor.nombre) , 250, index - 10);
      doc.autoTable({
        head: [['CANT.', 'DESCRIPCIÓN', 'PRECIO UNIT.', 'TOTAL']],
        startY: index + 30,
        body: arrayProductos,
        columnStyles: {
          0: { halign: 'center', cellWidth: 40 },
          1: { halign: 'left' },
          2: { halign: 'right', cellWidth: 70 } ,
          3: { halign: 'right', cellWidth: 70 }
        },
        theme: 'plain',
        margin: {left: 20, right: 20},
        styles: { // Defaul style
          lineWidth: 0.01,
          lineColor: 0,
          halign: 'center',
          valign: 'middle',
          overflow: 'linebreak'
      },
      }, );
      doc.text(MontoALetras(venta.totalPagarVenta), 20, index + 50 + (arrayProductos.length * 25), {align: 'left'});
      doc.autoTable({
        head: [[null, 'VALOR DE LA VENTA', 'DESCUENTO', 'I.G.V.', 'TOTAL ' + venta.tipoComprobante.toUpperCase()]],
        startY: index + 60 + (arrayProductos.length * 25),
        body: [
          ['NETO A PAGAR',
            'S/ ' + (venta.totalPagarVenta / 1.18).toFixed(2),
            'S/ ' + venta.descuentoVenta.toFixed(2),
            'S/ ' + (this.calcularIGVincluido(venta.totalPagarVenta)).toFixed(2),
            'S/ ' + venta.totalPagarVenta.toFixed(2)]],
        columnStyles: {
          0: { halign: 'center', fontStyle: 'bold'},
          1: { halign: 'center', cellWidth: 100 },
          2: { halign: 'center', cellWidth: 70 },
          3: { halign: 'center', cellWidth: 70 } ,
          4: { halign: 'center', cellWidth: 70 }
        },
        theme: 'plain',
        margin: {left: 20, right: 20},
        styles: { // Defaul style
          lineWidth: 0.01,
          lineColor: 0,
          halign: 'center',
          valign: 'middle',
          overflow: 'linebreak'
      },
      }, );
      doc.setFont('Arial Narrow');
      doc.setFontSize(11);
      // tslint:disable-next-line:max-line-length
      doc.text('Representación Impresa de ' + this.convertirMayuscula(venta.tipoComprobante) + ' Electrónica' , 20, index + 35 + 70 + (arrayProductos.length * 25));
      // tslint:disable-next-line:max-line-length
      doc.text('Para consultar el documento ingrese a: '  + this.urlFacturacion + '/buscar' , 20, index + 35 + 80 + (arrayProductos.length * 25));




      window.open(doc.output('bloburl').toString(), '_blank');
    });

  }
  descargarComprobante(venta){
    console.log('venta', venta.fechaEmision);
    // venta.fechaEmision =;
    this.generarComprobante(venta, 'descargar');
  }



}
