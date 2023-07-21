import { Injectable } from '@angular/core';
import jsPDF from 'jspdf';
import { VentaInterface } from '../models/venta/venta';
import { formatDate } from '@angular/common';
import { MontoALetras } from 'src/app/global/monto-a-letra';
import { ItemDeVentaInterface } from 'src/app/models/venta/item-de-venta';
import { DataBaseService } from './data-base.service';
import * as moment from 'moment';
import { StorageService } from 'src/app/services/storage.service';
import { GENERAL_CONFIG } from '../../config/generalConfig';
import { formatearDateTime } from '../global/funciones-globales';
import { UserOptions } from 'jspdf-autotable';
// tslint:disable-next-line:class-name
interface jsPDFWithPlugin extends jsPDF {

  autoTable: (options: UserOptions) => jsPDF;
 }



@Injectable({
  providedIn: 'root'
})
export class BoletasFacturasService {

  LogoEmpresa = GENERAL_CONFIG.datosEmpresa.logo;
  RUC = GENERAL_CONFIG.datosEmpresa.ruc;
  nombreEmpresa = GENERAL_CONFIG.datosEmpresa.nombreComercial;
  urlFacturacion = GENERAL_CONFIG.datosEmpresa.dominio;
  valueQR;
  // sede = this.storage.datosAdmi.sede.toLowerCase();

