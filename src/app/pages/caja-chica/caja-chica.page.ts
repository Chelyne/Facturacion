import { Component, OnInit } from '@angular/core';
import { MenuController, ModalController, AlertController, PopoverController, LoadingController } from '@ionic/angular';
import { AbrirCerrarCajaPage } from '../../modals/abrir-cerrar-caja/abrir-cerrar-caja.page';
import { StorageService } from '../../services/storage.service';
import * as moment from 'moment';
import { DatePipe, formatDate } from '@angular/common';
import { ExportarPDFService } from '../../services/exportar-pdf.service';
// pdf
import 'jspdf-autotable';
import {UserOptions} from 'jspdf-autotable';
import { PoppoverEditarComponent } from '../../components/poppover-editar/poppover-editar.component';
import { isNullOrUndefined } from 'util';
import { CajaChicaInterface } from '../../models/CajaChica';
import { jsPDF } from 'jspdf';
import { redondeoDecimal, formatearDateTime } from 'src/app/global/funciones-globales';
import { ReportesService } from '../../services/reportes.service';
import { DataBaseService } from '../../services/data-base.service';
import { GlobalService } from 'src/app/global/global.service';
import { GENERAL_CONFIG } from '../../../config/apiPeruConfig';
import { VentaInterface } from 'src/app/models/venta/venta';
// tslint:disable-next-line:class-name
interface jsPDFWithPlugin extends jsPDF {
  autoTable: (options: UserOptions) => jsPDF;
 }

@Component({
  selector: 'app-caja-chica',
  templateUrl: './caja-chica.page.html',
  styleUrls: ['./caja-chica.page.scss'],
  providers: [
    DatePipe
  ]
})
export class CajaChicaPage implements OnInit {
  sede =  this.storage.datosAdmi.sede;
  rolDatosAdmi = this.storage.datosAdmi.rol;
  dniAdmi = this.storage.datosAdmi.dni;
  LogoEmpresa = GENERAL_CONFIG.datosEmpresa.logo;
  RUC = GENERAL_CONFIG.datosEmpresa.ruc;
  nombreEmpresa = GENERAL_CONFIG.datosEmpresa.razon_social;
  fechaActualFormateado = formatDate(new Date(), 'dd-MM-yyyy', 'en');

  listaCajaChica;
  nombreVendedor: string;

  datosReportePuntoVentaVendedor = [];
  datosReporteIngresoPagoVendedorDia = [];
  totalEfectivo = 0;
  totalTargeta = 0;
  totalGeneral = 0;
  totalEnCaja = 0;

  contadorConsultaProdcutos = 0;
  apilados = [];

  loading;
  sinDatos: boolean;
  constructor(
    private dataApi: DataBaseService,
    private globalSrv: GlobalService,
    private menuCtrl: MenuController,
    private excelService: ExportarPDFService,
    private alertCtrl: AlertController,
    private storage: StorageService,
    private datePipe: DatePipe,
    private popoverCtrl: PopoverController,
    private reportesservice: ReportesService,
    private modalController: ModalController,
    private loadingController: LoadingController) {
      this.listaCajaChicaSede(this.sede);
      this.nombreVendedor = this.storage.datosAdmi.nombre;
    }

  ngOnInit() {
    this.menuCtrl.enable(true);
  }
  listaCajaChicaSede(sede: string){
    this.dataApi.obtenerListaCajaChica(sede).subscribe(data => {
      if (data.length) {
        this.listaCajaChica = data;
        this.convertirFecha(this.listaCajaChica);
        this.sinDatos = false;
      } else {
        this.sinDatos = true;
      }
    });
  }

  convertirFecha(lista) {
    lista.forEach(element => {
      element.FechaConsulta = new Date(moment.unix(element.FechaApertura.seconds).format('D MMM YYYY H:mm'));
      element.FechaConsulta = formatDate(element.FechaConsulta, 'dd-MM-yyyy', 'en');
      element.FechaApertura = new Date(moment.unix(element.FechaApertura.seconds).format('D MMM YYYY H:mm'));
      element.FechaApertura = this.datePipe.transform(element.FechaApertura, 'dd/MM/yyyy HH:mm aa');
      if (element.FechaCierre ) {
        element.FechaCierre = new Date(moment.unix(element.FechaCierre.seconds).format('D MMM YYYY H:mm'));
        element.FechaCierre = this.datePipe.transform(element.FechaCierre, 'dd/MM/yyyy HH:mm aa');
      }
    });
  }

  async modalAperturaCajaChica(modoCaja: string, datos: CajaChicaInterface) {
    if (modoCaja === 'cerrar'){
      await this.ReporteProductosVendedorDia( datos, 'pdf');
      datos.saldoFinal = this.totalEnCaja;
    }
    const modal = await this.modalController.create({
      component: AbrirCerrarCajaPage,
      cssClass: 'my-custom-class',
      backdropDismiss: false,
      componentProps: {
        modo: modoCaja,
        datosCaja: datos
      }
    });
    return await modal.present();
  }

