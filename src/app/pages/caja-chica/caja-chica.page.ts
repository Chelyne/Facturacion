import { Component, OnInit } from '@angular/core';
import { MenuController, ModalController, AlertController, PopoverController, LoadingController } from '@ionic/angular';
import { AbrirCerrarCajaPage } from '../../modals/abrir-cerrar-caja/abrir-cerrar-caja.page';
import { StorageService } from '../../services/storage.service';
import * as moment from 'moment';
import { DatePipe, formatDate } from '@angular/common';
import { ExportarPDFService } from '../../services/exportar-pdf.service';
// pdf
import 'jspdf-autotable';
import { UserOptions} from 'jspdf-autotable';
import { PoppoverEditarComponent } from '../../components/poppover-editar/poppover-editar.component';
import { isNullOrUndefined } from 'util';
import { CajaChicaInterface } from '../../models/CajaChica';
import { jsPDF } from 'jspdf';
import { redondeoDecimal } from 'src/app/global/funciones-globales';
import { DataBaseService } from '../../services/data-base.service';
import { GlobalService } from 'src/app/global/global.service';
import { VentaInterface } from 'src/app/models/venta/venta';
import { GENERAL_CONFIG } from '../../../config/generalConfig';
import { ReportesService } from '../../services/reportes.service';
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

  nombreVendedor: string;
  LogoEmpresa = GENERAL_CONFIG.datosEmpresa.logo;
  RUC = GENERAL_CONFIG.datosEmpresa.ruc;
  nombreEmpresa = GENERAL_CONFIG.datosEmpresa.razon_social;
  fechaActualFormateado = formatDate(new Date(), 'dd-MM-yyyy', 'en');

  listaCajaChica;

  loading;
  sinDatos: boolean;
  totalEnCaja = 0;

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
    private loadingController: LoadingController,
    private modalController: ModalController) {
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
      element.FechaApertura = this.datePipe.transform(element.FechaApertura, 'short');
      if (element.FechaCierre ) {
        element.FechaCierre = new Date(moment.unix(element.FechaCierre.seconds).format('D MMM YYYY H:mm'));
        element.FechaCierre = this.datePipe.transform(element.FechaCierre, 'short');
      }
    });
  }

  async reporteCajaImagen(datos: any) {
    await this.presentLoading('Generando reporte...');
    await this.ReportePuntoVenta(datos);
    this.loading.dismiss();
  }
  // ------------INICIO APERTURAR CERRAR CAJA CHICA------------
  async modalAperturaCajaChica(modoCaja: string, datos: any) {
    if (modoCaja === 'cerrar'){
      // await this.ReporteProductosVendedorDia( datos, 'pdf');
      await this.ReportePuntoVenta(datos);
      datos.saldoFinal = this.totalEnCaja;
      this.loading.dismiss();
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
  // ------------INICIO APERTURAR CERRAR CAJA CHICA------------
  // ------------INICIO BORRAR CAJA------------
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
  // ------------FIN BORRAR CAJA------------
  // ------------INICIO CERRAR CAJA------------

  async confirmarCerrarCaja(datos: any) {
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
            await this.presentLoading('Consultando... Por Favor espere');
            this.modalAperturaCajaChica('cerrar', datos);
          }
        }
      ]
    });
    await alert.present();
  }
  // ------------FIN CERRAR CAJA------------
  // ------------INICIO REPORTE INGRESO EGRESO GENERAL CAJA CHICA------------

  async ReportePDFDiaIngresoEgreso(){
    await this.presentLoading('Consultando... Por Favor espere');
    const dia = formatDate(new Date(), 'dd-MM-yyyy', 'en');
    this.reportesservice.ReportePDFDiaIngresoEgreso(dia).then(() => {this.loading.dismiss(); });
  }
  // ------------FIN  REPORTE INGRESO EGRESO GENERAL CAJA CHICA------------
  // ------------INICIO REPORTE  GENERAL ------------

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
      await this.presentLoading('consultando Datos...');
      switch (data.action) {
        case 'a4': console.log('a4'); this.reportesservice.ReporteVentaDiaGeneralPDF(dia).then(() => this.loading.dismiss()); break;
        case 'ticked': console.log('ticked'); this.reportesservice.ReporteTiket(dia).then(() => this.loading.dismiss()); break;
      }
    }
  }
  // ------------FIN REPORTE  GENERAL ------------
  // ------------INICIO REPORTE  VENDEDOR TABLA METODOS PAGO (reporte) ------------

