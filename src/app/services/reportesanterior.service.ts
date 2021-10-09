import { Injectable } from '@angular/core';
import { isNullOrUndefined } from 'util';
import { formatDate, DatePipe } from '@angular/common';
import { redondeoDecimal } from 'src/app/global/funciones-globales';
import 'jspdf-autotable';
import {UserOptions} from 'jspdf-autotable';
import { jsPDF } from 'jspdf';
import * as moment from 'moment';
import { StorageService } from 'src/app/services/storage.service';
import { DataBaseService } from './data-base.service';
import { GENERAL_CONFIG } from '../../config/generalConfig';
import { isNgTemplate } from '@angular/compiler';
// tslint:disable-next-line:class-name
interface jsPDFWithPlugin extends jsPDF {

  autoTable: (options: UserOptions) => jsPDF;
 }
@Injectable({
  providedIn: 'root',
})

export class ReportesServiceANTIGUO {
  LogoEmpresa = GENERAL_CONFIG.datosEmpresa.logo;
  RUC = GENERAL_CONFIG.datosEmpresa.ruc;
  nombreEmpresa = GENERAL_CONFIG.datosEmpresa.razon_social;

  sede = this.storage.datosAdmi.sede;
  Ingresos = 0;
  Egresos = 0;


  constructor(
              private dataApi: DataBaseService,
              private datePipe: DatePipe,
              private storage: StorageService
  ) {}
  // ------------INICIO REPORTE GENERAL------------
  ReporteVentaDiaGeneralPDF(dia) {
    return this.consultaVentaReporteGeneral2(dia).then( (data: any) => {
      console.log('datos', data);
      const doc = new jsPDF('portrait', 'px', 'a4') as jsPDFWithPlugin;
      doc.setFontSize(16);
      doc.setFont('bold');
      doc.text('Reporte General de ventas POS', 120, 30);
      doc.addImage(this.LogoEmpresa, 'JPEG', 370, 20, 30, 15);
      doc.setLineWidth(0.5);
      doc.line(120, 35, 290, 35);
      doc.rect(30, 40, 395, 115); // empty square
      doc.setFontSize(12);
      doc.text( 'Empresa: ' + this.nombreEmpresa + ' - ' + this.sede.toUpperCase(), 40, 55);
      doc.text( 'RUC: ' + this.RUC, 40, 70);
      doc.setFontSize(12);
      doc.text( 'Fecha reporte: ' + dia, 300, 64);
      doc.text( 'Hora: ' + formatDate(new Date(), 'HH:mm aa', 'en'), 300, 74);
      doc.text( 'Ingresos: ' + data.DatosIngreso.ingresoMostrar.toFixed(2) , 40, 145); // data.DatosIngreso.ingresos
      doc.text( 'Egresos: ' + data.DatosIngreso.egresoMostrar.toFixed(2) , 180, 145); // data.DatosIngreso.egresos
      doc.text( 'Total Saldo Inicial: ' + data.DatosCajas.totalCajasChicas.toFixed(2) , 300, 130);
      doc.setFont('Arial');
      doc.text( 'Total Venta: ' + data.totalVentas.toFixed(2), 40, 115);
      doc.text( 'Total Anulados: ' + data.totalAnulados.toFixed(2), 180, 115);
      doc.text( 'Total por Cobrar: ' + data.totalPorCobrar.toFixed(2), 300, 115);
      doc.text( 'N° Facturas: ' + data.numFacturas, 40, 85);
      doc.text( 'N° Boletas: ' + data.numBoletas, 180, 85);
      doc.text( 'N° Notas de Venta: ' + data.numNotas, 300, 85);
      doc.text( 'Total Facturas: ' + data.totalFacturas.toFixed(2), 40, 100);
      doc.text( 'Total Boletas: ' + data.totalBoletas.toFixed(2), 180, 100);
      doc.text( 'Total N. Venta: ' + data.totalNotas.toFixed(2), 300, 100);
      doc.text( 'Total Efectivo: ' + data.totalEfectivo.toFixed(2) , 40, 130);
      doc.text( 'Total Tarjeta: ' + data.totalTarjeta.toFixed(2) , 180, 130);
      // tslint:disable-next-line:max-line-length
      const TotalGeneralDia = data.totalVentas + data.DatosCajas.totalCajasChicas + data.DatosIngreso.ingresoMostrar - data.DatosIngreso.egresoMostrar - data.totalTarjeta;

      // tslint:disable-next-line:max-line-length
      // const TotalGeneralDia = data.totalVentas + data.DatosCajas.totalCajasChicas + data.DatosIngreso.ingresos - data.DatosIngreso.egresos - data.totalTarjeta;
      doc.setFont('Arial', 'bold');
      doc.text( 'TOTAL GENERAL: ' + (TotalGeneralDia).toFixed(2) , 300, 145);
      const index = 165;
      // tslint:disable-next-line:max-line-length
      // if (! data.DatosCajas.datosFormatoCajaChica.length && !data.DatosIngreso.formateadoIngresosGeneral.length && !data.formatoVentasGeneral.length) {
      // tslint:disable-next-line:max-line-length
      if (! data.DatosCajas.datosFormatoCajaChica.length && !data.DatosIngreso.formatoIngresosMostrar.length && !data.formatoVentasGeneral.length) {
        doc.text( 'No se encontraron registros.', 40, 165);
      }
      if ( data.DatosCajas.datosFormatoCajaChica.length){
        doc.autoTable({
          head: [['#', 'Vendedor', 'Dni', 'Estado Caja', 'S. Inicial', 'S. Final']],
          body: data.DatosCajas.datosFormatoCajaChica,
          startY: index,
          theme: 'striped',
        });
      }
      if (data.DatosIngreso.formatoIngresosMostrar.length){
        console.log('datos Caja', data.DatosCajas.datosFormatoCajaChica );
        let comprobar = false;
        if (!data.DatosCajas.datosFormatoCajaChica.length){
          comprobar = true;
          console.log('no existe');
        }
        doc.autoTable({
          head: [['#', 'Vendedor', 'Dni', 'Tipo', 'Detalles', 'Monto']],
          body: data.DatosIngreso.formatoIngresosMostrar,
          startY: comprobar === true ? index : false,
          theme: 'grid',
        });

      }
      if ( data.formatoVentasGeneral.length){
        let comprobar = false;
        if (!data.DatosCajas.datosFormatoCajaChica.length && !data.DatosIngreso.formatoIngresosMostrar.length){
          comprobar = true;
          console.log('no existe');
        }
        doc.autoTable({
          head: [['#', 'Vend.', 'Tipo Doc.', 'Num Doc.', 'Fecha emisión', 'Cliente' , 'N. Doc.', 'Estado', 'M pago', 'Total']],
          body: data.formatoVentasGeneral,
          startY: comprobar === true ? index : false,
          theme: 'grid',
        });
        // index = index + (this.datosReporteVentaGeneral.length * 37) ;
      }
      window.open(doc.output('bloburl').toString(), '_blank');
      // doc.save('reporte General Ventas ' + dia + '.pdf');
    });
  }