  async confirmarBorrarCaja(id) {
    const alert = await this.alertCtrl.create({
      cssClass: 'my-custom-class',
      header: 'Borrar Caja Chica POS',
      message: '¿Está seguro de borrar caja?',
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
            this.EliminarCaja( id);
          }
        }
      ]
    });
    await alert.present();
  }

  EliminarCaja(id: string) {
    this.dataApi.eliminarCajaChica(id).then(res => {
      this.globalSrv.presentToast('Eliminado Correctamente', {color: 'success', icon: 'checkmark-circle-outline', position: 'top'});
    }
    ).catch(() => {
      this.globalSrv.presentToast('No se pudo eliminar', {color: 'danger', icon: 'alert-circle-outline', position: 'top'});
    });
  }

  async presentLoading(mensaje: string) {
    this.loading = await this.loadingController.create({
      cssClass: 'my-custom-class',
      message: mensaje,
      duration: 90000
    });
    await this.loading.present();
  }

  async confirmarCerrarCaja(dataCaja: CajaChicaInterface) {
    const alert = await this.alertCtrl.create({
      cssClass: 'my-custom-class',
      header: 'Cerrar Caja Chica POS',
      message: '¿Está seguro de cerrar caja?',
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
          handler: async () => {
            this.modalAperturaCajaChica('cerrar', dataCaja);
          }
        }
      ]
    });
    await alert.present();
  }

  ReportePDFDiaIngresoEgreso(){
    this.presentLoading('Consultando datos... Espere Por Favor');
    const dia = formatDate(new Date(), 'dd-MM-yyyy', 'en');
    this.reportesservice.ReportePDFDiaIngresoEgreso(dia).then(() => {this.loading.dismiss(); });
  }
  async ReporteVentaGeneralDia(ev: any){
    const dia = formatDate(new Date(), 'dd-MM-yyyy', 'en');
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
      this.presentLoading('Consultando datos... Espere Por Favor');
      switch (data.action) {
        case 'a4': console.log('a4'); this.reportesservice.ReporteVentaDiaGeneralPDF(dia).then(() => {this.loading.dismiss(); }); break;
        case 'ticked': console.log('ticked'); this.reportesservice.ReporteTiket(dia).then(() => {this.loading.dismiss(); }); break;
      }
    }
  }

  async ReportePuntoVenta(datosCaja: CajaChicaInterface) {
    await this.presentLoading('Generando reporte...');
    console.log('fecha consulta', datosCaja.FechaConsulta , ' dni', datosCaja.dniVendedor);
    this.ConsultaPuntoVentaVendedor(datosCaja.FechaConsulta, datosCaja.id, 'ventas').then((data: any) => {
      this.loading.dismiss();
      const doc = new jsPDF('portrait', 'px', 'a4') as jsPDFWithPlugin;

      doc.setFontSize(18);
      doc.setFont('bold');
      doc.text('Reporte Punto de Venta', 120, 30);
      doc.addImage(this.LogoEmpresa, 'JPEG', 370, 20, 30, 15);
      doc.setLineWidth(0.5);
      doc.line(110, 35, 280, 35);
      doc.rect(30, 50, 387, 80); // empty square
      doc.setFontSize(12);

      doc.text( 'Empresa:', 40, 60);
      doc.text( 'RUC:', 40, 70);
      doc.text( 'Vendedor:', 40, 80);
      doc.text( 'Estado de Caja:', 40, 90);
      doc.text( 'Montos de operación:', 40, 100);
      doc.text( 'Apertura Caja:' + 'S./ ' + datosCaja.saldoInicial.toFixed(2), 40, 110);
      doc.text( 'Cierre Caja:' + 'S./ ' + datosCaja.saldoFinal.toFixed(2), 40, 120);

      doc.setFontSize(11);
      doc.text( this.nombreEmpresa, 75, 60);
      doc.text( this.RUC, 64, 70);
      doc.text( datosCaja.nombreVendedor.toUpperCase(), 81, 80);
      doc.text( datosCaja.estado, 98, 90);

      doc.setFontSize(12);
      doc.text( 'Fecha reporte: ' + datosCaja.FechaConsulta, 320, 60);
      doc.text( 'Establecimiento:', 185, 70);
      doc.text( 'Fecha y hora apertura:', 185, 80);
      doc.text( 'Fecha y hora cierre:', 185, 90);
      doc.text( 'TOTAL VENTAS: ' + 'S./ ' + (this.totalGeneral).toFixed(2), 185, 110);

      doc.setFontSize(11);
      doc.text(datosCaja.sede, 247, 70);
      doc.text( datosCaja.FechaApertura, 267, 80);
      doc.text( datosCaja.FechaCierre, 258, 90);
      const metodoPago = [
        [1, 'Efectivo', this.totalEfectivo.toFixed(2)],
        [2, 'Tarjeta de credito o debito', this.totalTargeta.toFixed(2)],
        [3, 'Total Ventas', this.totalGeneral.toFixed(2)],
      ];

      if (isNullOrUndefined(data)) {
      doc.text( 'No se encontraron registros.', 35, 150);
      } else {
        doc.autoTable({
            head: [['#', 'Descripción', 'suma']],
            body: metodoPago,
            startY: 150,
            theme: 'grid',
          });
        doc.autoTable({
          head: [['#', 'Tipo transacción', 'Tipo documento', 'Documento', 'Fecha emisión', 'Cliente' , 'N. Documento', 'Moneda', 'Total']],
          body: this.datosReportePuntoVentaVendedor,
          startY: 230,
          theme: 'grid',
        });
      }
      window.open(doc.output('bloburl').toString(), '_blank');
      // doc.save('reporte Punto de Venta ' + formatDate(new Date(), 'dd-MM-yyyy', 'en') + '.pdf');
    });
  }

  ConsultaPuntoVentaVendedor(dia: string, idCaja: string, tipo: string) {
    return this.dataApi.obtenerVentaPorDiaCajaChica(this.sede.toLowerCase(), dia, idCaja).then( (snapshot: any) => {
      this.datosReportePuntoVentaVendedor = [];
      if (snapshot.length === 0) {
        this.datosReportePuntoVentaVendedor = null;
      } else {
        this.totalEfectivo = 0;
        this.totalTargeta = 0;
        this.totalGeneral = 0;
        let contador = 0;
        snapshot.forEach(doc => {
          contador++;
          this.totalGeneral =  this.totalGeneral + doc.totalPagarVenta  ;

          if (doc.tipoPago === 'efectivo') {
          this.totalEfectivo =  this.totalEfectivo + doc.totalPagarVenta;
          }
          if (doc.tipoPago === 'tarjeta') {
          this.totalTargeta =  this.totalTargeta + doc.totalPagarVenta;
          }
          let formato: any;

          if (tipo === 'ventas'){
            formato = [
              contador,
              'Venta',
              doc.tipoComprobante.toUpperCase() || null,
              doc.serieComprobante + '-' + doc.numeroComprobante,
              doc.fechaEmision ? this.datePipe.transform(new Date(moment.unix(doc.fechaEmision.seconds)
                                                                  .format('D MMM YYYY H:mm')), 'short') : null,
              doc.cliente.nombre.toUpperCase() || null,
              doc.cliente.numDoc || null,
             'PEN',
             redondeoDecimal( doc.totalPagarVenta, 2).toFixed(2)
            ];
          }else if ( tipo === 'ventasMetodoPago'){
            formato = [
              contador,
              doc.fechaEmision ? this.datePipe.transform(new Date(moment.unix(doc.fechaEmision.seconds)
                                                                  .format('D MMM YYYY H:mm')), 'short') : null,
              doc.tipoComprobante.toUpperCase() || null,
              doc.serieComprobante + '-'  + doc.numeroComprobante,
              doc.tipoPago ? doc.tipoPago.toUpperCase() : null,
              'PEN',
              1,
              0.00,
              redondeoDecimal( doc.totalPagarVenta, 2).toFixed(2)

            ];

          }
          this.datosReportePuntoVentaVendedor.push(formato);
        });
      }
      return(this.datosReportePuntoVentaVendedor);
    });
  }

  async ReporteIngresoMetPagoVendedor(datosCaja: CajaChicaInterface) {
    await this.presentLoading('Generando reporte...');
    await this.ConsultaPuntoVentaVendedor(datosCaja.FechaConsulta, datosCaja.id, 'ventasMetodoPago').then(data => {
      const doc = new jsPDF('portrait', 'px', 'a4') as jsPDFWithPlugin;
      doc.setFontSize(16);
      doc.setFont('bold');
      doc.text('Resúmen de ingresos por métodos de pago', 100, 30);
      doc.addImage(this.LogoEmpresa, 'JPEG', 370, 20, 30, 15);
      doc.setLineWidth(0.5);
      doc.line(100, 35, 305, 35);
      doc.rect(30, 50, 387, 50); // empty square
      doc.setFontSize(12);

      doc.text( 'Empresa:', 40, 60);
      doc.text( 'RUC:', 40, 70);
      doc.text( 'Vendedor:', 40, 80);
      doc.text( 'Estado de Caja:', 40, 90);

      doc.setFontSize(11);
      // doc.setFont('default');
      doc.text( this.nombreEmpresa, 75, 60);
      doc.text( this.RUC, 64, 70);
      doc.text( datosCaja.nombreVendedor.toUpperCase(), 81, 80);
      doc.text( datosCaja.estado, 98, 90);

      doc.setFontSize(12);
      doc.text( 'Fecha reporte: ' + datosCaja.FechaConsulta, 320, 60);
      doc.text( 'Establecimiento:', 185, 70);
      doc.text( 'Fecha y hora apertura:', 185, 80);
      doc.text( 'Fecha y hora cierre:', 185, 90);

      doc.setFontSize(11);
      doc.text( datosCaja.sede, 247, 70);
      doc.text( datosCaja.FechaApertura, 267, 80);
      doc.text( datosCaja.FechaCierre, 258, 90);
      const metodoPago = [
        [1, 'Efectivo', this.totalEfectivo.toFixed(2)],
        [2, 'Tarjeta de credito o debito', this.totalTargeta.toFixed(2)],
        [3, 'TOTAL VENTAS', this.totalGeneral.toFixed(2)],
      ];
      if (isNullOrUndefined(data)) {
        doc.text( 'No se encontraron registros.', 35, 150);
        } else {
          doc.autoTable({
            head: [['#', 'Descripción', 'suma']],
            body: metodoPago,
            startY: 110,
            theme: 'grid',
          });
          doc.autoTable({
            head: [['#', 'Fecha y hora emisión', 'Tipo documento', 'Documento', 'Método de pago', 'Moneda', 'Importe', 'Vuelto', 'Monto']],
            body: this.datosReportePuntoVentaVendedor,
            startY: 190,
            theme: 'grid',
          });
        }
      this.loading.dismiss();
      window.open(doc.output('bloburl').toString(), '_blank');
      // doc.save('reporteIngresos' + datosCaja.FechaConsulta + '.pdf');
      });
  }
  consultaIngresoEgresoCajaChica(dia, idCaja: string) {
    console.log('INGRESOS EGRESOS', dia);

    let ingreso = 0;
    let egreso = 0;
    // tslint:disable-next-line:prefer-const
    let formatoEgresosCaja = [];
    return this.dataApi.obtenerIngresoEgresoDiaCaja(this.sede.toLowerCase(), dia, idCaja).then( (snapshot: any) => {
      console.log('datos ingresos', snapshot);
      if (snapshot.length === 0) {
        const juntos = {
          ingresos: 0,
          egresos: 0,
          formateadoIngresosCaja: []
        };
        return juntos;
      } else {
        let contador = 0;
        let formato1: any;
        snapshot.forEach(datos => {
          contador ++;
          if (datos.tipo === 'ingreso'){
            ingreso += parseFloat(datos.monto);
            } else if (datos.tipo === 'egreso') {
            egreso += parseFloat(datos.monto);
          }
          formato1 = [
            contador,
            datos.detalles.toUpperCase()  + '( ' + datos.nombreVendedor + ' ) ',
            1,
            datos.tipo ? datos.tipo.toUpperCase() : null,
            datos.monto ? parseFloat(datos.monto).toFixed(2) : null,
          ];
          formatoEgresosCaja.push(formato1);
        });
        const juntos = {
          ingresos: ingreso,
          egresos: egreso,
          formateadoIngresosCaja: formatoEgresosCaja
        };
        console.log('juntos', juntos);
        return juntos;
      }
    });

  }