async  ReportePuntoVenta(datosCaja: CajaChicaInterface) {
  console.log('fecha consulta', datosCaja.FechaConsulta , ' dni', datosCaja.dniVendedor);
  await this.ConsultaPuntoVentaVendedor(datosCaja.FechaConsulta, datosCaja.id, 'ventas').then((data: any) => {
    const doc = new jsPDF('portrait', 'px', 'a4') as jsPDFWithPlugin;

    doc.setFontSize(18);
    // doc.setFont('bold');
    doc.text('Reporte Punto de Venta ' + this.convertirMayuscula(datosCaja.nombreVendedor), 120, 30);
    doc.addImage(this.LogoEmpresa, 'JPEG', 370, 20, 30, 15);
    doc.setLineWidth(0.5);
    doc.line(110, 35, 320, 35);
    doc.rect(30, 50, 387, 110); // empty square
    doc.setFontSize(12);

    doc.text( 'Empresa: ' + this.nombreEmpresa, 40, 60);
    doc.text( 'RUC: ' + this.RUC, 40, 70);
    doc.text( 'Vendedor: ' + this.convertirMayuscula(datosCaja.nombreVendedor), 40, 80);
    doc.text( 'Establecimiento: ' + this.convertirMayuscula(datosCaja.sede), 185, 70);
    doc.text( 'Fecha: ' + datosCaja.FechaConsulta, 320, 60);
    doc.text( 'Estado de Caja: ' + this.convertirMayuscula(datosCaja.estado), 40, 90);
    doc.text( 'Fecha y hora apertura: ' + datosCaja.FechaApertura, 185, 80);
    doc.text( 'Fecha y hora cierre: ' + (datosCaja.FechaCierre ? datosCaja.FechaCierre : 'Aun no cerrado'), 185, 90);
    doc.text( 'MONTOS DE OPERACIÓN:', 40, 105);
    doc.text( 'Apertura Caja: '  + datosCaja.saldoInicial.toFixed(2), 40, 120);
    doc.text( 'Cierre Caja:   ' + datosCaja.saldoFinal.toFixed(2), 40, 130);
    doc.text( 'Ingresos: ' + (data.DatosIngresosEgresos.ingresoMostrar ).toFixed(2), 185, 120);
    doc.text( 'Egresos: ' + (data.DatosIngresosEgresos.egresoMostrar).toFixed(2), 185, 130);
    doc.text( 'Anulados: ' + (data.totalAnulado ).toFixed(2), 300, 120);
    doc.text( 'Total Ventas: ' + 'S./ ' + (data.totalGeneral).toFixed(2), 300, 130);
    doc.setFont('bolditalic', 'bold');
    // tslint:disable-next-line:max-line-length
    doc.text( 'TOTAL SIN SALDO INICIAL: ' + 'S./ ' + ( data.totalGeneral - data.totalTargeta + data.DatosIngresosEgresos.ingresoMostrar  - data.DatosIngresosEgresos.egresoMostrar).toFixed(2), 185, 145);
    // tslint:disable-next-line:max-line-length
    this.totalEnCaja = datosCaja.saldoInicial + data.totalGeneral - data.totalTargeta + data.DatosIngresosEgresos.ingresoMostrar  - data.DatosIngresosEgresos.egresoMostrar;
    doc.text( 'TOTAL CAJA: ' + 'S./ ' + (this.totalEnCaja ).toFixed(2), 40, 145);

    const metodoPago = [
      ['Efectivo', data.totalEfectivo.toFixed(2)],
      ['Tarjeta de credito o debito', data.totalTargeta.toFixed(2)],
      ['Total anulados', data.totalAnulado.toFixed(2)],
      ['Total Ventas', data.totalGeneral.toFixed(2)],
    ];
    doc.autoTable({
      head: [['Descripción', 'suma']],
      body: metodoPago,
      startY: 180,
      theme: 'grid',
    });

    if (isNullOrUndefined(data.FormatoVentas)) {
    doc.text( 'No se encontraron registros.', 35, 150);
    } else {
      doc.autoTable({
        head: [['#', 'Tipo documento', 'Documento', 'Fecha emisión', 'Cliente' , 'N. Documento', 'Estado', 'M. Pago', 'Total']],
        body: data.FormatoVentas,
        startY: false,
        theme: 'grid',
      });
      // tslint:disable-next-line:max-line-length
      if (!isNullOrUndefined(data.DatosIngresosEgresos.formatoMostrarIngresosEgresos)){
        doc.autoTable({
          head: [['#', 'Descripción', 'Comprobante', 'Monto']],
          body: data.DatosIngresosEgresos.formatoMostrarIngresosEgresos,
          startY: false,
          theme: 'grid',
        });
      }
    }
    window.open(doc.output('bloburl').toString(), '_blank');
    // doc.save('reporte Punto de Venta ' + formatDate(new Date(), 'dd-MM-yyyy', 'en') + '.pdf');
  });
}
  // FIN CONSULTA PUNTO DE VENTA VENDEDOR CAJA CHICA