  constructor(  private dataApi: DataBaseService, private storage: StorageService) {
  // this.sede = this.storage.datosAdmi.sede.toLocaleLowerCase();

  }
  // getImage() {
  //   const canvas = document.querySelector('canvas') as HTMLCanvasElement;
  //   const imageData = canvas.toDataURL('image/jpeg').toString();
  //   return imageData;
  //   }
  async generarComprobante(venta, sede: string) {
    sede = sede.toLowerCase();
    venta.horaEmision = new Date(moment.unix(venta.fechaEmision.seconds).format('D MMM YYYY H:mm'));
    venta.fechaEmision = new Date(moment.unix(venta.fechaEmision.seconds).format('D MMM YYYY H:mm'));
    venta.fechaEmision = formatDate(venta.fechaEmision, 'dd/MM/yyyy', 'en');
    venta.horaEmision = formatDate(venta.horaEmision, 'HH:mm aa', 'en');

    // const qr = this.getImage();
    // console.log(qr);

    // tslint:disable-next-line:max-line-length
    await this.obtenerProductosVenta(venta.idListaProductos, venta.vendedor.sede.toLocaleLowerCase()).then((datos: ItemDeVentaInterface[]) => {
      console.log(venta);
      venta.listaItemsDeVenta =  datos;
      switch (venta.tipoComprobante) {
        case 'boleta':
          let index = 41;
          const doc = new jsPDF( 'p', 'mm', [45, index  + (venta.listaItemsDeVenta.length * 7) + 7 + 30 + 12]);
          doc.addImage(this.LogoEmpresa, 'JPEG', 11, 1, 22, 8);
          doc.setFont('helvetica');
          doc.setFontSize(5.4);
          doc.text(this.nombreEmpresa, 22.5, 12, {align: 'center'});
          doc.text(GENERAL_CONFIG.sedes[sede].direccion.direccionCorta, 22.5, 14, {align: 'center'});
          doc.setFontSize(6);
          doc.text(GENERAL_CONFIG.sedes[sede].direccion.referencia, 22.5, 16, {align: 'center'});
          doc.text('Telefono: ' + GENERAL_CONFIG.sedes[sede].telefono, 22.5, 19, {align: 'center'});
          doc.text('Ruc: ' + this.RUC, 22.5, 21, {align: 'center'});
          doc.text('Boleta de Venta electrónica', 22.5, 25, {align: 'center'});
          // tslint:disable-next-line:max-line-length
          doc.text(venta.serieComprobante + '-' + this.digitosFaltantes('0', (8 - venta.numeroComprobante.length)) + venta.numeroComprobante, 22.5, 27, {align: 'center'});
          doc.text(venta.cliente.tipoDoc.toUpperCase() + ': ' + venta.cliente.numDoc , 22.5, 31, {align: 'center'});
          doc.text( 'Cliente: ', 22.5, 33, {align: 'center'});
          if (venta.cliente.nombre.length  >= 40){
            const prue = venta.cliente.nombre.split(' ');
            let contador = 0;
            let count = 0;
            let restante = '';
            let primero = '';
            for (const iterator of prue) {
              count++;
              contador = contador + iterator.length + 1;
              // primero = primero + ' ' + iterator;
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
            doc.text(this.convertirMayuscula(primero), 22.5, 35, {align: 'center'});
            doc.text(this.convertirMayuscula(restante), 22.5, 37, {align: 'center'});
            console.log('1' + primero, '2' + restante);
            }else {
              // console.log(prueba);
            doc.text((this.convertirMayuscula(venta.cliente.nombre)), 22.5, 35, {align: 'center'});
            }
          // tslint:disable-next-line:max-line-length
          doc.text('Fecha: ' +  venta.fechaEmision + '  ' + 'Hora: ' + venta.horaEmision, 22.5, 39, {align: 'center'});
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
            doc.text( c.cantidad.toFixed(2) + '    ' + ( c.medida ? c.medida : c.producto.medida) + '      ' + ( c.precio ? c.precio.toFixed(2) : c.producto.precio.toFixed(2)), 2, index + 3, {align: 'justify'});
            doc.text((c.totalxprod).toFixed(2), 43, index + 3, {align: 'right'} );

            doc.text( '__________________________________________', 22.5, index +  3, {align: 'center'});
            index = index + 3;
          }
          doc.text('SubTotal: S/ ', 35, index + 3, {align: 'right'});
          doc.text(venta.montoBase.toFixed(2), 43, index + 3, {align: 'right'});
          doc.text('Descuento: S/ ', 35, index + 5, {align: 'right'});
          doc.text(venta.descuentoVenta.toFixed(2), 43, index + 5, {align: 'right'});
          doc.text('I.G.V.: S/ ', 35, index + 7, {align: 'right'});
          doc.text(venta.igv ? venta.igv.toFixed(2) : '0.00', 43, index + 7, {align: 'right'});
          index = index + 6;
          doc.text('ICBP(0.30): S/ ', 35, index + 3, {align: 'right'});
          doc.text((venta.cantidadBolsa * 0.3).toFixed(2), 43, index + 3, {align: 'right'});
          doc.text('Importe Total: S/ ', 35, index + 5, {align: 'right'});
          doc.text(venta.totalPagarVenta.toFixed(2), 43, index + 5, {align: 'right'});
          // doc.text('Vuelto: S/ ', 35, index + 7, {align: 'right'});
          // doc.text(venta.vuelto.toFixed(2), 43, index + 7, {align: 'right'});
          // doc.setFontSize(3.5);
          // doc.text('SON ' + this.NumeroALetras(this.venta.totalPagarVenta), 2, index + 9, {align: 'left'});
          doc.text(MontoALetras(venta.totalPagarVenta), 2, index + 9, {align: 'left'});
          doc.setFontSize(4);
          doc.text('Vendedor: ' + this.convertirMayuscula(venta.vendedor.nombre), 2, index + 11, {align: 'left'});
          // doc.text(this.venta.vendedor.nombre.toUpperCase(), 43, index + 11, {align: 'right'});

          doc.text('Forma de Pago: ' + this.convertirMayuscula(venta.tipoPago) , 2, index + 13, {align: 'left'});
          // doc.text(this.venta.tipoPago.toUpperCase(), 43, index + 13, {align: 'right'});

          // doc.addImage(qr, 'JPEG', 15, index + 14, 15, 15);
          index = index + 30;
          if (venta.estadoVenta === 'anulado'){
            doc.text('===== COMPROBANTE ANULADO  =====', 22.5, index + 2, {align: 'center'});
            index = index + 2;
          }
          doc.setFontSize(4);
          // tslint:disable-next-line:max-line-length
          doc.text('Representación impresa del comprobante de pago\r de Venta Electrónica, esta puede ser consultada en\r' + this.urlFacturacion + '/buscar \rPasado los 30 días, no hay lugar a reclamos\rNO ACEPTAMOS DEVOLUCIONES', 22.5, index + 3, {align: 'center'});
          doc.text('GRACIAS POR SU COMPRA', 22.5, index + 12, {align: 'center'});
          doc.save(venta.serieComprobante + '-' + venta.numeroComprobante + '.pdf');
          // doc.autoPrint();
          // window.open(doc.output('bloburl').toString(), '_blank');

          // doc.output('dataurlnewwindow');
          // const canvas = document.getElementById('pdf');
          break;
        case 'factura': {
          console.log('es una factura');
          // tslint:disable-next-line:no-shadowed-variable
          let index = 41;
          // tslint:disable-next-line:no-shadowed-variable
          const doc = new jsPDF( 'p', 'mm', [45, index  + (venta.listaItemsDeVenta.length * 7) + 19 + 25 + 12]);
          doc.addImage(this.LogoEmpresa, 'JPEG', 11, 1, 22, 8);
          doc.setFont('helvetica');
          doc.setFontSize(5.4);
          doc.text(this.nombreEmpresa, 22.5, 12, {align: 'center'});
          doc.text(GENERAL_CONFIG.sedes[sede].direccion.direccionCorta, 22.5, 14, {align: 'center'});
          doc.setFontSize(6);
          doc.text(GENERAL_CONFIG.sedes[sede].direccion.referencia, 22.5, 16, {align: 'center'});
          doc.text('Telefono: ' + GENERAL_CONFIG.sedes[sede].telefono, 22.5, 19, {align: 'center'});
          doc.text('Ruc: ' + this.RUC, 22.5, 21, {align: 'center'});
          doc.text('Factura de Venta electrónica', 22.5, 25, {align: 'center'});
          // tslint:disable-next-line:max-line-length
          doc.text(venta.serieComprobante + '-' + this.digitosFaltantes('0', (8 - venta.numeroComprobante.length)) + venta.numeroComprobante, 22.5, 27, {align: 'center'});
          doc.text(venta.cliente.tipoDoc.toUpperCase() + ': ' + venta.cliente.numDoc , 22.5, 31, {align: 'center'});
          doc.text( 'Cliente:', 22.5, 33, {align: 'center'});
          // doc.text( this.convertirMayuscula(this.venta.cliente.nombre), 22.5, 35, {align: 'center'});
          if (venta.cliente.nombre.length  >= 40){
            const prue = venta.cliente.nombre.split(' ');
            let contador = 0;
            let count = 0;
            let restante = '';
            const primero = '';
            for (const iterator of prue) {
              count++;
              contador = contador + iterator.length + 1;
              // primero = primero + ' ' + iterator;
              if (contador >= 40) {
                restante = restante + ' ' + iterator;
              }else {
                // console.log(prueba);
              doc.text((this.convertirMayuscula(venta.cliente.nombre)), 22.5, 35, {align: 'center'});
              }
              console.log(count);
            }
            doc.text(this.convertirMayuscula(primero), 22.5, 35, {align: 'center'});
            doc.text(this.convertirMayuscula(restante), 22.5, 37, {align: 'center'});
            console.log('1' + primero, '2' + restante);
            }else {
              // console.log(prueba);
            doc.text((this.convertirMayuscula(venta.cliente.nombre)), 22.5, 35, {align: 'center'});
            }
          // tslint:disable-next-line:max-line-length
          doc.text('Fecha: ' + venta.fechaEmision + '  ' + 'Hora: ' + venta.horaEmision, 22.5, 39, {align: 'center'});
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
            doc.text( c.cantidad.toFixed(2) + '    ' + c.producto.medida + '      ' + c.producto.precio.toFixed(2), 2, index + 3, {align: 'justify'});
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
          doc.text( (venta.descuentoVenta).toFixed(2), 43, index + 13, {align: 'right'});
          doc.text('I.G.V. (18%)', 2, index + 15, {align: 'left'});
          doc.text( (this.calcularIGVincluido(venta.totalPagarVenta)).toFixed(2), 43, index + 15, {align: 'right'});
          doc.text('ICBP(0.30)', 2, index + 17, {align: 'left'});
          doc.text( (venta.cantidadBolsa * 0.30).toFixed(2), 43, index + 17, {align: 'right'});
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
          // doc.addImage(qr, 'JPEG', 15, index + 10, 15, 15);
          index = index + 25;
          if (venta.estadoVenta === 'anulado'){
            doc.text('===== COMPROBANTE ANULADO  =====', 22.5, index + 2, {align: 'center'});
            index = index + 2;
          }
          doc.setFontSize(4);
          // tslint:disable-next-line:max-line-length
          doc.text('Representación impresa del comprobante de pago\r de Factura Electrónica, esta puede ser consultada en\r  ' + this.urlFacturacion + ' /buscar\rPasado los 30 días, no hay lugar a reclamos\rNO ACEPTAMOS DEVOLUCIONES', 22.5, index + 3, {align: 'center'});
          doc.text('GRACIAS POR SU COMPRA', 22.5, index + 12, {align: 'center'});
          // doc.save('tiket' + '.pdf');
          // doc.autoPrint();
          // window.open(doc.output('bloburl').toString(), '_blank');
          doc.save(venta.serieComprobante + '-' + venta.numeroComprobante + '.pdf');
          // doc.output('dataurlnewwindow');
          break;
        }
        case 'n. venta': {
          console.log('es nota de venta');
        }
    }
    });

  }
  async generarComprobanteA4(venta: VentaInterface, sede: string){
    this.generarQR(this.RUC +  '|'  + '03' +  '|' + venta.serieComprobante +  '|' + venta.numeroComprobante +  '|' +
        venta.totalPagarVenta +  '|' + venta.fechaEmision +  '|' + venta.cliente.numDoc);
    // tslint:disable-next-line:max-line-length
    await this.obtenerProductosVenta(venta.idListaProductos, venta.vendedor.sede.toLocaleLowerCase()).then((datos: ItemDeVentaInterface[]) => {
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
      // const qr = this.getImage();
      const doc = new jsPDF('portrait', 'px', 'a4') as jsPDFWithPlugin;
      doc.setFont('Arial Narrow');
      // DIRECCIONES
      doc.setFontSize(8);
      doc.text(GENERAL_CONFIG.sedes[sede].direccion.direccionCorta, 200, 30, {align: 'center'} );
      doc.text(GENERAL_CONFIG.sedes[sede].direccion.referencia, 200, 37, {align: 'center'} );
      doc.text('Telefono: ' + GENERAL_CONFIG.sedes[sede].telefono, 200, 44, {align: 'center'} );
      doc.text('Email:' + GENERAL_CONFIG.datosEmpresa.email  , 200, 51, {align: 'center'} );
      doc.text(GENERAL_CONFIG.datosEmpresa.email , 200, 58, {align: 'center'} );
      const index = 100;
      doc.setFont('Arial Narrow');
      doc.setFontSize(11);
      // CUADRO
      doc.rect(300, 20, 130, 90); // empty square
      doc.text('R.U.C. ' + this.RUC, 365, 30, {align: 'center'} );
      doc.text(venta.tipoComprobante.toUpperCase() + ' ELECTRONICA', 365, 40, {align: 'center'} );
      doc.text(venta.serieComprobante + venta.numeroComprobante, 365, index , {align: 'center'} );
      // doc.addImage(qr, 'JPEG', 340, 43, 50, 50 );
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
      doc.text(venta.cliente.nombre.toUpperCase(), 70, index);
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
  obtenerProductosVenta(idVenta: string, sede: string) {
    return this.dataApi.obtenerProductosDeVenta(idVenta, sede).then(datos => {
      console.log('obtenido', datos);
      if (datos.length) {
        return (datos);
      }
    });
  }
   // ............INICIO TICKET DE NOTA DE PEDIDO
   TiketNotaPedido(venta: any, sede: string) {
     venta.horaAtencion = venta.fechaAtencion.getHours() + ':' + venta.fechaAtencion.getMinutes();
     venta.fechaAtencion = venta.fechaAtencion.getDate() + '/' + (venta.fechaAtencion.getMonth() + 1) + '/' + venta.fechaAtencion.getFullYear();
     var regalos = '';
     if (venta.listaRegalo.length){
      venta.listaRegalo.forEach(element => {
        regalos += element.nombreProducto + ', ';
        console.log('.............MOSTRAR REGALOS........................',regalos);
      });

     }
    //  venta.productos = venta.productos.concat(venta.listaRegalo); // CONCATENAR CON LISTA DE REGALOS
    //  venta.fechaAtencion = formatDate(venta.fechaAtencion, 'dd/MM/yyyy', 'en');
    //  venta.horaAtencion = formatDate(venta.horaAtencion, 'HH:mm aa', 'en');
     const auxiliarFecha = venta.dataConsulta.fechaEntrega.substr(0, 10);
     const auxiliarHora = venta.dataConsulta.fechaEntrega.substr(11, 16);
     venta.verFechaEntrega = auxiliarFecha.split('-').reverse().join('/'); // COMENTADO EL 17/08/2022
     console.log(venta);

    // return this.consultaVentaReporteGeneral2(dia).then((data: any) => {
      // tslint:disable-next-line:prefer-const
      let index = 54;
      const doc = new jsPDF( 'p', 'mm', [45, 54 + 14 + (venta.nombreCliente.length * 7)]);
      doc.addImage(this.LogoEmpresa, 'JPEG', 11, 1, 22, 8);
      doc.setFont('helvetica');
      // doc.setFontSize(5.4);
      doc.setFontSize(5);
      // doc.text('Av. Tupac Amaru - Uripa', 22.5, 10, {align: 'center'});
      // doc.text('Jr. Ramon Castilla N° 435 - Andahuaylas', 22.5, 12, {align: 'center'});
      doc.text(GENERAL_CONFIG.sedes[sede].direccion.direccionCorta, 22.5, 14, {align: 'center'});
      doc.setFontSize(5.4);
      doc.text(GENERAL_CONFIG.sedes[sede].direccion.referencia, 22.5, 17, {align: 'center'});
      doc.text('Telefono: ' + GENERAL_CONFIG.sedes[sede].telefono, 22.5, 19, {align: 'center'});
      doc.text('Ruc: ' + this.RUC, 22.5, 21, {align: 'center'});
      doc.setFontSize(6);
      doc.text('TICKET DE RESERVA', 22.5, 25, {align: 'center'});
      // tslint:disable-next-line:max-line-length
      // doc.text(venta.serieComprobante + '-' + this.digitosFaltantes('0', (8 - venta.numeroComprobante.length)) + venta.numeroComprobante, 22.5, 27, {align: 'center'});
      // doc.text(venta.cliente.tipoDoc.toUpperCase() + ': ' + venta.cliente.numDoc , 22.5, 31, {align: 'center'});
      doc.text( 'Num. Doc: ' + venta.dniCliente, 22.5, 27, {align: 'center'});
      doc.text( 'Cliente: ', 22.5, 29, {align: 'center'});
      if (venta.nombreCliente.length  >= 40){
        const prue = venta.nombreCliente.split(' ');
        let contador = 0;
        let count = 0;
        let restante = '';
        let primero = '';
        for (const iterator of prue) {
          count++;
          contador = contador + iterator.length + 1;
          // primero = primero + ' ' + iterator;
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
        doc.text(this.convertirMayuscula(primero), 22.5, 31, {align: 'center'});
        doc.text(this.convertirMayuscula(restante), 22.5, 33, {align: 'center'});
        console.log('1' + primero, '2' + restante);
        }else {
          // console.log(prueba);
        doc.text((this.convertirMayuscula(venta.nombreCliente)), 22.5, 31, {align: 'center'});
        }
      // tslint:disable-next-line:max-line-length
      doc.text('Celular: ' +  (venta.celularCliente?venta.celularCliente:'--'), 22.5, 34, {align: 'center'});
      doc.text('Fecha: ' +  venta.fechaAtencion + '  ' + 'Hora: ' + venta.horaAtencion, 22.5, 36, {align: 'center'});
      doc.setFontSize(5);
      doc.text( '____________________________________________', 22.5, 37, {align: 'center'});

      doc.text( 'Esfera ', 10 , 40, {align: 'left'});
      doc.text( 'Cilindro. ', 23 , 40, {align: 'center'});
      doc.text( 'Eje. ', 33 , 40, {align: 'right'});
      doc.text( 'DIP ', 39 , 40, {align: 'right'});
      doc.text( '____________________________________________', 22.5, 40  , {align: 'center'});

      doc.text( 'OD ', 2 , 43, {align: 'left'});
      doc.text( 'OI ', 2 , 45, {align: 'left'});
      //    ........... O DERECHO......
      doc.text( venta.dataConsulta.medida.esferaOD  , 10 , 43, {align: 'left'});
      doc.text( venta.dataConsulta.medida.cilindroOD, 23 , 43, {align: 'center'});
      doc.text( venta.dataConsulta.medida.ejeOD.toString() , 33 , 43, {align: 'right'});
      doc.text( venta.dataConsulta.medida.dipOD.toString() , 39 , 43, {align: 'right'});

      //    ........... O IZQUIERDO......
      doc.text( venta.dataConsulta.medida.esferaOI, 10 , 45, {align: 'left'});
      doc.text( venta.dataConsulta.medida.cilindroOI, 23 , 45, {align: 'center'});
      doc.text( venta.dataConsulta.medida.ejeOI.toString() , 33 , 45, {align: 'right'});
      doc.text( venta.dataConsulta.medida.dipOI.toString() , 39 , 45, {align: 'right'});
      doc.text( '____________________________________________', 22.5, 45  , {align: 'center'});
      // doc.text( 'Fecha de Entrega: ' + venta.verFechaEntrega, 2 , 48, {align: 'left'});
      doc.text( 'ADD: ' + venta.dataConsulta.medida.add, 43 , 48, {align: 'right'});
      doc.text( 'PRODUCTOS', 2 , 52, {align: 'left'});

      doc.text( '__________________________________________', 22.5, index, {align: 'center'});

      if (venta.productos && venta.productos.length) {
        for (const c of venta.productos) {
          console.log(c);
          index = index + 3;
          if (c.nombreProducto.length > 40) {
            doc.text(c.nombreProducto.toUpperCase().slice(0, 38), 2, index);
            doc.text(c.nombreProducto.toUpperCase().slice(38, c.nombreProducto.length), 2, index + 2);
            index = index + 2;
          } else {
            doc.text(c.nombreProducto.toUpperCase(), 2, index);
          }
          // tslint:disable-next-line:max-line-length
          // tslint:disable-next-line:max-line-length
          doc.text( c.cantidad.toFixed(2) + '    ' + ( c.regalo ? 'regalo' : c.medida) + '      ' + (  c.regalo ? '0.00':c.precio.toFixed(2)), 2, index + 3, {align: 'justify'});
          doc.text((c.totalxprod).toFixed(2), 43, index + 3, {align: 'right'} );
  
          doc.text( '__________________________________________', 22.5, index +  3, {align: 'center'});
          index = index + 5;
        }
      }
      if (venta.listaRegalo.length){
      doc.text( 'Obsequio: ' + regalos, 2, index +  2, {align: 'left'});
      }
      doc.text('A CUENTA : s/ ', 18, index + 5 , {align: 'left'});
      doc.text(venta.adelanto ? venta.adelanto.toFixed(2): '0.00', 43, index + 5 , {align: 'right'});
      doc.text('SALDO:  s/ ', 18, index + 7, {align: 'left'});
      doc.text((venta.montoNeto - (venta.adelanto?venta.adelanto:0)).toFixed(2), 43, index + 7, {align: 'right'});
      doc.text( '_________', 43, index + 7  , {align: 'right'});
      doc.text('TOTAL: s/ ', 18, index + 9, {align: 'left'});
      doc.text(venta.montoNeto.toFixed(2), 43, index + 9, {align: 'right'});

      doc.text('Fecha de entrega', 2, index+5, {align: 'left'});
      doc.text(venta.verFechaEntrega + ' ' + auxiliarHora, 2, index+7, {align: 'left'});
      doc.text(venta.nombreDespacho , 2, index+9, {align: 'left'});
      doc.text(venta.tipoPago , 2, index+11, {align: 'left'});

      doc.text( '__________________________________________', 22.5, index +  12, {align: 'center'});
      doc.text('GRACIAS POR SU PREFERENCIA\r VERIFIQUE SU COMPRA ANTES DE RETIRARSE,\r NO SE ACEPTA DEVOLUCIONES.' , 22.5, index + 14,{align: 'center'});
      // if (!isNullOrUndefined(data.formatoVentasTiked) || data.formatoVentasTiked.length) {
      // }
      // else{
      // index += 28;
      // doc.text( 'No se encontraron registros ', 2 , 29, {align: 'left'});
      // }
      doc.autoPrint();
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
      // doc.save('pruebaaaa.pdf');

      // });
  }
  // FIN TICKET DE NOTA DE PEDIDO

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

  generarQR(value: string) {
    this.valueQR = value;
  }
  digitosFaltantes(caracter: string, num: number) {
    let final = '';
    for ( let i = 0; i < num; i++) {
      final = final + caracter;
    }
    return final;
  }
  // boletas y facturas A4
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
  // getImage() {
  //   const canvas = document.querySelector('canvas') as HTMLCanvasElement;
  //   const imageData = canvas.toDataURL('image/jpeg').toString();
  //   return imageData;
  //   }
}