// REPORTE DE PRODUCTOS CAJA CHICA
  async ReporteProductos(ev: any, item: CajaChicaInterface) {
    const popover = await this.popoverCtrl.create({
      component: PoppoverEditarComponent,
      event: ev,
      translucent: true,
      mode: 'ios',
      componentProps: {
        exportar: true
      }
    });
    await popover.present();

    const { data } = await popover.onWillDismiss();
    console.log(data);
    if (data) {
      switch (data.action) {
        case 'pdf': this.ReporteProductosVendedorDia( item, 'pdf'); break;
        case 'excel': this.ReporteProductosVendedorDia( item, 'excel'); break;
      }
    }
  }

  async ReporteProductosVendedorDia(datosCaja: CajaChicaInterface, formato: string) {
    await this.presentLoading('Generando reporte...');
    console.log('datos caja', datosCaja );
    const diaInicio = parseInt(datosCaja.FechaApertura.split('/', 1)[0], 10);
    const mesInicio = datosCaja.FechaApertura.split('/', 2)[1];
    const anioInicio = (datosCaja.FechaApertura.split('/', 3)[2]).split(' ', 1)[0];
    let diaFinal;
    let mesFinal;
    let anioFinal;
    if (datosCaja.FechaCierre) {
      diaFinal = parseInt(datosCaja.FechaCierre.split('/', 1)[0], 10);
      mesFinal = datosCaja.FechaCierre.split('/', 2)[1];
      anioFinal = (datosCaja.FechaCierre.split('/', 3)[2]).split(' ', 1)[0];
    } else {
      diaFinal = parseInt(formatearDateTime('DD/MM/YYYY').split('/', 1)[0], 10);
      mesFinal = formatearDateTime('DD/MM/YYYY').split('/', 2)[1];
      anioFinal = (formatearDateTime('DD/MM/YYYY').split('/', 3)[2]);
    }
    console.log('INCIIO: ', diaInicio, mesInicio, anioInicio);
    console.log('FINAL: ', diaFinal, mesFinal, anioFinal);
    if (parseInt(anioFinal, 10)  > parseInt(anioInicio, 10)) {
      if (parseInt(mesInicio, 10) === 12 && parseInt(mesFinal, 10) === 1) {
        let listaFinalProductos = [];
        let listaFinalVentas = [];
        let ingresos1 = 0;
        let egresos1 = 0;
        let formateadoIngresosCaja1 = [];
        for (let index = diaInicio; index <= 31; index++) {
          // tslint:disable-next-line:max-line-length
          const newFechaConsulta = (index <= 9 ? '0' + index : index) + '-' + mesInicio + '-' + anioInicio;
          console.log('Consultar: ', newFechaConsulta.toString());
          const dataIngresos = await this.consultaIngresoEgresoCajaChica(newFechaConsulta, datosCaja.id);
          const listaProductos = await this.ConsultaRepProductosVendedorDia(newFechaConsulta.toString(), datosCaja.id, formato, datosCaja);
          console.log('tenemos: ', listaProductos);
          listaFinalProductos = listaFinalProductos.concat(listaProductos.productos);
          listaFinalVentas = listaFinalVentas.concat(listaProductos.listaDeVentas);

          // ingresos egresos
          ingresos1 += dataIngresos.ingresos;
          egresos1 += dataIngresos.egresos;
          formateadoIngresosCaja1 = formateadoIngresosCaja1.concat(dataIngresos.formateadoIngresosCaja);
        }
        for (let index = 1; index <= diaFinal; index++) {
          // tslint:disable-next-line:max-line-length
          const newFechaConsulta = (index <= 9 ? '0' + index : index) + '-' + mesFinal + '-' + anioFinal;
          console.log('Consultar: ', newFechaConsulta.toString());
          const dataIngresos = await this.consultaIngresoEgresoCajaChica(newFechaConsulta, datosCaja.id);
          const listaProductos = await this.ConsultaRepProductosVendedorDia(newFechaConsulta.toString(), datosCaja.id, formato, datosCaja);
          console.log('tenemos: ', listaProductos);
          listaFinalProductos = listaFinalProductos.concat(listaProductos.productos);
          listaFinalVentas = listaFinalVentas.concat(listaProductos.listaDeVentas);

          // ingresos egresos
          ingresos1 += dataIngresos.ingresos;
          egresos1 += dataIngresos.egresos;
          formateadoIngresosCaja1 = formateadoIngresosCaja1.concat(dataIngresos.formateadoIngresosCaja);
        }
        console.log(listaFinalProductos, listaFinalVentas);
        // tslint:disable-next-line:max-line-length
        await this.crearArchivoExportar(datosCaja, formato, listaFinalProductos, listaFinalVentas, {ingresos: ingresos1, egresos: egresos1, formateadoIngresosCaja: formateadoIngresosCaja1});
      } else {
        this.globalSrv.presentToast('Ya no puedes sacar un reporte por el tiempo prolongado', {color: 'danger'});
      }
    } else if (parseInt(anioFinal, 10)  === parseInt(anioInicio, 10)) {
      if (parseInt(mesFinal, 10)  > parseInt(mesInicio, 10)) {
        let listaFinalProductos = [];
        let listaFinalVentas = [];
        let ingresos1 = 0;
        let egresos1 = 0;
        let formateadoIngresosCaja1 = [];
        for (let index = diaInicio; index <= 31; index++) {
          // tslint:disable-next-line:max-line-length
          const newFechaConsulta = (index <= 9 ? '0' + index : index) + '-' + mesInicio + '-' + anioInicio;
          console.log('Consultar: ', newFechaConsulta.toString());
          const dataIngresos = await this.consultaIngresoEgresoCajaChica(newFechaConsulta, datosCaja.id);
          const listaProductos = await this.ConsultaRepProductosVendedorDia(newFechaConsulta.toString(), datosCaja.id, formato, datosCaja);
          console.log('tenemos: ', listaProductos);
          listaFinalProductos = listaFinalProductos.concat(listaProductos.productos);
          listaFinalVentas = listaFinalVentas.concat(listaProductos.listaDeVentas);

          // ingresos egresos
          ingresos1 += dataIngresos.ingresos;
          egresos1 += dataIngresos.egresos;
          formateadoIngresosCaja1 = formateadoIngresosCaja1.concat(dataIngresos.formateadoIngresosCaja);
        }
        for (let index = 1; index <= diaFinal; index++) {
          // tslint:disable-next-line:max-line-length
          const newFechaConsulta = (index <= 9 ? '0' + index : index) + '-' + mesFinal + '-' + anioFinal;
          console.log('Consultar: ', newFechaConsulta.toString());
          const dataIngresos = await this.consultaIngresoEgresoCajaChica(newFechaConsulta, datosCaja.id);
          const listaProductos = await this.ConsultaRepProductosVendedorDia(newFechaConsulta.toString(), datosCaja.id, formato, datosCaja);
          console.log('tenemos: ', listaProductos);
          listaFinalProductos = listaFinalProductos.concat(listaProductos.productos);
          listaFinalVentas = listaFinalVentas.concat(listaProductos.listaDeVentas);

          // ingresos egresos
          ingresos1 += dataIngresos.ingresos;
          egresos1 += dataIngresos.egresos;
          formateadoIngresosCaja1 = formateadoIngresosCaja1.concat(dataIngresos.formateadoIngresosCaja);
        }
        console.log(listaFinalProductos, listaFinalVentas);
        // tslint:disable-next-line:max-line-length
        await this.crearArchivoExportar(datosCaja, formato, listaFinalProductos, listaFinalVentas, {ingresos: ingresos1, egresos: egresos1, formateadoIngresosCaja: formateadoIngresosCaja1});
      } else if (parseInt(mesFinal, 10)  === parseInt(mesInicio, 10)) {
        let listaFinalProductos = [];
        let listaFinalVentas = [];
        let ingresos1 = 0;
        let egresos1 = 0;
        let formateadoIngresosCaja1 = [];
        for (let index = diaInicio; index <= diaFinal; index++) {
          // tslint:disable-next-line:max-line-length
          const newFechaConsulta = (index <= 9 ? '0' + index : index) + '-' + mesInicio + '-' + anioInicio;
          console.log('Consultar: ', newFechaConsulta.toString());
          const dataIngresos = await this.consultaIngresoEgresoCajaChica(newFechaConsulta, datosCaja.id);
          const listaProductos = await this.ConsultaRepProductosVendedorDia(newFechaConsulta.toString(), datosCaja.id, formato, datosCaja);
          console.log('tenemos: ', listaProductos);
          listaFinalProductos = listaFinalProductos.concat(listaProductos.productos);
          listaFinalVentas = listaFinalVentas.concat(listaProductos.listaDeVentas);

          // ingresos egresos
          ingresos1 += dataIngresos.ingresos;
          egresos1 += dataIngresos.egresos;
          formateadoIngresosCaja1 = formateadoIngresosCaja1.concat(dataIngresos.formateadoIngresosCaja);
        }
        console.log(listaFinalProductos, listaFinalVentas);
        // tslint:disable-next-line:max-line-length
        await this.crearArchivoExportar(datosCaja, formato, listaFinalProductos, listaFinalVentas, {ingresos: ingresos1, egresos: egresos1, formateadoIngresosCaja: formateadoIngresosCaja1});
      }
    }
    this.loading.dismiss();
    console.log(diaInicio, ' - ', diaFinal);
    // await this.ConsultaRepProductosVendedorDia(datosCaja.FechaConsulta, datosCaja.id, formato, datosCaja)
    // .then( async listaProductos => {
    //   console.log('datos obtenidos', listaProductos);
    //   await this.crearArchivoExportar(datosCaja, formato, listaProductos.productos, listaProductos.listaDeVentas);
    // });
  }

  async ConsultaRepProductosVendedorDia(dia: string, idCajaChica: string, extencionDoc: string, datosCaja: CajaChicaInterface) {
    let productosArray = [];
    return await  this.dataApi.obtenerVentaPorDiaCajaChica(this.sede.toLowerCase(), dia, idCajaChica)
    .then( async (listaVentas: VentaInterface[]) => {
      if (!listaVentas.length) {
        productosArray = [];
        // this.crearArchivoExportar(datosCaja, extencionDoc, null, null); // no hay productos
        const juntos = {
          productos: productosArray,
          listaDeVentas: []
        };
        return (juntos);

      } else {
        for (const venta of listaVentas) {
          if (venta.estadoVenta !== 'anulado'){
            await this.dataApi.obtenerProductosDeVenta(venta.idListaProductos, this.sede ).then( productoVenta => {
              const produtosformteados: any[] = [];
              for (const producto of productoVenta) {
                produtosformteados.push({
                  serieComprobante: venta.serieComprobante + '-'  + venta.numeroComprobante, ... producto
                });
              }
              productosArray = [...productosArray, ... produtosformteados];
            });
          }
        }
        const juntos = {
          productos: productosArray,
          listaDeVentas: listaVentas
        };
        return (juntos);
      }
    });

  }

  async crearArchivoExportar(datosCaja: CajaChicaInterface, formato: string, productos: any, ventas: any, datosIngresos: any) {
      if (formato === 'pdf') {
        if (datosIngresos) {
        console.log('formato pdf');
        // let ingreso = 0;
        // let egreso = 0;
        let totalVentas = 0;
        let totalAnulados = 0;
        let descuento = 0;
        let totalEfectivo = 0;
        let totalETarjeta = 0;
        const doc = new jsPDF('portrait', 'px', 'a4') as jsPDFWithPlugin;
        doc.setFontSize(16);
        doc.setFont('bold');
        doc.text('Resúmen de ingresos por métodos de pago', 100, 30);
        doc.addImage(this.LogoEmpresa, 'JPEG', 370, 20, 30, 15);
        doc.setLineWidth(0.5);
        doc.line(100, 35, 305, 35);
        doc.rect(30, 50, 387, 80); // empty square
        doc.setFontSize(12);
        doc.text( 'Empresa: ' + this.nombreEmpresa, 40, 60);
        doc.text( 'RUC: ' + this.RUC, 40, 70);
        doc.text( 'Vendedor: ' + datosCaja.nombreVendedor, 40, 80);
        doc.text( 'Estado de Caja: ' + datosCaja.estado, 40, 90);
        doc.setFontSize(11);
        // doc.setFont('default');
        // doc.text( this.nombreEmpresa, 75, 60);
        // doc.text( this.RUC, 64, 70);
        // doc.text( datosCaja.nombreVendedor, 81, 80);
        // doc.text( datosCaja.estado, 98, 90);
        doc.setFontSize(12);
        doc.text( 'Fecha reporte: ' + datosCaja.FechaConsulta, 320, 60);
        doc.text( 'Hora: ' + formatDate(new Date(), 'HH:mm aa', 'en'), 320, 70);
        doc.text( 'Establecimiento:', 185, 70);
        doc.text( 'Fecha y hora apertura:', 185, 80);
        doc.text( 'Fecha y hora cierre:', 185, 90);
        doc.setFontSize(11);
        doc.text( datosCaja.sede, 247, 70);
        doc.text( datosCaja.FechaApertura, 267, 80);
        doc.text( datosCaja.FechaCierre ? datosCaja.FechaCierre : 'Aun no cerrado', 258, 90);
        doc.text( 'Ingresos: ' + datosIngresos.ingresos.toFixed(2), 40, 110);
        doc.text( 'Egresos: ' + datosIngresos.egresos.toFixed(2), 185, 110);

        if (!productos.length) {
          this.totalEnCaja = datosCaja.saldoInicial + (datosIngresos.ingresos - datosIngresos.egresos ) - totalETarjeta;
          doc.text( 'Apertura Caja: ' + datosCaja.saldoInicial.toFixed(2), 40, 100);
          doc.text( 'Cierre Caja: ' + this.totalEnCaja, 185, 100);
          doc.text( 'TOTAL CAJA: ' + (this.totalEnCaja).toFixed(2) ,
               300, 120);
          if (datosIngresos.formateadoIngresosCaja.length) {
            doc.autoTable({
              head: [['#', 'Descripción', 'cantidad', 'Tipo', 'Monto']],
              body: datosIngresos.formateadoIngresosCaja,
              startY: 140,
              theme: 'grid',
            });

          }else{
            doc.text( 'No se encontraron registros de Productos, Ingresos y Egresos.', 35, 125);
          }
          //   console.log('entra cuando hay ingresos y no hay productos');
          //   let contador = 0;
          //   ingresos.forEach(datos => {
          //     console.log('.......', datos.dniVendedor, datosCaja.dniVendedor);
          //     if (datos.tipo === 'ingreso'){
          //       if (datos.dniVendedor === datosCaja.dniVendedor){
          //         ingreso += parseFloat(datos.monto);
          //         contador++ ;
          //         let formato1: any;
          //         formato1 = [
          //           contador,
          //           datos.nombreVendedor ? datos.nombreVendedor.toUpperCase() : null,
          //           datos.dniVendedor ? datos.dniVendedor.toUpperCase() : null,
          //           datos.tipo ? datos.tipo.toUpperCase() : null,
          //           datos.detalles ? datos.detalles.toUpperCase() : null,
          //           datos.monto ? parseFloat(datos.monto) : null,
          //         ];
          //         this.datosReporteIngresoPagoVendedorDia.push(formato1);
          //       }
          //     }
          //     else if (datos.tipo === 'egreso') {
          //       if (datos.dniVendedor === datosCaja.dniVendedor){
          //         egreso += parseFloat(datos.monto);
          //         contador++ ;
          //         let formato1: any;
          //         formato1 = [
          //           contador,
          //           datos.nombreVendedor ? datos.nombreVendedor.toUpperCase() : null,
          //           datos.dniVendedor ? datos.dniVendedor.toUpperCase() : null,
          //           datos.tipo ? datos.tipo.toUpperCase() : null,
          //           datos.detalles ? datos.detalles.toUpperCase() : null,
          //           datos.monto ? parseFloat(datos.monto) : null,
          //         ];
          //         this.datosReporteIngresoPagoVendedorDia.push(formato1);
          //       }
          //     }
          //     this.totalEnCaja = datosCaja.saldoInicial + (ingreso - egreso );
          //     // tslint:disable-next-line:no-shadowed-variable
          //     doc.autoTable({
          //       head: [['#', 'Vendedor', 'Dni', 'Tipo', 'Detalles', 'Monto']],
          //       body: this.datosReporteIngresoPagoVendedorDia,
          //       startY: 140,
          //       theme: 'grid',
          //     });
          //   });
          //   doc.text( 'Ingresos: ' + ingreso.toFixed(2), 40, 110);
          //   doc.text( 'Egresos: ' + egreso.toFixed(2), 180, 110);
          //   doc.text( 'Cierre Caja: ' + this.totalEnCaja, 180, 100);
          //   doc.text( 'Apertura Caja: ' + datosCaja.saldoInicial.toFixed(2), 40, 100);

          // }else {
          //   console.log('entra cuando no hay ingresos y no hay productos');

          //   doc.setFontSize(15);
          //   ingreso = 0;
          //   egreso = 0;
          //   doc.text( 'Ingresos: ' + ingreso.toFixed(2), 40, 110);
          //   doc.text( 'Egresos: ' + egreso.toFixed(2), 180, 110);
          // }
        } else {
            let contador = 0;
            this.datosReporteIngresoPagoVendedorDia = [];
            productos.forEach(datos => {
              contador++ ;
              // tslint:disable-next-line:no-shadowed-variable
              let formato: any;
              formato = [
                contador,
                datos.producto.nombre.toUpperCase() || null,
                datos.cantidad || null,
                datos.serieComprobante || null,
                datos.totalxprod.toFixed(2) || null,
              ];
              this.datosReporteIngresoPagoVendedorDia.push(formato);
            });
            const array3 = this.datosReporteIngresoPagoVendedorDia.concat(datosIngresos.formateadoIngresosCaja);
            // if (!isNullOrUndefined(ingresos)) {
            //   console.log('entra cuando hay');
            //   ingresos.forEach(datos => {
            //     console.log('.......', datos.dniVendedor, datosCaja.dniVendedor);
            //     if (datos.tipo === 'ingreso'){
            //       if (datos.dniVendedor === datosCaja.dniVendedor){
            //         ingreso += parseFloat(datos.monto);
            //         contador++ ;
            //         let formato1: any;
            //         formato1 = [
            //             contador,
            //             datos.detalles ? datos.detalles.toUpperCase() : null,
            //             1,
            //             datos.tipo ? datos.tipo.toUpperCase() : null,
            //             datos.monto ? parseFloat(datos.monto) : null,
            //         ];
            //         this.datosReporteIngresoPagoVendedorDia.push(formato1);
            //       }
            //     }
            //     else if (datos.tipo === 'egreso') {
            //       if (datos.dniVendedor === datosCaja.dniVendedor){
            //         egreso += parseFloat(datos.monto);
            //         contador++ ;
            //         let formato1: any;
            //         formato1 = [
            //           contador,
            //           datos.detalles ? datos.detalles.toUpperCase() : null,
            //           1,
            //           datos.tipo ? datos.tipo.toUpperCase() : null,
            //           datos.monto ? parseFloat(datos.monto) : null,
            //       ];
            //         this.datosReporteIngresoPagoVendedorDia.push(formato1);
            //       }
            //     }
            //   });
            //   doc.autoTable({
            //     head: [['#', 'Producto', 'cantidad', 'Comprobante', 'Precio']],
            //     body: this.datosReporteIngresoPagoVendedorDia,
            //     startY: 140,
            //     theme: 'grid',
            //   });
            // }else {
            //   ingreso = 0;
            //   egreso = 0;
            //   console.log('no hay ingresos');
            // }
            if (ventas.length) {
              for (const item of ventas) {
                if (item.estadoVenta === 'anulado'){
                  totalAnulados += item.totalPagarVenta;
                }else {
                  totalVentas += item.totalPagarVenta;
                  if (item.tipoPago === 'efectivo') {
                    totalEfectivo += item.totalPagarVenta;
                  }
                  if (item.tipoPago === 'tarjeta') {
                    totalETarjeta += item.totalPagarVenta;
                  }
                  if (item.descuentoVenta) {
                    descuento += item.descuentoVenta;

                  }
                }
              }
              doc.setFont('Arial');
              doc.text( 'Total Venta: ' + totalVentas.toFixed(2), 40, 100);
              doc.text( 'Total Anulados: ' + totalAnulados.toFixed(2), 180, 100);
              doc.text( 'Saldo Inicial: ' + datosCaja.saldoInicial.toFixed(2), 300, 100);
              doc.text( 'Descuento: ' + descuento.toFixed(2) , 300, 110);

              // doc.text( 'N° Notas de Venta: ', 300, 85);
              // doc.text( 'Total Facturas: ' + totalFacturas.toFixed(2), 40, 100);
              // doc.text( 'Total Boletas: ' + totalBoletas.toFixed(2), 180, 100);
              // doc.text( 'Total N. Venta: ' + totalNotas.toFixed(2), 300, 100);
              doc.text( 'Total Efectivo: ' + totalEfectivo.toFixed(2) , 40, 120);
              doc.text( 'Total Tarjeta: ' + totalETarjeta.toFixed(2) , 180, 120);
              // console.log(ingreso, egreso );
              this.totalEnCaja = datosCaja.saldoInicial + totalVentas + (datosIngresos.ingresos - datosIngresos.egresos ) - totalETarjeta;
              doc.text( 'TOTAL CAJA: ' + (this.totalEnCaja).toFixed(2) ,
               300, 120);
            }


            doc.autoTable({
              head: [['#', 'Producto', 'cantidad', 'Comprobante', 'Precio']],
              body: array3,
              startY: 140,
              theme: 'grid',
            });
          }
        window.open(doc.output('bloburl').toString(), '_blank');
      }
        // doc.save('reporteProductos' + datosCaja.FechaConsulta + '.pdf');
      }
      if (formato === 'excel') {
        const dataExcel = [];
        // this.loading.dismiss();
        if (!isNullOrUndefined(productos)) {
          console.log(productos);
          let contador = 0;
          const prod = [];
          productos.forEach(datos => {
            console.log(datos);
            contador++;
            // tslint:disable-next-line:no-shadowed-variable
            const formato: any = {
              '#': contador,
              Producto: datos.producto.nombre.toUpperCase(),
              Cantidad: datos.cantidad,
              Comprobante: datos.serieComprobante,
              Fecha: datosCaja.FechaConsulta,
              Caja: datosCaja.nombreVendedor.toUpperCase()
            };
            dataExcel.push(formato);
            });
          console.log('formato excel');
          this.excelService.exportAsExcelFile(dataExcel, 'ReporteProductos' + datosCaja.FechaConsulta);
        }
        else{
          this.globalSrv.presentToast('Datos no encontrados', {color: 'warning', icon: 'alert-circle-outline', position: 'top'});
        }
      }
  }
  // ------------INICIO REPORTE TARJETAS------------
  ventasTarjeta(fechaFormateada) {
    let formatoListaVentasTarjeta = [];
    let sumaTotal = 0;
    return this.dataApi.obtenerVentasDiaTarjeta(this.sede, fechaFormateada).then(ventas => {
      console.log('ventas por tarjeta', ventas);
      if (ventas.length === 0){
          formatoListaVentasTarjeta = [];
          sumaTotal = 0;
          return { suma: sumaTotal, ventasTarjeta: formatoListaVentasTarjeta};
      }
      else{
        let contador = 0;
        ventas.forEach(datos => {
          contador++ ;
          if (datos.estadoVenta !== 'anulado'){
            sumaTotal += datos.totalPagarVenta;
          }
          let formato: any;
          formato = [
            contador,
           datos.vendedor.nombre.toUpperCase() || null,
           datos.tipoComprobante.toUpperCase() || null,
           datos.serieComprobante + '-' + datos.numeroComprobante,
           // tslint:disable-next-line:max-line-length
           datos.fechaEmision ? this.datePipe.transform(new Date(moment.unix(datos.fechaEmision.seconds).format('D MMM YYYY H:mm')), 'short') : null,
           datos.cliente.nombre.toUpperCase() || null,
           datos.cliente.numDoc || null,
           // tslint:disable-next-line:max-line-length
           this.convertirMayuscula(datos.estadoVenta) ,
           this.convertirMayuscula(datos.tipoPago),
           redondeoDecimal( datos.totalPagarVenta, 2).toFixed(2)
          ];
          formatoListaVentasTarjeta.push(formato);
          });
        return { suma: sumaTotal, ventasTarjeta: formatoListaVentasTarjeta};
      }

    }).catch(err => console.log(err));
  }
  async GenerarPDFReporteVentasTarjeta(fechaFormateada) {
    await this.presentLoading('Generando Reporte...');
    this.ventasTarjeta(fechaFormateada).then((VentasFormateada: any) => {
      const ListaVentasTarjeta = VentasFormateada.ventasTarjeta;
      const sumaTotal = VentasFormateada.suma;
      console.log('Ventas Formateadas' + VentasFormateada.ventasTarjeta + VentasFormateada.suma);
      const doc = new jsPDF('portrait', 'px', 'a4') as jsPDFWithPlugin;
      doc.setFontSize(16);
      doc.setFont('bold');
      doc.text('Resúmen General de Ventas por Tarjeta : ', 100, 30);
      doc.addImage(this.LogoEmpresa, 'JPEG', 370, 20, 30, 15);
      doc.setLineWidth(0.5);
      doc.line(100, 35, 305, 35);
      doc.rect(30, 50, 387, 45); // empty square
      doc.setFontSize(12);
      doc.text( 'Empresa: ' + this.nombreEmpresa, 40, 60);
      doc.text( 'RUC: ' + this.RUC, 40, 70);
      doc.text( 'SEDE: ' + this.sede, 40, 80);
      doc.text( 'Fecha reporte: ' + fechaFormateada, 300, 60);
      doc.text( 'TOTAL VENTAS: ' + sumaTotal.toFixed(2) , 300, 80);
      if ( ListaVentasTarjeta.length){
        doc.autoTable({
          head: [['#', 'Vend.', 'Tipo Doc.', 'Num Doc.', 'Fecha emisión', 'Cliente' , 'N. Doc.', 'Estado', 'M pago', 'Total']],
          body: ListaVentasTarjeta,
          startY: 110,
          theme: 'grid',
        });
      }
      else {
        doc.text( 'No se encontraron registros.', 40, 110);
      }
      this.loading.dismiss();
      window.open(doc.output('bloburl').toString(), '_blank');

    });
  }
  ReporteVendedorDiaIngresoEgreso(){
    const dia = formatDate(new Date(), 'dd-MM-yyyy', 'en');
    this.reportesservice.ReportePDFDiaIngresoEgresoVendedor(dia, this.dniAdmi, this.storage.datosAdmi.nombre);
  }
  convertirMayuscula(letra: string) {
    const textoAreaDividido = letra.split(' ');
    let letraCompleta = '';
    for (const iterator of textoAreaDividido) {
      letraCompleta = letraCompleta + iterator.charAt(0).toUpperCase() + iterator.slice(1) + ' ';
    }
    return letraCompleta;
  }





}