async ConsultaPuntoVentaVendedor(dia: string, idCajaChica: string, tipo: string) {
    // tslint:disable-next-line:prefer-const
    let datosReportePuntoVentaVendedor = [];
    let totalEfectivo1 = 0;
    let totalTargeta1 = 0;
    let totalGeneral1 = 0;
    let totalAnulado1 = 0;
    // let totalVentasSinAdelanto1 = 0;
    const DatosIngresosEgresos1 = await this.consultaIngresoEgresoCajaChica(dia, idCajaChica);
    console.log('============> DATOS INGRESOS EGRESOS', DatosIngresosEgresos1);
    return this.dataApi.obtenerVentaPorDiaCajaChica(this.sede.toLowerCase(), dia, idCajaChica).then( (snapshot: any) => {
      if (snapshot.length === 0) {
        const juntos = {
          FormatoVentas: null,
          totalEfectivo: totalEfectivo1,
          totalTargeta: totalTargeta1,
          totalGeneral: totalGeneral1,
          totalAnulado: totalAnulado1,
          DatosIngresosEgresos: DatosIngresosEgresos1
          // totalVentasSinAdelanto: totalVentasSinAdelanto1
        };
        return (juntos);
      } else {
        console.log('datos', snapshot);
        let contador = 0;
        snapshot.forEach(doc => {
          contador++;
          if (doc.estadoVenta === 'anulado' && !doc.porCobrar && !doc.canjeComprobante){
            if (doc.totalSinAdelanto || doc.totalSinAdelanto === 0){
              totalAnulado1 = totalAnulado1 + doc.totalSinAdelanto;
            }else {
              totalAnulado1 = totalAnulado1 + doc.totalPagarVenta;
            }

          }else {
            if ( !doc.porCobrar && !doc.canjeComprobante) {
              if (doc.totalSinAdelanto || doc.totalSinAdelanto === 0){
                console.log('ENTRA> ', doc);
                // totalVentasSinAdelanto1 = totalVentasSinAdelanto1 + doc.totalPagarVenta;
                totalGeneral1 =  totalGeneral1 + doc.totalSinAdelanto  ;
              }else {
                console.log('NO ENTRA> ', doc);
                totalGeneral1 =  totalGeneral1 + doc.totalPagarVenta  ;
              }
            }

            if (doc.tipoPago === 'efectivo' && !doc.porCobrar && !doc.canjeComprobante) {
              if (doc.totalSinAdelanto || doc.totalSinAdelanto === 0){
                totalEfectivo1 =  totalEfectivo1 + doc.totalSinAdelanto;
              }else {
                totalEfectivo1 =  totalEfectivo1 + doc.totalPagarVenta;
              }
            }
            if (doc.tipoPago === 'tarjeta' && !doc.porCobrar && !doc.canjeComprobante) {
              if (doc.totalSinAdelanto || doc.totalSinAdelanto === 0){
                totalTargeta1 =  totalTargeta1 + doc.totalSinAdelanto;
              }else {
                totalTargeta1 =  totalTargeta1 + doc.totalPagarVenta;
              }
            }

          }
          let formato: any;

          let auxDecimal = 0;
          if (doc.totalSinAdelanto === null) {
            auxDecimal = doc.totalPagarVenta
          } else if (doc.totalSinAdelanto === 0) {
            auxDecimal = 0;
          } else {
            auxDecimal = doc.totalSinAdelanto;
          }
          if (tipo === 'ventas'){
            formato = [
              contador,
              this.convertirMayuscula(doc.tipoComprobante) || null,
              doc.serieComprobante + '-' + doc.numeroComprobante,
              doc.fechaEmision ? this.datePipe.transform(new Date(moment.unix(doc.fechaEmision.seconds)
                                                                  .format('D MMM YYYY H:mm')), 'short') : null,
              this.convertirMayuscula(doc.cliente.nombre) || null,
              doc.cliente.numDoc || null,
              this.convertirMayuscula(doc.estadoVenta) || null,
              this.convertirMayuscula(doc.tipoPago) || null,
              redondeoDecimal( auxDecimal, 2).toFixed(2)
            ];
          }else if ( tipo === 'ventasMetodoPago'){
            formato = [
              contador,
              doc.vendedor.nombre ? this.convertirMayuscula(doc.vendedor.nombre) : null,
              doc.fechaEmision ? this.datePipe.transform(new Date(moment.unix(doc.fechaEmision.seconds)
                                                                  .format('D MMM YYYY H:mm')), 'short') : null,
              this.convertirMayuscula(doc.tipoComprobante) || null,
              doc.serieComprobante + '-' + doc.numeroComprobante,
              doc.tipoPago ? this.convertirMayuscula(doc.tipoPago ) : null,
              this.convertirMayuscula(doc.estadoVenta) || null,
              'PEN',
              redondeoDecimal( auxDecimal, 2).toFixed(2)

            ];

          }
          datosReportePuntoVentaVendedor.push(formato);
        });
        const juntos = {
          FormatoVentas: datosReportePuntoVentaVendedor,
          totalEfectivo: totalEfectivo1,
          totalTargeta: totalTargeta1,
          totalGeneral: totalGeneral1,
          totalAnulado: totalAnulado1,
          DatosIngresosEgresos: DatosIngresosEgresos1
          // totalVentasSinAdelanto: totalVentasSinAdelanto1
        };
        return juntos;
      }
    });
  }
  // ------------FIN REPORTE  VENDEDOR TABLA METODOS PAGO  (reporte)------------
  // ------------INICIO REPORTE  VENDEDOR TABLA METODOS PAGO (INGRESOS)------------

  ReporteIngresoMetPagoVendedor(datosCaja: CajaChicaInterface) {
    this.ConsultaPuntoVentaVendedor(datosCaja.FechaConsulta, datosCaja.id, 'ventasMetodoPago').then(data => {
      const doc = new jsPDF('portrait', 'px', 'a4') as jsPDFWithPlugin;
      doc.setFontSize(16);
      doc.setFont('bold');
      doc.text('Resúmen de ingresos por métodos de pago', 100, 30);
      doc.addImage(this.LogoEmpresa, 'JPEG', 370, 20, 30, 15);
      doc.setLineWidth(0.5);
      doc.line(100, 35, 305, 35);
      doc.rect(30, 50, 387, 50); // empty square
      doc.setFontSize(12);

      doc.text( 'Empresa: ' + this.nombreEmpresa, 40, 60);
      doc.text( 'RUC: ' + this.RUC, 40, 70);
      doc.text( 'Vendedor: ' + this.convertirMayuscula(datosCaja.nombreVendedor), 40, 80);
      doc.text( 'Estado de Caja: ' + this.convertirMayuscula(datosCaja.estado), 40, 90);
      doc.text( 'Fecha reporte: ' + datosCaja.FechaConsulta, 320, 60);
      doc.text( 'Establecimiento: ' + this.convertirMayuscula(datosCaja.sede) , 185, 70);
      doc.text( 'Fecha y hora apertura: ' + datosCaja.FechaApertura, 185, 80);
      doc.text( 'Fecha y hora cierre: ' + datosCaja.FechaCierre , 185, 90);
      doc.setFont('bolditalic', 'bold');
      // tslint:disable-next-line:max-line-length
      doc.text( 'Total Caja: ' + (data.totalGeneral + datosCaja.saldoInicial + data.DatosIngresosEgresos.ingresoMostrar - data.DatosIngresosEgresos.egresoMostrar  - data.totalTargeta).toFixed(2), 320, 90);
      const metodoPago = [
        [1, 'Efectivo', data.totalEfectivo.toFixed(2)],
        [2, 'Tarjeta de credito o debito', data.totalTargeta.toFixed(2)],
        [3, 'Total Anulados', data.totalAnulado.toFixed(2)],
        [4, 'Ingresos', data.DatosIngresosEgresos.ingresoMostrar.toFixed(2)],
        [5, 'Egresos', data.DatosIngresosEgresos.egresoMostrar.toFixed(2)],
        [6, 'Saldo Inicial Caja', datosCaja.saldoInicial.toFixed(2)],
        [7, 'TOTAL CAJA',
        // tslint:disable-next-line:max-line-length
        (data.totalGeneral + datosCaja.saldoInicial + data.DatosIngresosEgresos.ingresoMostrar  - data.DatosIngresosEgresos.egresoMostrar  - data.totalTargeta).toFixed(2)],
      ];
      doc.autoTable({
        head: [['#', 'Descripción', 'suma']],
        body: metodoPago,
        startY: 110,
        theme: 'grid',
      });
      if (isNullOrUndefined(data.FormatoVentas)) {
        doc.text( 'No se encontraron registros.', 35, 260);
      } else {
        doc.autoTable({
          head: [['#', 'Vendedor', 'Fecha y hora emisión' , 'Tipo documento', 'Documento', 'Método de pago', 'Estado', 'Moneda', 'Monto']],
          body: data.FormatoVentas,
          startY: false,
          theme: 'grid',
        });
        // tslint:disable-next-line:max-line-length
        if (!data.DatosIngresosEgresos.formatoMostrarIngresosEgresos.length || !isNullOrUndefined(data.DatosIngresosEgresos.formatoMostrarIngresosEgresos)){
          doc.autoTable({
            head: [['#', 'Descripción', 'Comprobante', 'Monto']],
            body: data.DatosIngresosEgresos.formatoMostrarIngresosEgresos,
            startY: false,
            theme: 'grid',
          });
        }
        }
      window.open(doc.output('bloburl').toString(), '_blank');
    });
  }
  // ------------FIN REPORTE  VENDEDOR TABLA METODOS PAGO (INGRESOS)------------
  // ------------INICIO REPORTE PRODUCTOS CAJA PDF EXCEL------------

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
    await this.ConsultaRepProductosVendedorDia(datosCaja.FechaConsulta, datosCaja.id)
    .then( async listaProductos => {
      console.log('datos obtenidos', listaProductos);
      const DatosFormateados = this.FormateandoProductosVentas( listaProductos.productos, listaProductos.listaDeVentas);
      console.log('Datos Formateados' + DatosFormateados);
      await this.crearArchivoExportar(datosCaja, formato, DatosFormateados);

    });
  }

  async ConsultaRepProductosVendedorDia(dia: string, idCajaChica: string) {
    let productosArray = [];
    return await  this.dataApi.obtenerVentaPorDiaCajaChica(this.sede.toLowerCase(), dia, idCajaChica)
    .then( async (listaVentas: VentaInterface[]) => {
      if (!listaVentas.length) {
        const juntos = {
          productos: null,
          listaDeVentas: null
        };
        return (juntos);

      } else {
        for (const venta of listaVentas) {
          if (venta.estadoVenta !== 'anulado'){
            await this.dataApi.obtenerProductosDeVenta(venta.idListaProductos, this.sede ).then( productoVenta => {
              const produtosformteados: any[] = [];
              for (const producto of productoVenta) {
                console.log(producto.nombre, venta.porCobrar);
                producto.producto.nombre = venta.porCobrar ? producto.producto.nombre + ' * (por cobrar)' : producto.producto.nombre;
                // tslint:disable-next-line:max-line-length
                producto.producto.nombre = venta.canjeComprobante ? producto.producto.nombre + ' * (comprobante Canjeado)' : producto.producto.nombre;
                produtosformteados.push({
                  serieComprobante: venta.serieComprobante + '-'   + venta.numeroComprobante,
                  totalSinAdelanto: venta.totalSinAdelanto ? venta.totalSinAdelanto : 0,
                   ... producto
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
  FormateandoProductosVentas(productos: any, ventas: any){
    const datosReporteIngresoPagoVendedorDia = [];
    let totalVentas1 = 0;
    let totalAnulados1 = 0;
    let descuento1 = 0;
    let totalEfectivo1 = 0;
    let totalETarjeta1 = 0;

    if (!isNullOrUndefined(ventas)){
      let contador = 0;
      for (const item of ventas) {
        if (item.estadoVenta === 'anulado' && !item.porCobrar && !item.canjeComprobante){
          totalAnulados1 += item.totalPagarVenta;
        }else {
          if (!item.porCobrar && !item.canjeComprobante) {
            totalVentas1 += item.totalPagarVenta;
          }
          if (item.tipoPago === 'efectivo' && !item.porCobrar && !item.canjeComprobante) {
            totalEfectivo1 += item.totalPagarVenta;
          }
          if (item.tipoPago === 'tarjeta' && !item.porCobrar && !item.canjeComprobante) {
            totalETarjeta1 += item.totalPagarVenta;
          }
          if (item.descuentoVenta && !item.porCobrar && !item.canjeComprobante) {
            descuento1 += item.descuentoVenta;
          }
        }
      }
      productos.forEach(datos => {
        contador++ ;
        // tslint:disable-next-line:no-shadowed-variable
        let formato: any;
        formato = [
          contador,
          ((datos.producto.nombre).toUpperCase() || null) + (datos.totalSinAdelanto ? ' (  *Venta con adelanto )' : ''),
          datos.cantidad || null ,
          datos.serieComprobante || null,
          datos.totalxprod.toFixed(2) || null,
        ];
        datosReporteIngresoPagoVendedorDia.push(formato);
      });
      const juntos = {
        totalVentas: totalVentas1,
        totalAnulados: totalAnulados1,
        descuento: descuento1,
        totalEfectivo: totalEfectivo1,
        totalTarjeta: totalETarjeta1,
        FormatoProductos: datosReporteIngresoPagoVendedorDia,
        productosVenta: productos
      };
      return juntos;

    }else{
      const juntos = {
        totalVentas: totalVentas1,
        totalAnulados: totalAnulados1,
        descuento: descuento1,
        totalEfectivo: totalEfectivo1,
        totalTarjeta: totalETarjeta1,
        FormatoProductos: null,
        productosVenta: null
      };
      return juntos;
    }

  }
  async crearArchivoExportar(datosCaja: CajaChicaInterface, formato: string, DatosFormateados: any) {
    console.log('Datos Formateados', DatosFormateados);
    this.totalEnCaja = 0;
    if (formato === 'pdf') {
      await this.consultaIngresoEgresoCajaChica(datosCaja.FechaConsulta, datosCaja.dniVendedor).then(datosIngresos => {
      // tslint:disable-next-line:max-line-length
      this.totalEnCaja = datosCaja.saldoInicial + DatosFormateados.totalVentas + (datosIngresos.ingresos - datosIngresos.egresos ) - DatosFormateados.totalTarjeta;
      console.log('formato pdf');
      const doc = new jsPDF('portrait', 'px', 'a4') as jsPDFWithPlugin;
      doc.setFontSize(16);
      doc.setFont('bold');
      doc.text('Resúmen de ingresos por métodos de pago: ' + this.convertirMayuscula(datosCaja.nombreVendedor), 100, 30);
      doc.addImage(this.LogoEmpresa, 'JPEG', 370, 20, 30, 15);
      doc.setLineWidth(0.5);
      doc.line(100, 35, 305, 35);
      doc.rect(30, 50, 387, 80); // empty square
      doc.setFontSize(12);
      doc.text( 'Empresa: ' + this.nombreEmpresa, 40, 60);
      doc.text( 'RUC: ' + this.RUC, 40, 70);
      doc.text( 'Vendedor: ' + this.convertirMayuscula(datosCaja.nombreVendedor), 40, 80);
      doc.text( 'Estado de Caja: ' + datosCaja.estado, 40, 90);
      doc.setFontSize(12);
      doc.text( 'Fecha reporte: ' + datosCaja.FechaConsulta, 320, 60);
      doc.text( 'Hora: ' +  formatDate(new Date(), 'HH:mm aa', 'en'), 320, 70);
      doc.text( 'Establecimiento: ' + this.convertirMayuscula(datosCaja.sede), 185, 70);
      doc.text( 'Fecha y hora apertura: ' + datosCaja.FechaApertura, 185, 80);
      doc.text( 'Fecha y hora cierre: ' + (datosCaja.FechaCierre ? datosCaja.FechaCierre : 'Aun no cerrado'), 185, 90);
      doc.setFontSize(11);
      doc.text( 'Ingresos: ' + datosIngresos.ingresos.toFixed(2), 40, 110);
      doc.text( 'Egresos: ' + datosIngresos.egresos.toFixed(2), 185, 110);
      // doc.text( 'Apertura Caja: ' + datosCaja.saldoInicial.toFixed(2), 40, 100);
      // doc.text( 'Cierre Caja: ' + this.totalEnCaja.toFixed(2), 185, 100);
      doc.text( 'Total Ventas: ' + DatosFormateados.totalVentas.toFixed(2), 40, 100);
      doc.setFont('Arial');

      doc.text( 'Total Anulados: ' + DatosFormateados.totalAnulados.toFixed(2), 185, 100);
      doc.text( 'Apertura Caja: ' + datosCaja.saldoInicial.toFixed(2), 300, 100);
      doc.text( 'Descuento: ' + DatosFormateados.descuento.toFixed(2) , 300, 110);
      doc.text( 'Total Efectivo: ' + DatosFormateados.totalEfectivo.toFixed(2) , 40, 120);
      doc.text( 'Total Tarjeta: ' + DatosFormateados.totalTarjeta.toFixed(2) , 185, 120);
      // tslint:disable-next-line:max-line-length
      doc.setFont('bolditalic', 'bold');
      doc.text( 'TOTAL CAJA: ' + (this.totalEnCaja).toFixed(2) , 300, 120);

      if (isNullOrUndefined(DatosFormateados.FormatoProductos) || !DatosFormateados.FormatoProductos.length) {
        if (!isNullOrUndefined(datosIngresos.formateadoIngresosCaja)) {
          doc.autoTable({
            head: [['#', 'Descripción', 'Tipo', 'Monto']],
            body: datosIngresos.formateadoIngresosCaja,
            startY: 140,
            theme: 'grid',
          });

        }else{
          doc.text( 'No se encontraron registros de Productos, Ingresos y Egresos.', 35, 140);
        }
      } else {
          console.log('Hay Ventas');
          // const arrayJuntos =  DatosFormateados.FormatoProductos.concat(datosIngresos.formateadoIngresosCaja);
          doc.autoTable({
            head: [['#', 'Producto', 'cantidad', 'Comprobante', 'Precio']],
            body: DatosFormateados.FormatoProductos,
            startY: 140,
            theme: 'grid',
          });
          if (!isNullOrUndefined(datosIngresos.formateadoIngresosCaja)) {
            console.log('hay datos');
            doc.autoTable({
              head: [['#', 'Descripción', 'Tipo', 'Monto']],
              body: datosIngresos.formateadoIngresosCaja,
              startY: false,
              theme: 'grid',
            });
          }
        }
      this.loading.dismiss();
      window.open(doc.output('bloburl').toString(), '_blank');
    });
      // doc.save('reporteProductos' + datosCaja.FechaConsulta + '.pdf');
    }
    if (formato === 'excel') {
      const dataExcel = [];
      this.loading.dismiss();
      if (!isNullOrUndefined(DatosFormateados.productosVenta)) {
        console.log(DatosFormateados.productosVenta);
        let contador = 0;
        const prod = [];
        DatosFormateados.productosVenta.forEach(datos => {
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
  consultaIngresoEgresoCajaChica(dia, idCaja: string) {
    console.log('INGRESOS EGRESOS', dia);
    let ingreso = 0;
    let egreso = 0;
    let ingresoMostrar1 = 0;
    let egresoMostrar1 = 0;
    // tslint:disable-next-line:prefer-const
    let formatoEgresosCaja = [];
    // tslint:disable-next-line:prefer-const
    let datosFormatoMostrar = [];
    // tslint:disable-next-line:prefer-const
    return this.dataApi.obtenerIngresoEgresoDiaCaja(this.sede.toLowerCase(), dia, idCaja).then( (snapshot: any) => {
      console.log('datos ingresos', snapshot);
      if (snapshot.length === 0) {
        const juntos = {
          ingresos: 0,
          egresos: 0,
          ingresoMostrar: 0,
          egresoMostrar: 0,
          formateadoIngresosCaja: null,
          formatoMostrarIngresosEgresos: null
        };
        return juntos;
      } else {
        let contador = 0;
        let formato1: any;

        snapshot.forEach(datos => {
          contador ++;
          if (datos.tipo === 'ingreso'){
            ingreso += parseFloat(datos.monto);
            if (!datos.noMostrar){
              ingresoMostrar1 += parseFloat(datos.monto);
            }
            } else if (datos.tipo === 'egreso') {
            egreso += parseFloat(datos.monto);
            if (!datos.noMostrar){
              egresoMostrar1 += parseFloat(datos.monto);
            }
          }
          if (!datos.noMostrar){
            let formato2: any;
            formato2 = [
              contador,
              datos.detalles.toUpperCase(),
              datos.tipo ? datos.tipo.toUpperCase() : null,
              datos.monto ? parseFloat(datos.monto).toFixed(2) : null,
            ];
            datosFormatoMostrar.push(formato2);

          }
          formato1 = [
            contador,
            datos.detalles.toUpperCase(),
            datos.tipo ? datos.tipo.toUpperCase() : null,
            datos.monto ? parseFloat(datos.monto).toFixed(2) : null,
          ];
          formatoEgresosCaja.push(formato1);
          // }
        });
        const juntos = {
          ingresos: ingreso,
          egresos: egreso,
          ingresoMostrar: ingresoMostrar1,
          egresoMostrar: egresoMostrar1,
          formateadoIngresosCaja: formatoEgresosCaja,
          formatoMostrarIngresosEgresos: datosFormatoMostrar
        };
        console.log('juntos', juntos);
        return juntos;
      }
    });

  }

  // ------------FIN REPORTE PRODUCTOS CAJA PDF EXCEL------------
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
      doc.text( 'Hora: ' + formatDate(new Date(), 'HH:mm aa', 'en'), 300, 70);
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
  // ------------FIN REPORTE TARJETAS------------
  // ------------INICIO REPORTE INGRESOS EGRESOS POR VENDEDOR------------
  ReporteVendedorDiaIngresoEgreso(){
    const dia = formatDate(new Date(), 'dd-MM-yyyy', 'en');
    this.reportesservice.ReportePDFDiaIngresoEgresoVendedor(dia, this.dniAdmi, this.storage.datosAdmi.nombre);
  }
  // ------------FIN REPORTE INGRESOS EGRESOS POR VENDEDOR------------

  convertirMayuscula(letra: string) {
    const textoAreaDividido = letra.split(' ');
    let letraCompleta = '';
    for (const iterator of textoAreaDividido) {
      letraCompleta = letraCompleta + iterator.charAt(0).toUpperCase() + iterator.slice(1) + ' ';
    }
    return letraCompleta;
  }
  async presentLoading(mensaje: string) {
    this.loading = await this.loadingController.create({
      cssClass: 'my-custom-class',
      message: mensaje,
      // duration: 5000
    });
    await this.loading.present();
  }
}
