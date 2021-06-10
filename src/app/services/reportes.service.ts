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
// tslint:disable-next-line:class-name
interface jsPDFWithPlugin extends jsPDF {

  autoTable: (options: UserOptions) => jsPDF;
 }
@Injectable({
  providedIn: 'root',
})

export class ReportesService {
  LogoEmpresa = GENERAL_CONFIG.datosEmpresa.logo;
  RUC = GENERAL_CONFIG.datosEmpresa.ruc;
  nombreEmpresa = GENERAL_CONFIG.datosEmpresa.razon_social;

  sede = this.storage.datosAdmi.sede;
  Ingresos = 0;
  Egresos = 0;
  totalCajasChicas = 0;
  datosFormatoCajaChica = [];
  // IngresosVend = 0;
  // EgresosVend = 0;
  // datosFormatoIngresoEgresoVend = [];
  datosReporteVentaGeneral = [];
  datosFormatoIngresoEgreso = [];


  constructor(
              private dataApi: DataBaseService,
              private datePipe: DatePipe,
              private storage: StorageService
  ) {}
  // ------------INICIO REPORTE GENERAL------------
  ReporteVentaDiaGeneralPDF2(dia) {
    return this.consultaVentaReporteGeneral2(dia).then( (data: any) => {
      console.log('datos Generales', data);
      const doc = new jsPDF('portrait', 'px', 'a4') as jsPDFWithPlugin;
      doc.setFontSize(16);
      doc.setFont('bold');
      doc.text('Reporte General de ventas POS', 120, 30);
      doc.addImage(this.LogoEmpresa, 'JPEG', 370, 20, 30, 15);
      doc.setLineWidth(0.5);
      doc.line(120, 35, 290, 35);
      doc.rect(30, 40, 387, 115); // empty square
      doc.setFontSize(12);
      doc.text( 'Empresa: ' + this.nombreEmpresa + ' ,' + this.sede, 40, 55);
      doc.text( 'RUC: ' + this.RUC, 40, 70);
      doc.text( 'Fecha reporte: ' + dia, 300, 55);
      doc.text( 'Ingresos: ' + this.Ingresos.toFixed(2) , 40, 130);
      doc.text( 'Egresos: ' + this.Egresos.toFixed(2) , 180, 130);
      doc.text( 'TOTAL CAJA: ' + (data.totalVentas + this.Ingresos - this.Egresos - data.totalTarjeta).toFixed(2) , 300, 145);
      doc.text( 'Total Venta: ' + data.totalVentas.toFixed(2), 40, 115);
      doc.text( 'Total Anulados: ' + data.totalAnulados.toFixed(2), 180, 115);
      doc.text( 'N° Facturas: ' + data.numFacturas, 40, 85);
      doc.text( 'N° Boletas: ' + data.numBoletas, 180, 85);
      doc.text( 'N° Notas de Venta: ' + data.numNotas, 300, 85);
      doc.text( 'Total Facturas: ' + data.totalFacturas.toFixed(2), 40, 100);
      doc.text( 'Total Boletas: ' + data.totalBoletas.toFixed(2), 180, 100);
      doc.text( 'Total N. Venta: ' + data.totalNotas.toFixed(2), 300, 100);
      doc.text( 'Total Efectivo: ' + data.totalEfectivo.toFixed(2) , 40, 145);
      doc.text( 'Total Tarjeta: ' + data.totalTarjeta.toFixed(2) , 180, 145);
      if (isNullOrUndefined(data.formatoVentasGeneral)) {
      doc.text( 'No se encontraron registros.', 40, 165);
      } else {
        doc.autoTable({
          head: [['#', 'Vend.', 'Tipo Doc.', 'Documento', 'Fecha emisión', 'Cliente' , 'N. Doc.', 'Estado', 'M pago', 'Total']],
          body: data.formatoVentasGeneral,
          startY: 165,
          theme: 'grid',
        });
      }
      window.open(doc.output('bloburl').toString(), '_blank');
      // doc.save('reporte General Ventas ' + dia + '.pdf');
    });
  }
  // ------------FIN REPORTE GENERAL------------
  // ------------INICIO REPORTE GENERAL PDF TICKED FORMATEO-----------
  consultaVentaReporteGeneral2(dia: any) {
    this.consultaIngresoEgreso(dia);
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
          formatoVentasGeneral : null,
          // ..........................
          formatoVentasTiked: null,

          boletasAnuladas: boletasAnuladas1,
          facturasAnuladas: facturasAnuladas1,
          notasAnuladas: notasAnuladas1,
          numBoletasAnuladas : boletasAnuladasAnuladas1,
          numFacturasAnuladas : facturasAnuladasAnuladas1,
          numNotasAnuladas :  notasAnuladasAnuladas1,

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
            redondeoDecimal( datos.totalPagarVenta, 2).toFixed(2)
          ];
          datosReporteVentaGeneral.push(formato);