  // ------------FIN REPORTE GENERAL------------
  // ------------INICIO REPORTE GENERAL PDF TICKED FORMATEO-----------
  async consultaVentaReporteGeneral2(dia: any) {
    // await this.consultaIngresoEgreso(dia);
    const DatosIngreso1 = await this.consultaIngresoEgreso(dia);
    const DatosCajas1 = await this.consultaCajasDia(dia);
    // ............ Inicio DATOS generales
    // tslint:disable-next-line:prefer-const
    let datosReporteVentaGeneral = [];

    let totalVentas1 = 0;
    let totalAnulados1 = 0;
    let numBoletas1 = 0;
    let numFacturas1 = 0;
    let numNotas1 = 0;
    let totalBoletas1 = 0;
    let totalFacturas1 = 0;
    let totalNotas1 = 0;
    let totalEfectivo1 = 0;
    let totalETarjeta1 = 0;
    let totalPorCobrar1 = 0;
    // ............Fin DATOS generales

    let boletasAnuladas1 = 0;
    let facturasAnuladas1 = 0;
    let notasAnuladas1 = 0;
    let boletasAnuladasAnuladas1 = 0;
    let facturasAnuladasAnuladas1 = 0;
    let notasAnuladasAnuladas1 = 0;

    const arrayDni  = [];
    const vendedores = [];
    const arrayVendDatos = [];
    return this.dataApi.obtenerVentasPorDia(this.sede.toLowerCase(), dia).then( snapshot => {
      console.log('snapshot', snapshot);
      if (snapshot.length === 0) {
        const juntos = {
          totalVentas: totalVentas1,
          totalAnulados:  totalAnulados1,
          numBoletas : numBoletas1,
          numFacturas : numFacturas1,
          numNotas :  numNotas1,
          totalBoletas : totalBoletas1,
          totalFacturas : totalFacturas1,
          totalNotas : totalNotas1,
          totalEfectivo : totalEfectivo1,
          totalTarjeta : totalETarjeta1,
          formatoVentasGeneral : [],
          totalPorCobrar: totalPorCobrar1,
          // ..........................
          formatoVentasTiked: null,

          boletasAnuladas: boletasAnuladas1,
          facturasAnuladas: facturasAnuladas1,
          notasAnuladas: notasAnuladas1,
          numBoletasAnuladas : boletasAnuladasAnuladas1,
          numFacturasAnuladas : facturasAnuladasAnuladas1,
          numNotasAnuladas :  notasAnuladasAnuladas1,
          // ....................................
          DatosIngreso: DatosIngreso1,
          DatosCajas: DatosCajas1

        };
        return(juntos);
      } else {
        let contador = 0;
        for (const datos of snapshot) {
          contador++;
          let formato: any;
          formato = [
            contador,
            this.convertirMayuscula(datos.vendedor.nombre) || null,
            this.convertirMayuscula(datos.tipoComprobante) || null,
            datos.serieComprobante + '-' + datos.numeroComprobante,
            // tslint:disable-next-line:max-line-length
            datos.fechaEmision ? this.datePipe.transform(new Date(moment.unix(datos.fechaEmision.seconds).format('D MMM YYYY H:mm')), 'short') : null,
            this.convertirMayuscula(datos.cliente.nombre) || null,
            datos.cliente.numDoc || null,
            this.convertirMayuscula(datos.estadoVenta),
            this.convertirMayuscula(datos.tipoPago),
            redondeoDecimal( (datos.totalSinAdelanto ? datos.totalSinAdelanto : datos.totalPagarVenta), 2).toFixed(2)
          ];
          datosReporteVentaGeneral.push(formato);

          if (datos.estadoVenta === 'anulado'  && !datos.porCobrar && !datos.canjeComprobante){
            // totalAnulados1 += datos.totalPagarVenta;
            if (datos.totalSinAdelanto){
              totalAnulados1 = totalAnulados1 + datos.totalSinAdelanto;
            }else {
              totalAnulados1 = totalAnulados1 + datos.totalPagarVenta;
            }

            if (datos.tipoComprobante === 'boleta'){
              boletasAnuladasAnuladas1++;
              boletasAnuladas1 = datos.totalPagarVenta;
            }
            if (datos.tipoComprobante === 'factura'){
              facturasAnuladasAnuladas1++;
              facturasAnuladas1 = datos.totalPagarVenta;
            }
            if (datos.tipoComprobante === 'n. venta'){
              notasAnuladasAnuladas1++;
              notasAnuladas1 = datos.totalPagarVenta;
            }
          }else {
            if (!datos.porCobrar && !datos.canjeComprobante){
              if (datos.totalSinAdelanto){
                totalVentas1 += datos.totalSinAdelanto;
              } else{
                totalVentas1 += datos.totalPagarVenta;
              }
            }
            if (datos.porCobrar){
              if (datos.totalSinAdelanto){
                totalPorCobrar1 += datos.totalSinAdelanto;
              } else{
                totalPorCobrar1 += datos.totalPagarVenta;
              }
            }
            if (datos.tipoPago === 'efectivo' && !datos.porCobrar && !datos.canjeComprobante) {
              if (datos.totalSinAdelanto){
                totalEfectivo1 += datos.totalSinAdelanto;
              } else{
                totalEfectivo1 += datos.totalPagarVenta;

              }
            }
            if (datos.tipoPago === 'tarjeta' && !datos.porCobrar && !datos.canjeComprobante) {
              if (datos.totalSinAdelanto){
                totalETarjeta1 += datos.totalSinAdelanto;
              }else{
                totalETarjeta1 += datos.totalPagarVenta;
              }
            }
          }
          if (datos.tipoComprobante === 'boleta'){
            numBoletas1++;
            if (datos.estadoVenta !== 'anulado' && !datos.porCobrar && !datos.canjeComprobante){
              if (datos.totalSinAdelanto){
                totalBoletas1 += datos.totalSinAdelanto;
              } else{
                totalBoletas1 += datos.totalPagarVenta;
              }
            }
          }
          if (datos.tipoComprobante === 'factura'){
            numFacturas1++;
            if (datos.estadoVenta !== 'anulado' && !datos.porCobrar && !datos.canjeComprobante){
              if (datos.totalSinAdelanto){
                totalFacturas1 += datos.totalSinAdelanto;
              } else{
                totalFacturas1 += datos.totalPagarVenta;
              }
            }
          }
          if (datos.tipoComprobante === 'n. venta'){
            numNotas1++;
            if (datos.estadoVenta !== 'anulado' && !datos.porCobrar && !datos.canjeComprobante){
              if (datos.totalSinAdelanto){
                totalNotas1 += datos.totalSinAdelanto;
              } else{

                totalNotas1 += datos.totalPagarVenta;
              }
            }
          }
          const dni = datos.vendedor.dni;
          if (typeof(vendedores[dni]) === 'undefined') {
            console.log('no existe aun', vendedores[dni], snapshot);
            vendedores[dni] = {
              montoFinal: 0,
              nombreVendedor: datos.vendedor.nombre,
              totalVentas: 0
            };
            arrayDni.push(dni);
            if (datos.estadoVenta !== 'anulado' && !datos.porCobrar && !datos.canjeComprobante) {
              vendedores[dni].totalVentas++;
              vendedores[dni].montoFinal += redondeoDecimal( datos.totalPagarVenta, 2);
            }

          }
          else {
            console.log('ya existe solo apila');
            if (datos.estadoVenta !== 'anulado' && !datos.porCobrar && !datos.canjeComprobante) {
              vendedores[dni].totalVentas++;
              vendedores[dni].montoFinal += redondeoDecimal( datos.totalPagarVenta, 2);
            }

          }
        }
        for (const dni of arrayDni) {
          arrayVendDatos.push(vendedores[dni]);
        }
        console.log('datos Vendedor', arrayVendDatos[0]);
        if (contador === snapshot.length) {
          const juntos = {
            totalVentas: totalVentas1,
            totalAnulados:  totalAnulados1,
            numBoletas : numBoletas1,
            numFacturas : numFacturas1,
            numNotas :  numNotas1,
            totalBoletas : totalBoletas1,
            totalFacturas : totalFacturas1,
            totalNotas : totalNotas1,
            totalEfectivo : totalEfectivo1,
            totalTarjeta : totalETarjeta1,
            formatoVentasGeneral: datosReporteVentaGeneral,
            totalPorCobrar: totalPorCobrar1,

            formatoVentasTiked: arrayVendDatos,

            boletasAnuladas: boletasAnuladas1,
            facturasAnuladas: facturasAnuladas1,
            notasAnuladas: notasAnuladas1,
            numBoletasAnuladas : boletasAnuladasAnuladas1,
            numFacturasAnuladas : facturasAnuladasAnuladas1,
            numNotasAnuladas :  notasAnuladasAnuladas1,
            // ....................................
            DatosIngreso: DatosIngreso1,
            DatosCajas: DatosCajas1

          };
          return(juntos);
        }
      }
    });
  }
  // ------------FIN REPORTE GENERAL PDF TICKED FORMATEO-----------
  // ------------INICIO REPORTE GENERAL TICKED-----------
  ReporteTiket(dia: any) {
    return this.consultaVentaReporteGeneral2(dia).then((data: any) => {
      console.log('lista de ventas', data);
      let index = 0;

      const doc = new jsPDF( 'p', 'mm', [45, 31 + (data.formatoVentasTiked.length * 2) + 42]);
      doc.addImage(this.LogoEmpresa, 'JPEG', 11, 1, 22, 8);
      doc.setFontSize(6);
      doc.setFont('helvetica');
      doc.text('Reporte General de ventas POS', 22.5, 12, {align: 'center'});

      doc.text('HORA:' +  formatDate(new Date(), 'HH:mm aa', 'en'), 22.5, 17, {align: 'center'});
      doc.text(this.sede, 22.5, 20, {align: 'center'});
      doc.text( 'Fecha Inicio: ', 2 , 23, {align: 'left'});
      doc.text( dia, 43 , 23, {align: 'right'});
      doc.text( 'Fecha Final: ', 2 , 25, {align: 'left'});
      doc.text( dia, 43 , 25, {align: 'right'});
      if (!isNullOrUndefined(data.formatoVentasTiked) || data.formatoVentasTiked.length) {

      doc.text( '____________________________________', 22.5, 26, {align: 'center'});

      doc.text( 'Cajero. ', 2 , 29, {align: 'left'});
      doc.text( 'Cantidad. ', 22.5 , 29, {align: 'center'});
      doc.text( 'S/. ', 43 , 29, {align: 'right'});
      doc.text( '____________________________________', 22.5, 30, {align: 'center'});
      // tslint:disable-next-line:prefer-const
      index += 31;

      for (const vendedor of data.formatoVentasTiked) {
        console.log('numNotas' , typeof(vendedor.numNotas), vendedor.numNotas);
        console.log('vendedor', vendedor);
        doc.text( vendedor.nombreVendedor, 2 , index + 2, {align: 'left'});
        // tslint:disable-next-line:max-line-length
        doc.text( (vendedor.totalVentas) + '' , 22.5 , index + 2, {align: 'center'});
        doc.text( vendedor.montoFinal.toFixed(2), 43 , index + 2, {align: 'right'});
        index = index + 2;
      }
      doc.text( '____________________________________', 22.5, index + 1 , {align: 'center'});
      doc.text('Tipo', 2, index + 4 , {align: 'left'});
      doc.text( 'Nro. ', 22.5 , index + 4, {align: 'center'});
      doc.text( 'S/. ', 43 , index + 4, {align: 'right'});
      doc.text( '____________________________________', 22.5, index + 5, {align: 'center'});
      doc.text('Facturas', 2, index + 8 , {align: 'left'});
      doc.text( '' + data.numFacturas, 22.5 , index + 8, {align: 'center'});
      doc.text( '' + data.totalFacturas.toFixed(2), 43 , index + 8, {align: 'right'});
      doc.text('Boletas', 2, index + 10 , {align: 'left'});
      doc.text( '' + data.numBoletas, 22.5 , index + 10, {align: 'center'});
      doc.text( '' + data.totalBoletas.toFixed(2), 43 , index + 10, {align: 'right'});
      doc.text('N. venta', 2, index + 12 , {align: 'left'});
      doc.text( '' + data.numNotas, 22.5 , index + 12, {align: 'center'});
      doc.text( '' + data.totalNotas.toFixed(2), 43 , index + 12, {align: 'right'});
      doc.text('Fact. Anuladas', 2, index + 14 , {align: 'left'});
      doc.text( '' + data.numFacturasAnuladas, 22.5 , index + 14, {align: 'center'});
      doc.text( '' + data.facturasAnuladas.toFixed(2), 43 , index + 14, {align: 'right'});
      doc.text('Bol. Anuladas', 2, index + 16 , {align: 'left'});
      doc.text( '' + data.numBoletasAnuladas, 22.5 , index + 16, {align: 'center'});
      doc.text( '' + data.boletasAnuladas.toFixed(2), 43 , index + 16, {align: 'right'});
      doc.text('N.Ventas Anuladas', 2, index + 18 , {align: 'left'});
      doc.text( '' + data.numNotas, 22.5 , index + 18, {align: 'center'});
      doc.text( '' + data.notasAnuladas.toFixed(2), 43 , index + 18, {align: 'right'});
      doc.text( '____________________________________', 22.5, index + 19, {align: 'center'});
      doc.text('Total Efectivo', 2, index + 22 , {align: 'left'});
      doc.text( '' + data.totalEfectivo.toFixed(2), 43 , index + 22, {align: 'right'});
      doc.text('Total Tarjeta', 2, index + 24 , {align: 'left'});
      doc.text( '' + data.totalTarjeta.toFixed(2), 43 , index + 24, {align: 'right'});
      doc.text('Total Ventas', 2, index + 26 , {align: 'left'});
      doc.text( '' + data.totalVentas.toFixed(2), 43 , index + 26, {align: 'right'});
      doc.text('Ingresos', 2, index + 28 , {align: 'left'});
      doc.text( '' + data.DatosIngreso.ingresos.toFixed(2), 43 , index + 28, {align: 'right'});
      doc.text('Egresos', 2, index + 30 , {align: 'left'});
      doc.text( '' + data.DatosIngreso.egresos.toFixed(2), 43 , index + 30, {align: 'right'});
      doc.text('Apertura Cajas', 2, index + 32 , {align: 'left'});
      doc.text( '' + data.DatosCajas.totalCajasChicas.toFixed(2), 43 , index + 32, {align: 'right'});
      doc.text( '____________________________________', 22.5, index + 33, {align: 'center'});
      doc.setFontSize(6.5);
      doc.setFont('helvetica', 'bold');
      // tslint:disable-next-line:max-line-length
      doc.text('TOTAL CAJA: ' + ( data.DatosCajas.totalCajasChicas + data.totalVentas + data.DatosIngreso.ingresos - data.DatosIngreso.egresos).toFixed(2), 2, index + 37 , {align: 'left'});

      index = index + 38;

      }
      else{
      index += 28;
      doc.text( 'No se encontraron registros ', 2 , 29, {align: 'left'});

      }
      window.open(doc.output('bloburl').toString(), '_blank');
      // doc.save('reporte tiket General Ventas ' + dia + '.pdf');
      });
  }
  // ------------FIN REPORTE GENERAL TICKED-----------
  // ....................... INICIO REPORTE GENERAL DE INGRESOS Y EGRESOS
  ReportePDFDiaIngresoEgreso(dia: any){
    console.log('dia', dia);
    this.consultaIngresoEgreso(dia).then((data: any) => {
      console.log('datos', data);
      const doc = new jsPDF('portrait', 'px', 'a4') as jsPDFWithPlugin;
      doc.setFontSize(16);
      doc.setFont('bold');
      doc.text('Reporte de Ingresos y Egresos General', 120, 30);
      doc.addImage(this.LogoEmpresa, 'JPEG', 370, 20, 30, 15);
      doc.setLineWidth(0.5);
      doc.line(120, 35, 330, 35);
      doc.rect(30, 40, 387, 60); // empty square
      doc.setFontSize(12);
      doc.text( 'Empresa:', 40, 55);
      doc.text( 'RUC:', 40, 70);
      doc.text( this.nombreEmpresa + ' - ' + this.sede.toUpperCase(), 75, 55);
      doc.text( this.RUC, 64, 70);
      doc.setFontSize(12);
      doc.text( 'Fecha reporte: ' + dia, 300, 70);
      doc.text( 'Hora: ' + formatDate(new Date(), 'HH:mm aa', 'en'), 300, 80);
      doc.setFont('bold', 'bold');
      doc.text( 'Ingresos: ' + data.ingresoMostrar.toFixed(2)  , 40, 85); // data.ingresos
      doc.text( 'Egresos: ' + data.egresoMostrar.toFixed(2) , 180, 85); // data.egresos
      // doc.text( dia, 355, 55);
      if (isNullOrUndefined(data.formatoIngresosMostrar) || !data.formatoIngresosMostrar.length) {
        doc.text( 'No se encontraron registros.', 40, 115);
        } else {
          doc.autoTable({
            head: [['#', 'Dni', 'Nombre', 'Tipo', 'Detalles', 'Monto']],
            body: data.formatoIngresosMostrar,
            startY: 115 ,
            theme: 'grid',
          });
        }
      window.open(doc.output('bloburl').toString(), '_blank');
      // doc.save('reporteIngresoEgreso ' + formatDate(new Date(), 'dd-MM-yyyy', 'en') + '.pdf');
    });
  }
  async consultaIngresoEgreso(dia) {
    let Ingresos = 0;
    let Egresos = 0;
    let ingresoMostrar1 = 0;
    let egresoMostrar1 = 0;
    let datosFormatoIngresoEgreso = [];
    let datosFormatoMostrar = [];
    return this.dataApi.obtenerIngresoEgresoDia(this.sede.toLowerCase(), dia).then( snapshot => {
      console.log('snapshot', snapshot);
      if (snapshot.length === 0) {
        const juntos = {
          ingresos: 0,
          egresos: 0,
          ingresoMostrar: 0,
          egresoMostrar: 0,
          formateadoIngresosGeneral: [],
          formatoIngresosMostrar: []
        };
        return juntos;
        // return null;
      } else {
        datosFormatoIngresoEgreso = [];
        datosFormatoMostrar = [];
        let contador = 0;
        for (const datos of snapshot) {
          if (datos.tipo === 'ingreso'){
            Ingresos += parseFloat(datos.monto);
            // console.log(parseFloat(datos.monto));
            if (!datos.noMostrar){
              ingresoMostrar1 += parseFloat(datos.monto);
            }
          }
          if (datos.tipo === 'egreso'){
            Egresos += parseFloat(datos.monto);
            if (!datos.noMostrar){
              egresoMostrar1 += parseFloat(datos.monto);
            }
          }
          contador++;
          if (!datos.noMostrar){
            let formato2: any;
            formato2 = [
              contador,
              datos.nombreVendedor ? datos.nombreVendedor.toUpperCase() : null,
              datos.dniVendedor ? datos.dniVendedor.toUpperCase() : null,
              datos.tipo ? datos.tipo.toUpperCase() : null,
              datos.detalles ? datos.detalles.toUpperCase() : null,
              datos.monto ? parseFloat(datos.monto).toFixed(2) : '0.00',
            ];
            datosFormatoMostrar.push(formato2);

          }
          let formato: any;
          formato = [
            contador,
            datos.nombreVendedor ? this.convertirMayuscula(datos.nombreVendedor) : null,
            datos.dniVendedor ? this.convertirMayuscula(datos.dniVendedor) : null,
            datos.tipo ? this.convertirMayuscula(datos.tipo) : null,
            datos.detalles ? this.convertirMayuscula(datos.detalles) : null,
            datos.monto ? parseFloat(datos.monto).toFixed(2) : '0.00',
          ];
          datosFormatoIngresoEgreso.push(formato);

        }
        const juntos = {
          ingresos: Ingresos,
          egresos: Egresos,
          ingresoMostrar: ingresoMostrar1,
          egresoMostrar: egresoMostrar1,
          formateadoIngresosGeneral: datosFormatoIngresoEgreso,
          formatoIngresosMostrar: datosFormatoMostrar
        };
        return juntos;
        // return snapshot;
      }
    });

  }
  // ....................... FIN REPORTE GENERAL DE INGRESOS Y EGRESOS
  // ....................... INICIO REPORTE VENDEDOR DE INGRESOS Y EGRESOS
  ReportePDFDiaIngresoEgresoVendedor(dia: any, dniVendedor, nombreVendedor){
    this.consultaIngresoEgresoVendedor(dia, dniVendedor).then((data: any) => {
      console.log('datos', data);
      const doc = new jsPDF('portrait', 'px', 'a4') as jsPDFWithPlugin;
      doc.setFontSize(16);
      doc.setFont('bold');
      doc.text('Reporte de Ingresos y Egresos ' + nombreVendedor, 120, 30);
      doc.addImage(this.LogoEmpresa, 'JPEG', 370, 20, 30, 15);
      doc.setLineWidth(0.5);
      doc.line(120, 35, 290, 35);
      doc.rect(30, 40, 387, 60); // empty square
      doc.setFontSize(12);
      doc.text( 'Empresa: ' + this.nombreEmpresa + ' - ' + this.sede.toUpperCase(), 40, 55);
      doc.text( 'RUC: ' + this.RUC, 40, 70);
      doc.setFontSize(12);
      doc.text( 'Fecha reporte: ' + dia, 300, 70);
      doc.text( 'Hora: ' + formatDate(new Date(), 'HH:mm aa', 'en'), 300, 80);
      doc.setFont('bold', 'bold');
      doc.text( 'Ingresos: ' + data.ingresoMostrar.toFixed(2)  , 40, 85);
      doc.text( 'Egresos: ' +  data.egresoMostrar.toFixed(2) , 180, 85);
      if (isNullOrUndefined(data.formatoMostrarIngresosEgresos) || !data.formatoMostrarIngresosEgresos.length) {
        doc.text( 'No se encontraron registros.', 40, 115);
        } else {
          doc.autoTable({
            head: [['#', 'Dni', 'Nombre', 'Tipo', 'Detalles', 'Monto']],
            body: data.formatoMostrarIngresosEgresos,
            startY: 115 ,
            theme: 'grid',
          });
        }
      window.open(doc.output('bloburl').toString(), '_blank');
      // doc.save('reporteIngresoEgreso ' + formatDate(new Date(), 'dd-MM-yyyy', 'en') + '.pdf');
    });
  }
  consultaIngresoEgresoVendedor(dia, dniVendedor) {
    let ingresoMostrar1 = 0;
    let egresoMostrar1 = 0;
    let IngresosVend = 0;
    let EgresosVend = 0;
    // tslint:disable-next-line:prefer-const
    let datosFormatoIngresoEgresoVend = [];
    let datosFormatoMostrar = [];
    return this.dataApi.obtenerIngresoEgresoDiaVendedor(this.sede.toLowerCase(), dia, dniVendedor).then( snapshot => {
      console.log('snapshot', snapshot);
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
        datosFormatoIngresoEgresoVend = [];
        datosFormatoMostrar = [];
        let contador = 0;
        for (const datos of snapshot) {
          contador++;
          if (datos.tipo === 'ingreso'){
            IngresosVend += parseFloat(datos.monto);
            if (!datos.noMostrar){
              ingresoMostrar1 += parseFloat(datos.monto);
            }
          }
          if (datos.tipo === 'egreso'){
            EgresosVend += parseFloat(datos.monto);
            if (!datos.noMostrar){
              egresoMostrar1 += parseFloat(datos.monto);
            }
          }
          if (!datos.noMostrar){
            let formato1: any;
            formato1 = [
              contador,
              datos.nombreVendedor ? this.convertirMayuscula(datos.nombreVendedor) : null,
              datos.dniVendedor ? this.convertirMayuscula(datos.dniVendedor ) : null,
              datos.tipo ?  this.convertirMayuscula(datos.tipo) : null,
              datos.detalles ?  this.convertirMayuscula(datos.detalles) : null,
              datos.monto ? parseFloat(datos.monto).toFixed(2) : '0.00',
            ];
            datosFormatoMostrar.push(formato1);

          }
          let formato: any;
          formato = [
            contador,
            datos.nombreVendedor ?  this.convertirMayuscula(datos.nombreVendedor) : null,
            datos.dniVendedor ?  this.convertirMayuscula(datos.dniVendedor) : null,
            datos.tipo ?  this.convertirMayuscula(datos.tipo) : null,
            datos.detalles ?  this.convertirMayuscula(datos.detalles) : null,
            datos.monto ? parseFloat(datos.monto).toFixed(2) : '0.00',
          ];
          datosFormatoIngresoEgresoVend.push(formato);
        }
        const juntos = {
          ingresos: IngresosVend,
          egresos:  EgresosVend,
          ingresoMostrar: ingresoMostrar1,
          egresoMostrar: egresoMostrar1,
          formateadoIngresosCaja: datosFormatoIngresoEgresoVend,
          formatoMostrarIngresosEgresos: datosFormatoMostrar
        };

        return juntos;
      }
    });
  }
  // ....................... FIN REPORTE VENDEDOR DE INGRESOS Y EGRESOS
  // ....................... INICIO CONSULTA CAJA CHICA
  consultaCajasDia(dia) {

    let totalCajasChicas1 = 0;
    let datosFormatoCajaChica1 = [];
    return this.dataApi.obtenerCajasChicasDia(this.sede, dia).then( snapshot => {
      console.log('cajas chicas del dia', snapshot);
      if (!snapshot.length) {
        const juntos = {
          totalCajasChicas: totalCajasChicas1,
          datosFormatoCajaChica: datosFormatoCajaChica1
        };
        return juntos;
        // return null;
      } else {
        datosFormatoCajaChica1 = [];
        let contador = 0;
        for (const datos of snapshot) {
          totalCajasChicas1 += parseFloat(datos.saldoInicial);
          contador++;
          let formato: any;
          formato = [
            contador,
            datos.nombreVendedor ? this.convertirMayuscula(datos.nombreVendedor ) : null,
            datos.dniVendedor ?  this.convertirMayuscula(datos.dniVendedor) : null,
            datos.estado ? this.convertirMayuscula(datos.estado) : null,
            datos.saldoInicial ? datos.saldoInicial.toFixed(2) : '0.00',
            datos.saldoFinal ? datos.saldoFinal.toFixed(2) : null,
          ];
          datosFormatoCajaChica1.push(formato);
          // console.log(this.Ingresos, this.Egresos);

        }
        // return snapshot;
        const juntos = {
          totalCajasChicas: totalCajasChicas1,
          datosFormatoCajaChica: datosFormatoCajaChica1
        };
        return juntos;
      }
    });

  }
  // ....................... FIN CONSULTA CAJA CHICA
    convertirMayuscula(letra: string) {
    const textoAreaDividido = letra.split(' ');
    let letraCompleta = '';
    for (const iterator of textoAreaDividido) {
      letraCompleta = letraCompleta + iterator.charAt(0).toUpperCase() + iterator.slice(1) + ' ';
    }
    return letraCompleta;
  }


}