          if (datos.estadoVenta === 'anulado'){
            totalAnulados1 += datos.totalPagarVenta;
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
            totalVentas1 += datos.totalPagarVenta;
            if (datos.tipoPago === 'efectivo') {
              totalEfectivo1 += datos.totalPagarVenta;
            }
            if (datos.tipoPago === 'tarjeta') {
              totalETarjeta1 += datos.totalPagarVenta;
            }
          }
          if (datos.tipoComprobante === 'boleta'){
            numBoletas1++;
            if (datos.estadoVenta !== 'anulado'){
              totalBoletas1 += datos.totalPagarVenta;
            }
          }
          if (datos.tipoComprobante === 'factura'){
            numFacturas1++;
            if (datos.estadoVenta !== 'anulado'){
              totalFacturas1 += datos.totalPagarVenta;
            }
          }
          if (datos.tipoComprobante === 'n. venta'){
            numNotas1++;
            if (datos.estadoVenta !== 'anulado'){
              totalNotas1 += datos.totalPagarVenta;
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
            if (datos.estadoVenta !== 'anulado') {
              vendedores[dni].totalVentas++;
              vendedores[dni].montoFinal += redondeoDecimal( datos.totalPagarVenta, 2);
            }

          }
          else {
            console.log('ya existe solo apila');
            if (datos.estadoVenta !== 'anulado') {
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
            formatoVentasTiked: arrayVendDatos,

            boletasAnuladas: boletasAnuladas1,
            facturasAnuladas: facturasAnuladas1,
            notasAnuladas: notasAnuladas1,
            numBoletasAnuladas : boletasAnuladasAnuladas1,
            numFacturasAnuladas : facturasAnuladasAnuladas1,
            numNotasAnuladas :  notasAnuladasAnuladas1,

          };
          return(juntos);
        }
      }
    });
  }
  // ------------FIN REPORTE GENERAL PDF TICKED FORMATEO-----------
  ReporteVentaDiaGeneralPDF(dia) {
    return this.consultaVentaReporteGeneral(dia).then( (data: any) => {
      console.log('datos', data);
      const doc = new jsPDF('portrait', 'px', 'a4') as jsPDFWithPlugin;
      doc.setFontSize(16);
      doc.setFont('bold');
      doc.text('Reporte General de ventas POS', 120, 30);
      doc.addImage(this.LogoEmpresa, 'JPEG', 370, 20, 30, 15);
      doc.setLineWidth(0.5);
      doc.line(120, 35, 290, 35);
      doc.rect(30, 40, 387, 115); // empty square
      doc.setFontSize(12);
      doc.text( 'Empresa: ' + this.nombreEmpresa + ' - ' + this.sede.toUpperCase(), 40, 55);
      doc.text( 'RUC: ' + this.RUC, 40, 70);
      doc.setFontSize(12);
      doc.text( 'Fecha reporte: ' + dia, 300, 64);
      let totalVentas = 0;
      let totalAnulados = 0;
      let numBoletas = 0;
      let numFacturas = 0;
      let numNotas = 0;
      let totalBoletas = 0;
      let totalFacturas = 0;
      let totalNotas = 0;
      let totalEfectivo = 0;
      let totalETarjeta = 0;
      let totalPorCobrar = 0;
      doc.text( 'Ingresos: ' + this.Ingresos.toFixed(2) , 40, 145);
      doc.text( 'Egresos: ' + this.Egresos.toFixed(2) , 180, 145);
      doc.text( 'Total Saldo Inicial: ' + this.totalCajasChicas.toFixed(2) , 300, 130);
      if (isNullOrUndefined(data)) {
        // tslint:disable-next-line:max-line-length
        doc.text( 'TOTAL GENERAL: ' + (totalVentas + this.totalCajasChicas + this.Ingresos - this.Egresos - totalETarjeta).toFixed(2) , 300, 145);
        doc.text( 'Total Venta: ' + totalVentas.toFixed(2), 40, 115);
        doc.text( 'Total Anulados: ' + totalAnulados.toFixed(2), 180, 115);
        doc.text( 'Total por Cobrar: ' + totalPorCobrar.toFixed(2), 300, 115);
        doc.text( 'N° Facturas: ' + numFacturas, 40, 85);
        doc.text( 'N° Boletas: ' + numBoletas, 180, 85);
        doc.text( 'N° Notas de Venta: ' + numNotas, 300, 85);
        doc.text( 'Total Facturas: ' + totalFacturas.toFixed(2), 40, 100);
        doc.text( 'Total Boletas: ' + totalBoletas.toFixed(2), 180, 100);
        doc.text( 'Total N. Venta: ' + totalNotas.toFixed(2), 300, 100);
        doc.text( 'Total Efectivo: ' + totalEfectivo.toFixed(2) , 40, 130);
        doc.text( 'Total Tarjeta: ' + totalETarjeta.toFixed(2) , 180, 130);
        } else {
          for (const item of data) {
            if (item.estadoVenta === 'anulado' && !item.porCobrar && !item.canjeComprobante){
              totalAnulados += item.totalPagarVenta;
            }else {
              if (!item.porCobrar && !item.canjeComprobante) {
                totalVentas += item.totalPagarVenta;
              }
              if (item.porCobrar) {
                totalPorCobrar += item.totalPagarVenta;
              }
              if (item.tipoPago === 'efectivo' && !item.porCobrar && !item.canjeComprobante) {
                totalEfectivo += item.totalPagarVenta;
              }
              if (item.tipoPago === 'tarjeta' && !item.porCobrar && !item.canjeComprobante) {
                totalETarjeta += item.totalPagarVenta;
              }
            }
            if (item.tipoComprobante === 'boleta'){
              numBoletas++;
              if (item.estadoVenta !== 'anulado' && !item.porCobrar && !item.canjeComprobante){
                totalBoletas += item.totalPagarVenta;
              }
            }
            if (item.tipoComprobante === 'factura'){
              numFacturas++;
              if (item.estadoVenta !== 'anulado' && !item.porCobrar && !item.canjeComprobante){
                totalFacturas += item.totalPagarVenta;
              }
            }
            if (item.tipoComprobante === 'n. venta'){
              numNotas++;
              if (item.estadoVenta !== 'anulado' && !item.porCobrar && !item.canjeComprobante){
                totalNotas += item.totalPagarVenta;
              }
            }
          }
          doc.setFont('Arial');
          doc.text( 'Total Venta: ' + totalVentas.toFixed(2), 40, 115);
          doc.text( 'Total Anulados: ' + totalAnulados.toFixed(2), 180, 115);
          doc.text( 'Total por Cobrar: ' + totalPorCobrar.toFixed(2), 300, 115);
          doc.text( 'N° Facturas: ' + numFacturas, 40, 85);
          doc.text( 'N° Boletas: ' + numBoletas, 180, 85);
          doc.text( 'N° Notas de Venta: ' + numNotas, 300, 85);
          doc.text( 'Total Facturas: ' + totalFacturas.toFixed(2), 40, 100);
          doc.text( 'Total Boletas: ' + totalBoletas.toFixed(2), 180, 100);
          doc.text( 'Total N. Venta: ' + totalNotas.toFixed(2), 300, 100);
          doc.text( 'Total Efectivo: ' + totalEfectivo.toFixed(2) , 40, 130);
          doc.text( 'Total Tarjeta: ' + totalETarjeta.toFixed(2) , 180, 130);
          // tslint:disable-next-line:max-line-length
          doc.text( 'TOTAL GENERAL: ' + (totalVentas + this.totalCajasChicas + this.Ingresos - this.Egresos - totalETarjeta).toFixed(2) , 300, 145);
        }
      const index = 165;
      if (! this.datosFormatoCajaChica.length && !this.datosFormatoIngresoEgreso.length && !this.datosReporteVentaGeneral.length) {
        doc.text( 'No se encontraron registros.', 40, 165);
      }
      if ( this.datosFormatoCajaChica.length){
        doc.autoTable({
          head: [['#', 'Vendedor', 'Dni', 'Estado Caja', 'S. Inicial', 'S. Final']],
          body: this.datosFormatoCajaChica,
          startY: index,
          theme: 'striped',
        });
      }
      if (this.datosFormatoIngresoEgreso.length){
        console.log('datos Caja', this.datosFormatoCajaChica );
        let comprobar = false;
        if (!this.datosFormatoCajaChica.length){
          comprobar = true;
          console.log('no existe');
        }
        doc.autoTable({
          head: [['#', 'Vendedor', 'Dni', 'Tipo', 'Detalles', 'Monto']],
          body: this.datosFormatoIngresoEgreso,
          startY: comprobar === true ? index : false,
          theme: 'grid',
        });

      }
      if ( this.datosReporteVentaGeneral.length){
        let comprobar = false;
        if (!this.datosFormatoCajaChica.length && !this.datosFormatoIngresoEgreso.length){
          comprobar = true;
          console.log('no existe');
        }
        doc.autoTable({
          head: [['#', 'Vend.', 'Tipo Doc.', 'Num Doc.', 'Fecha emisión', 'Cliente' , 'N. Doc.', 'Estado', 'M pago', 'Total']],
          body: this.datosReporteVentaGeneral,
          startY: comprobar === true ? index : false,
          theme: 'grid',
        });
        // index = index + (this.datosReporteVentaGeneral.length * 37) ;
      }
      window.open(doc.output('bloburl').toString(), '_blank');
      // doc.save('reporte General Ventas ' + dia + '.pdf');
    });
  }
  async consultaVentaReporteGeneral(dia: any) {
    await this.consultaIngresoEgreso(dia);
    await this.consultaCajasDia(dia);
    let productosArray;
    return this.dataApi.obtenerVentasPorDia(this.sede.toLowerCase(), dia).then( snapshot => {
      console.log('snapshot', snapshot);
      if (snapshot.length === 0) {
        this.datosReporteVentaGeneral = [];
        productosArray = null;
        return(productosArray);
      } else {
        productosArray = snapshot;
        this.datosReporteVentaGeneral = [];
        let contador = 0;
        for (const datos of snapshot) {
          contador++;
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
           this.convertirMayuscula(datos.estadoVenta) + (datos.porCobrar ? ' - Por Cobrar' : '') + (datos.canjeComprobante ? ' - Por Canje' : ''),
           this.convertirMayuscula(datos.tipoPago),
           redondeoDecimal( datos.totalPagarVenta, 2).toFixed(2)
          ];
          this.datosReporteVentaGeneral.push(formato);
        }
        return(productosArray);
      }
    });
  }

  ReporteTiket(dia: any) {
    return this.listaVendedoresDatos(dia).then((data: any) => {
      console.log('lista de vendedores', data);
      let index = 0;

      const doc = new jsPDF( 'p', 'mm', [45, 70]);
      doc.addImage(this.LogoEmpresa, 'JPEG', 11, 1, 22, 8);
      doc.setFontSize(6);
      doc.setFont('helvetica');
      // doc.text('CLINICA VETERINARIA TOOBY', 22.5, 12, {align: 'center'});
      // doc.text('CUADRE PARCIAL Nro. ' + formatDate(new Date(), 'dd-MM', 'en'), 22.5, 16, {align: 'center'});
      doc.text('Reporte General de ventas POS', 22.5, 12, {align: 'center'});

      doc.text('HORA:' +  formatDate(new Date(), 'HH:mm aa', 'en'), 22.5, 17, {align: 'center'});
      doc.text(this.sede, 22.5, 20, {align: 'center'});
      // tslint:disable-next-line:max-line-length
      doc.text( 'Fecha Inicio: ', 2 , 23, {align: 'left'});
      doc.text( dia, 43 , 23, {align: 'right'});

      doc.text( 'Fecha Final: ', 2 , 25, {align: 'left'});
      doc.text( dia, 43 , 25, {align: 'right'});
      if (data) {

      doc.text( '____________________________________', 22.5, 26, {align: 'center'});

      doc.text( 'Cajero. ', 2 , 29, {align: 'left'});
      doc.text( 'Cantidad. ', 22.5 , 29, {align: 'center'});
      doc.text( 'S/. ', 43 , 29, {align: 'right'});
      doc.text( '____________________________________', 22.5, 30, {align: 'center'});
      // tslint:disable-next-line:prefer-const
      index += 31;
      let montoFinal = 0;
      let numFacturas = 0;
      let numBoletas = 0;
      let numNotas = 0;
      let totalNotas = 0;
      let FacAnulada = 0;
      let BolAnuladas = 0;
      let NotasAnuladas = 0; // notas anuladas
      let MontoFacAnulado = 0;
      let montoBolAnulado = 0;
      let montoNotasAnulado = 0; // inicializar monto notas anuladas
      let montoBoleta = 0;
      let montoFactura = 0;
      let montoTarjeta = 0;
      let montoEfectivo = 0;

      for (const vendedor of data) {
        console.log('numNotas' , typeof(vendedor.numNotas), vendedor.numNotas);
        montoFinal += vendedor.montoFinal;
        numFacturas += vendedor.numFacturas;
        numBoletas += vendedor.numBoletas;
        numNotas += vendedor.numNotas;
        totalNotas += vendedor.totalNotas;
        FacAnulada += vendedor.FacAnuladas;
        BolAnuladas += vendedor.BolAnuladas;
        NotasAnuladas += vendedor.NotasAnuladas; // notas anuladas
        MontoFacAnulado += vendedor.MontoFacAnulado;
        montoBolAnulado += vendedor.montoBolAnulado;
        montoNotasAnulado += vendedor.montoNotasAnulado; // monto notas anuladas
        montoBoleta += vendedor.montoBoleta;
        montoFactura += vendedor.montoFactura;
        montoTarjeta += vendedor.montoTarjeta;
        montoEfectivo += vendedor.montoEfectivo;
        console.log('vendedor', vendedor);
        doc.text( vendedor.nombreVendedor, 2 , index + 2, {align: 'left'});
        // tslint:disable-next-line:max-line-length
        doc.text( (vendedor.numFacturas + vendedor.numBoletas + vendedor.numNotas) + '' , 22.5 , index + 2, {align: 'center'});
        doc.text( vendedor.montoFinal.toFixed(2), 43 , index + 2, {align: 'right'});
        index = index + 2;
      }
      doc.text( '____________________________________', 22.5, index + 1 , {align: 'center'});
      doc.text('Tipo', 2, index + 4 , {align: 'left'});
      doc.text( 'Nro. ', 22.5 , index + 4, {align: 'center'});
      doc.text( 'S/. ', 43 , index + 4, {align: 'right'});
      doc.text( '____________________________________', 22.5, index + 5, {align: 'center'});
      doc.text('Facturas', 2, index + 8 , {align: 'left'});
      doc.text( '' + numFacturas, 22.5 , index + 8, {align: 'center'});
      doc.text( '' + montoFactura.toFixed(2), 43 , index + 8, {align: 'right'});
      doc.text('Boletas', 2, index + 10 , {align: 'left'});
      doc.text( '' + numBoletas, 22.5 , index + 10, {align: 'center'});
      doc.text( '' + montoBoleta.toFixed(2), 43 , index + 10, {align: 'right'});
      doc.text('N. venta', 2, index + 12 , {align: 'left'});
      doc.text( '' + numNotas, 22.5 , index + 12, {align: 'center'});
      doc.text( '' + totalNotas.toFixed(2), 43 , index + 12, {align: 'right'});
      doc.text('Fact. Anuladas', 2, index + 14 , {align: 'left'});
      doc.text( '' + FacAnulada, 22.5 , index + 14, {align: 'center'});
      doc.text( '' + MontoFacAnulado.toFixed(2), 43 , index + 14, {align: 'right'});
      doc.text('Bol. Anuladas', 2, index + 16 , {align: 'left'});
      doc.text( '' + BolAnuladas, 22.5 , index + 16, {align: 'center'});
      doc.text( '' + montoBolAnulado.toFixed(2), 43 , index + 16, {align: 'right'});
      doc.text('N.Ventas Anuladas', 2, index + 18 , {align: 'left'});
      doc.text( '' + NotasAnuladas, 22.5 , index + 18, {align: 'center'});
      doc.text( '' + montoNotasAnulado.toFixed(2), 43 , index + 18, {align: 'right'});
      doc.text( '____________________________________', 22.5, index + 19, {align: 'center'});
      doc.text('Total Efectivo', 2, index + 22 , {align: 'left'});
      doc.text( '' + montoEfectivo.toFixed(2), 43 , index + 22, {align: 'right'});
      doc.text('Total Tarjeta', 2, index + 24 , {align: 'left'});
      doc.text( '' + montoTarjeta.toFixed(2), 43 , index + 24, {align: 'right'});
      doc.text('Total Ventas', 2, index + 26 , {align: 'left'});
      doc.text( '' + montoFinal.toFixed(2), 43 , index + 26, {align: 'right'});
      doc.text('Ingresos', 2, index + 28 , {align: 'left'});
      doc.text( '' + this.Ingresos.toFixed(2), 43 , index + 28, {align: 'right'});
      doc.text('Egresos', 2, index + 30 , {align: 'left'});
      doc.text( '' + this.Egresos.toFixed(2), 43 , index + 30, {align: 'right'});
      doc.text( '____________________________________', 22.5, index + 31, {align: 'center'});
      doc.setFontSize(6.5);
      doc.text('TOTAL CAJA: ' + ( montoFinal + this.Ingresos - this.Egresos).toFixed(2), 2, index + 34 , {align: 'left'});

      index = index + 35;

      }
      else{
      index += 28;
      doc.text( 'No se encontraron registros ', 2 , 29, {align: 'left'});

      }
      window.open(doc.output('bloburl').toString(), '_blank');
      // doc.save('reporte tiket General Ventas ' + dia + '.pdf');
      // doc.autoPrint();
      });
  }
  listaVendedoresDatos(dia: any) {
    const arrayDni  = [];
    const vendedores = [];
    const arrayVendDatos = [];
    return this.consultaVentaReporteGeneral(dia).then((res: any) => {
      console.log(res);
      if (!isNullOrUndefined(res)) {
        console.log('datos de ventas generales', res);
        let contador = 0;
        for (const venta of res) {
          contador ++;
          const dni = venta.vendedor.dni;
          if (typeof(vendedores[dni]) === 'undefined') {
            vendedores[dni] = {
              montoFinal: 0,
              montoTarjeta: 0,
              montoEfectivo: 0,
              nombreVendedor: venta.vendedor.nombre,
              numFacturas: 0,
              numBoletas: 0,
              numNotas: 0,
              numAnulados: 0,
              totalDescuentos: 0,
              montoAnulado: 0,
              montoBoleta: 0,
              montoFactura: 0,
              FacAnuladas: 0,
              BolAnuladas: 0,
              NotasAnuladas: 0,
              MontoFacAnulado: 0,
              montoBolAnulado: 0,
              montoNotasAnulado: 0,
              totalNotas: 0
            };
            arrayDni.push(dni);
            if (venta.tipoPago === 'efectivo' && venta.estadoVenta !== 'anulado') {
              vendedores[dni].montoEfectivo += redondeoDecimal( venta.totalPagarVenta, 2);
            }
            if (venta.tipoPago === 'tarjeta' && venta.estadoVenta !== 'anulado') {
              vendedores[dni].montoTarjeta += redondeoDecimal( venta.totalPagarVenta, 2);
            }
            if (venta.tipoComprobante === 'factura' && venta.estadoVenta === 'anulado') {
              vendedores[dni].FacAnuladas += 1;
              vendedores[dni].MontoFacAnulado += redondeoDecimal( venta.totalPagarVenta, 2);
            }
            if (venta.tipoComprobante === 'boleta' && venta.estadoVenta === 'anulado') {
              vendedores[dni].BolAnuladas += 1;
              vendedores[dni].montoBolAnulado += redondeoDecimal( venta.totalPagarVenta, 2);
            }
            if (venta.tipoComprobante === 'n. venta' && venta.estadoVenta === 'anulado') {
              vendedores[dni].NotasAnuladas += 1;
              vendedores[dni].montoNotasAnulado += redondeoDecimal( venta.totalPagarVenta, 2);
            }
            if (venta.tipoComprobante === 'boleta') {vendedores[dni].numBoletas += 1; }
            if (venta.tipoComprobante === 'factura') {vendedores[dni].numFacturas += 1; }
            if (venta.tipoComprobante === 'n. venta') {
              vendedores[dni].numNotas += 1;
              vendedores[dni].totalNotas += redondeoDecimal( venta.totalPagarVenta, 2);
            }
            if (venta.descuentoVenta) {
              vendedores[dni].totalDescuentos += redondeoDecimal(venta.descuentoVenta, 2);
            }
            if (venta.estadoVenta !== 'anulado') {
              vendedores[dni].montoFinal += redondeoDecimal( venta.totalPagarVenta, 2);
              if (venta.tipoComprobante === 'boleta') {redondeoDecimal(vendedores[dni].montoBoleta += venta.totalPagarVenta, 2); }
              if (venta.tipoComprobante === 'factura') {redondeoDecimal(vendedores[dni].montoFactura += venta.totalPagarVenta, 2 ); }
            }else {
              vendedores[dni].numAnulados += 1;
              vendedores[dni].montoAnulado += redondeoDecimal( venta.totalPagarVenta, 2);
            }

          }
          else {
            if (venta.tipoPago === 'efectivo' && venta.estadoVenta !== 'anulado') {
              vendedores[dni].montoEfectivo += redondeoDecimal( venta.totalPagarVenta, 2);
            }
            if (venta.tipoPago === 'tarjeta' && venta.estadoVenta !== 'anulado') {
              vendedores[dni].montoTarjeta += redondeoDecimal( venta.totalPagarVenta, 2);
            }
            if (venta.tipoComprobante === 'factura' && venta.estadoVenta === 'anulado') {
              vendedores[dni].FacAnuladas += 1;
              vendedores[dni].MontoFacAnulado += redondeoDecimal( venta.totalPagarVenta, 2);
            }
            if (venta.tipoComprobante === 'boleta' && venta.estadoVenta === 'anulado') {
              vendedores[dni].BolAnuladas += 1;
              vendedores[dni].montoBolAnulado += redondeoDecimal( venta.totalPagarVenta, 2);
            }
            if (venta.tipoComprobante === 'boleta') {vendedores[dni].numBoletas += 1; }
            if (venta.tipoComprobante === 'factura') {vendedores[dni].numFacturas += 1; }
            if (venta.tipoComprobante === 'n. venta') {
              vendedores[dni].numNotas += 1;
              vendedores[dni].totalNotas += redondeoDecimal( venta.totalPagarVenta, 2);
            }
            if (venta.descuentoVenta) {
              vendedores[dni].totalDescuentos += redondeoDecimal(venta.descuentoVenta, 2);
            }
            if (venta.estadoVenta !== 'anulado') {
              vendedores[dni].montoFinal += redondeoDecimal( venta.totalPagarVenta, 2);
              if (venta.tipoComprobante === 'boleta') {redondeoDecimal(vendedores[dni].montoBoleta += venta.totalPagarVenta, 2); }
              if (venta.tipoComprobante === 'factura') {redondeoDecimal(vendedores[dni].montoFactura += venta.totalPagarVenta, 2 ); }
            }else {
              vendedores[dni].numAnulados += 1;
              vendedores[dni].montoAnulado += redondeoDecimal( venta.totalPagarVenta, 2);
            }
          }
          console.log('vendedores', vendedores);
          console.log('array dni', arrayDni);

        }
        for (const dni of arrayDni) {
          arrayVendDatos.push(vendedores[dni]);
        }
        console.log('datos Vendedor', arrayVendDatos[0]);
        if (contador === res.length) {
          return(arrayVendDatos);
        }
      }else {
        console.log('no hay datos que mostrar');
        return (null);
      }
    });
  }
  //....................... INICIO REPORTE GENERAL DE INGRESOS Y EGRESOS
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
      doc.text( 'Ingresos: ' + data.ingresos.toFixed(2)  , 40, 85);
      doc.text( 'Egresos: ' + data.egresos.toFixed(2) , 180, 85);
      // doc.text( dia, 355, 55);
      if (isNullOrUndefined(data.formateadoIngresosGeneral) || !data.formateadoIngresosGeneral.length) {
        doc.text( 'No se encontraron registros.', 40, 115);
        } else {
          doc.autoTable({
            head: [['#', 'Dni', 'Nombre', 'Tipo', 'Detalles', 'Monto']],
            body: data.formateadoIngresosGeneral,
            startY: 115 ,
            theme: 'grid',
          });
        }
      window.open(doc.output('bloburl').toString(), '_blank');
      // doc.save('reporteIngresoEgreso ' + formatDate(new Date(), 'dd-MM-yyyy', 'en') + '.pdf');
    });
  }
  consultaIngresoEgreso(dia) {
    this.Ingresos = 0;
    this.Egresos = 0;
    let Ingresos = 0;
    let Egresos = 0;
    let ingresoMostrar1 = 0;
    let egresoMostrar1 = 0;
    let datosFormatoIngresoEgreso = [];
    return this.dataApi.obtenerIngresoEgresoDia(this.sede.toLowerCase(), dia).then( snapshot => {
      console.log('snapshot', snapshot);
      if (snapshot.length === 0) {
        this.Ingresos = 0;
        this.Egresos = 0;
        this.datosFormatoIngresoEgreso = [];
        const juntos = {
          ingresos: 0,
          egresos: 0,
          ingresoMostrar: 0,
          egresoMostrar: 0,
          formateadoIngresosGeneral: null,
        };
        return juntos;
        // return null;
      } else {
        this.datosFormatoIngresoEgreso = [];
        datosFormatoIngresoEgreso = [];
        let contador = 0;
        for (const datos of snapshot) {
          if (datos.tipo === 'ingreso'){
            this.Ingresos += parseFloat(datos.monto);
            Ingresos += parseFloat(datos.monto);
            // console.log(parseFloat(datos.monto));
            if (!datos.noMostrar){
              ingresoMostrar1 += parseFloat(datos.monto);
            }
          }
          if (datos.tipo === 'egreso'){
            this.Egresos += parseFloat(datos.monto);
            Egresos += parseFloat(datos.monto);
            if (!datos.noMostrar){
              egresoMostrar1 += parseFloat(datos.monto);
            }
          }
          contador++;
          let formato: any;
          formato = [
            contador,
            datos.nombreVendedor ? datos.nombreVendedor.toUpperCase() : null,
            datos.dniVendedor ? datos.dniVendedor.toUpperCase() : null,
            datos.tipo ? datos.tipo.toUpperCase() : null,
            datos.detalles ? datos.detalles.toUpperCase() : null,
            datos.monto ? parseFloat(datos.monto).toFixed(2) : '0.00',
          ];
          this.datosFormatoIngresoEgreso.push(formato);
          datosFormatoIngresoEgreso.push(formato);
          console.log(this.Ingresos, this.Egresos);

        }
        const juntos = {
          ingresos: Ingresos,
          egresos: Egresos,
          ingresoMostrar: ingresoMostrar1,
          egresoMostrar: egresoMostrar1,
          formateadoIngresosGeneral: datosFormatoIngresoEgreso,
        };
        return juntos;
        // return snapshot;
      }
    });

  }
  //....................... FIN REPORTE GENERAL DE INGRESOS Y EGRESOS
  //....................... INICIO REPORTE VENDEDOR DE INGRESOS Y EGRESOS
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
          if(!datos.noMostrar){
            let formato1: any;
            formato1 = [
              contador,
              datos.nombreVendedor ? datos.nombreVendedor.toUpperCase() : null,
              datos.dniVendedor ? datos.dniVendedor.toUpperCase() : null,
              datos.tipo ? datos.tipo.toUpperCase() : null,
              datos.detalles ? datos.detalles.toUpperCase() : null,
              datos.monto ? parseFloat(datos.monto).toFixed(2) : '0.00',
            ];
            datosFormatoMostrar.push(formato1);

          }
          let formato: any;
          formato = [
            contador,
            datos.nombreVendedor ? datos.nombreVendedor.toUpperCase() : null,
            datos.dniVendedor ? datos.dniVendedor.toUpperCase() : null,
            datos.tipo ? datos.tipo.toUpperCase() : null,
            datos.detalles ? datos.detalles.toUpperCase() : null,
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
          formatoMostrarIngresosEgresos:datosFormatoMostrar
        };

        return juntos;
      }
    });

  }
  //....................... FIN REPORTE VENDEDOR DE INGRESOS Y EGRESOS
  
  consultaCajasDia(dia) {
    this.totalCajasChicas = 0;
    this.datosFormatoCajaChica = [];
    return this.dataApi.obtenerCajasChicasDia(this.sede, dia).then( snapshot => {
      console.log('cajas chicas del dia', snapshot);
      if (snapshot.length === 0) {
        this.totalCajasChicas = 0;
        this.datosFormatoCajaChica = [];
        return null;
      } else {
        let contador = 0;
        for (const datos of snapshot) {
          this.totalCajasChicas += parseFloat(datos.saldoInicial);
          contador++;
          let formato: any;
          formato = [
            contador,
            datos.nombreVendedor ? datos.nombreVendedor.toUpperCase() : null,
            datos.dniVendedor ? datos.dniVendedor.toUpperCase() : null,
            datos.estado ? datos.estado.toUpperCase() : null,
            datos.saldoInicial ? datos.saldoInicial.toFixed(2) : '0.00',
            datos.saldoFinal ? datos.saldoFinal.toFixed(2) : null,
          ];
          this.datosFormatoCajaChica.push(formato);
          console.log(this.Ingresos, this.Egresos);

        }
        return snapshot;
      }
    });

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
