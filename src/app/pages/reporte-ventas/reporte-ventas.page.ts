import { Component, OnInit } from '@angular/core';
import { DbDataService } from 'src/app/services/db-data.service';
import { LoadingController, MenuController, PopoverController } from '@ionic/angular';
import { ExportarPDFService } from '../../services/exportar-pdf.service';
import { DatePipe, formatDate } from '@angular/common';
import * as moment from 'moment';
import { PopoverMesesComponent } from '../../components/popover-meses/popover-meses.component';
import { StorageService } from 'src/app/services/storage.service';
import { FormGroup, FormControl } from '@angular/forms';
import { isNullOrUndefined } from 'util';
import { PoppoverEditarComponent } from '../../components/poppover-editar/poppover-editar.component';
import { ReportesService } from '../../services/reportes.service';
import * as FileSaver from 'file-saver';
import { timer } from 'rxjs';
import { DataBaseService } from '../../services/data-base.service';
import { GlobalService } from 'src/app/global/global.service';
import { formatearDateTime } from 'src/app/global/funciones-globales';

@Component({
  selector: 'app-reporte-ventas',
  templateUrl: './reporte-ventas.page.html',
  styleUrls: ['./reporte-ventas.page.scss'],
  providers: [
    DatePipe
  ]
})
export class ReporteVentasPage implements OnInit {
  arrayMes = [];
  sede = this.storage.datosAdmi.sede;
  ventasDiaForm: FormGroup;

  contador = 0;
  contadorXML = 0;

  mesActual;
  meses = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
  fechaActual;
  constructor(
               private dataApi: DataBaseService,
               private globalSrv: GlobalService,
               private excelService: ExportarPDFService,
               private menuCtrl: MenuController,
               private popoverCtrl: PopoverController,
               private storage: StorageService,
               private reportesservice: ReportesService,
               private datePipe: DatePipe
              ) {
                this.ventasDiaForm = this.createFormGroup();
              }

  ngOnInit() {
    this.menuCtrl.enable(true);
    this.mesActual = this.meses[moment().month()];
    this.fechaActual = formatearDateTime('YYYY-MM-DD');
    // this.ObtenerVentas();
  }

  createFormGroup() {
    return new FormGroup({
      fechadeventa: new FormControl(),
    });
  }

  ObtenerVentasDia(ev: any) {
    if (isNullOrUndefined(this.ventasDiaForm.value.fechadeventa)) {
      this.globalSrv.presentToast('Ingrese Fecha', {color: 'warning', position: 'top'});

    }else {
      this.ventasDiaForm.value.fechadeventa = this.ventasDiaForm.value.fechadeventa.split('-').reverse().join('-');
      console.log(this.ventasDiaForm.value.fechadeventa);
      this.ReporteVentaGeneralDia(ev, this.ventasDiaForm.value.fechadeventa);
    }
  }

  async ReporteVentaGeneralDia(ev: any, dia: any){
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
        case 'a4': console.log('a4'); this.reportesservice.ReporteVentaDiaGeneralPDF(dia); break;
        case 'ticked': console.log('ticked'); this.reportesservice.ReporteTiket(dia); break;
      }
    }
  }

  async ReporteProoductosSede(){
    const dataExcel = [];
    const loading = await this.globalSrv.presentLoading('Generando excel...');
    const sus = await this.dataApi.obtenerListaProductosSinLIMITE(this.storage.datosAdmi.sede).subscribe(async (data: any) => {
      sus.unsubscribe();
      console.log(data);
      if (data.length === 0){
        this.globalSrv.presentToast('No hay productos de sede: ' + this.sede, {color: 'danger', position: 'top'});
      }else{
        for (const datos of data) {
          const formato: any = {
            UID: datos.id,
            'Nombre Producto': datos.nombre.toUpperCase(),
            Codigo: datos.codigo ? datos.codigo : null,
            'Codigo Barra': datos.codigoBarra ? datos.codigoBarra : null,
            Stock: datos.cantStock ? datos.cantStock  : null,
            Categoria: datos.subCategoria ? datos.subCategoria : null,
            'precio de Compra': datos.precioCompra ? datos.precioCompra : null,
            'precio de Venta': datos.precio ? datos.precio : null,
            Estado: null
          };
          dataExcel.push(formato);
        }
        await this.excelService.exportAsExcelFile(dataExcel, 'ReporteProductos' + this.sede);

      }
    });
    loading.dismiss();
  }

  async ObtenerVentasMes(){
    const d = new Date();
    const mes = d.getMonth() + 1;
    const anio = d.getFullYear();
    const loading = await this.globalSrv.presentLoading('Generando reporte...', {duracion: 30000});
    await this.ObtenerVentasMesAnio(mes, anio);
    loading.dismiss();
  }

  async ObtenerVentasMesAnio(mes: number, anio: number) {
    const loading = await this.globalSrv.presentLoading('Generando excel del mes: ' + mes + '...', {duracion: 60000});
    this.arrayMes = [];
    let formato: string;
    const arrayIngresos = [];
    for (let contador = 1 ; contador <= 31; contador++) {
      formato = ((contador <= 9 ) ? '0' + contador : contador) + '-' + ((mes <= 9 ) ? '0' + mes : mes)  + '-' + anio;
      await this.consultaIngresoEgreso(formato).then(res => {
        if (res.length){
          arrayIngresos.push(...res);
          console.log(arrayIngresos);
        }
      });
      await this.dataApi.obtenerVentasBoletasFacturasPorDia(this.sede.toLocaleLowerCase(), formato).then(async (res: any) => {
        if (res.length === 0) {
          console.log('no hay datos de dia', contador );
        }else {
          console.log('datos de dia', contador );
          console.log('datos ', res );
          for (const venta of res) {
            // if (venta.tipoComprobante === 'boleta' || venta.tipoComprobante === 'factura' || venta.tipoComprobante === 'n. venta'){
              // this.arrayMes = [...this.arrayMes, ...res];
              this.arrayMes = [...this.arrayMes, venta];

              // }
          }
        }
        if (contador === 31) {
        console.log('boletas y facturas ', this.arrayMes);
        if (!this.arrayMes.length) {
          this.globalSrv.presentToast('No hay productos de sede: ' + this.sede, {color: 'danger', position: 'top'});

        } else {
          // tslint:disable-next-line:no-shadowed-variable
          let contador = 0;
          console.log('total ', this.arrayMes);


          for (const venta of this.arrayMes) {
            contador++;
            await this.dataApi.obtenerProductosDeVenta(venta.idListaProductos, this.sede ).then( async productoVenta => {
              let  nombres = '';
              console.log('producto venta', productoVenta);
              for (const item2 of productoVenta) {
                // if (item2.subCategoria === 'cortes' || item2.subCategoria === 'servicio') {
                  nombres = nombres + item2.producto.nombre.toUpperCase()  + '( s/. ' + (item2.totalxprod ) + ')' + ', ';
                  venta.productos = nombres;
                  console.log('item:' ,  item2.producto.nombre + '(' + item2.producto.precio  + ')');

                // }
              }
              if (contador === this.arrayMes.length) {
              console.log(this.arrayMes);
              await this.exelVentas(this.arrayMes, arrayIngresos, mes, anio);
              loading.dismiss();

              }
            });
          }
        }
        }
      });
    }
  }

  async ReporteVentaMes(ev: any){
    console.log(ev);
    const popover = await this.popoverCtrl.create({
      component: PopoverMesesComponent,
      event: ev,
      translucent: true,
      cssClass: 'ionSelects',
      mode: 'ios',
      componentProps: {
        mes: true
      }
    });
    await popover.present();

    const { data } = await popover.onWillDismiss();
    console.log(data);
    if (data) {
      const d = new Date();
      const mes = data.action.mes;
      const anio = data.action.anio;
      this.ObtenerVentasMesAnio(mes, anio);
    }

  }

  async exelVentas(data, arrayIngresos , mes: number, anio: number) {
    console.log('PRODUCTOS', data);
    // tslint:disable-next-line:prefer-const
    let dataExcel = [];
    if (data.length === 0) {
      console.log('NO HAY PRODUCTOS');
      if (arrayIngresos.length || !isNullOrUndefined(arrayIngresos)){
        console.log('HAY INGRESOS', arrayIngresos);

        this.excelService.exportAsExcelFile(arrayIngresos, 'ReporteVentas ' + mes + '-' + anio);
      }else {
        console.log('toast de no hay datos');
        this.globalSrv.presentToast('No existe datos del mes ', {color: 'danger', position: 'top'});
      }
    }else {
      let contador = 0;
      console.log('datos', data);
      for (const datos of data) {
        contador++;
        // if (datos.tipoComprobante !== 'n. venta') {
        const FechaConsulta = new Date(moment.unix(datos.fechaEmision.seconds).format('D MMM YYYY H:mm'));
        const formato: any = {
          'Nombre/Razon social': datos.cliente.nombre.toUpperCase(),
          'Tipo Doc': datos.cliente.tipoDoc.toUpperCase(),
          'DNI/RUC': datos.cliente.numDoc,
          'Tipo Comprobante': datos.tipoComprobante.toUpperCase(),
          // tslint:disable-next-line:max-line-length
          'Serie Comprobante': datos.serieComprobante,
          // tslint:disable-next-line:max-line-length
          'Num. Comprobante': datos.numeroComprobante,
          // tslint:disable-next-line:max-line-length
          'Serie con Numero': datos.serieComprobante + '-' + this.digitosFaltantes('0', (8 - datos.numeroComprobante.length)) + datos.numeroComprobante,
          'Monto Pagado': datos.totalPagarVenta,
          'Metodo Pago': datos.tipoPago.toUpperCase(),
          'Fecha Emision': formatDate(FechaConsulta, 'dd-MM-yyyy', 'en'),
          'Cant. bolsa': datos.cantidadBolsa,
          'Sede: ': datos.vendedor.sede,
          'Estado Comprobante': datos.estadoVenta,
          'Producto/Servicio': datos.productos,
        };
        dataExcel.push(formato);
        // }
        if (contador === data.length){
          console.log('concatenando......', dataExcel, arrayIngresos, );
          dataExcel.push(...arrayIngresos);
          this.excelService.exportAsExcelFile(dataExcel, 'ReporteVentas ' + mes + '-' + anio);
        }
      }
    }

  }

  digitosFaltantes(caracter: string, num: number) {
    let final = '';
    for ( let i = 0; i < num; i++) {
      final = final + caracter;
    }
    return final;
  }

  async obtenerZipXml(mes: number, anio: number) {
    this.arrayMes = [];
    let formato: string;
    // tslint:disable-next-line:no-shadowed-variable
    for (let contador = 1 ; contador <= 31; contador++) {
      formato = ((contador <= 9 ) ? '0' + contador : contador) + '-' + ((mes <= 9 ) ? '0' + mes : mes)  + '-' + anio;
      console.log(formato);
      await this.dataApi.obtenerVentasPorDia(this.sede.toLocaleLowerCase(), formato).then(async (res: any) => {
        if (res.length === 0) {
          console.log('no hay datos de dia', contador );
        }else {
          console.log('datos de dia', contador );
          this.arrayMes = [...this.arrayMes, ...res];
        }
        if (contador === 31) {
          console.log('todos datos', this.arrayMes);
          this.saveZip().then(() => {
            console.log('generando ZIP');
          });
          this.saveXml().then(() => {
            console.log('generando XML');
          });
        }
      });
    }
  }
  async ReporteUtilidades(){
    const loading = await this.globalSrv.presentLoading('Generando excel...', {duracion: 100000});
    const arrayFechas = this.arrayFechaUtilidades();
    console.log('fechassss', arrayFechas);
    let arraVentas = [];
    let contador = 0;
    for (const fecha of arrayFechas) {
      contador ++;
      console.log('consultaremos la fecha', fecha);
      await this.dataApi.obtenerVentasBoletasFacturasPorDia(this.sede.toLocaleLowerCase(), fecha).then(async (res: any) => {
        if (res.length === 0) {
          console.log('no hay datos de dia', contador );
        } else {
          console.log('datos de dia', contador );
          for (const venta of res) {
              arraVentas = [...arraVentas, venta];
          }
        }
        if (contador === arrayFechas.length) {
          console.log('boletas y facturas ', arraVentas);
          if (!arraVentas.length) {
            this.globalSrv.presentToast('No hay productos de sede: ' + this.sede, {color: 'danger', position: 'top'});

          } else {
            // tslint:disable-next-line:no-shadowed-variable
          let contador = 0;
          const arrayProductos = [];

          for (const venta of arraVentas) {
            contador++;
            await this.dataApi.obtenerProductosDeVenta(venta.idListaProductos, this.sede ).then( productoVenta => {
              console.log('producto venta', productoVenta);
              for (const item2 of productoVenta) {
                item2.venta = venta;
                arrayProductos.push(item2);
                console.log(item2);
                // if (item2.subCategoria === 'cortes' || item2.subCategoria === 'servicio') {
                  // nombres = nombres + item2.producto.nombre.toUpperCase()  + '( s/. ' + (item2.totalxprod ) + ')' + ', ';
                  // venta.productos = nombres;
                  // console.log('item:' ,  item2.producto.nombre + '(' + item2.producto.precio  + ')');

                // }
              }
              if (contador === arraVentas.length) {
                console.log('FINALLLLL', arrayProductos);
                // this.exelVentas(arraVentas, 1, 20);
                this.FormatearProductos(arrayProductos);

              }
            });
          }

          }
        }
      });
    }
    loading.dismiss();
  }

  FormatearProductos(listaProductos){
    // console.log('PRODUCTOS', listaProductos);
    // tslint:disable-next-line:prefer-const
    let dataExcel = [];
    if (listaProductos.length === 0) {
      console.log('toast de no hay datos');
      this.globalSrv.presentToast('No existe datos ', {color: 'danger', position: 'top'});
    }else {
      // let contador = 0;
      console.log('datos', listaProductos);
      for (const datos of listaProductos) {
        // if (datos.tipoComprobante !== 'n. venta') {
        // const FechaConsulta = new Date(moment.unix(datos.fechaEmision.seconds).format('D MMM YYYY H:mm'));
        const formato: any = {
          Producto: datos.producto.nombre,
          Cantidad: datos.cantidad,
          'Precio Compra': datos.producto.precioCompra ? datos.producto.precioCompra : null,
          'Precio Venta': datos.producto.precio ? datos.producto.precio.toFixed(2) : null,
          'Monto pagado': datos.totalxprod,
          Ganancia: datos.producto.precioCompra ? datos.totalxprod - (datos.producto.precioCompra * datos.cantidad) : null
        };
        dataExcel.push(formato);
        // }
      }
      // if (contador === listaProductos.length){
      this.excelService.exportAsExcelFile(dataExcel, 'ReporteUtilidades ');
      // }
    }

  }
  arrayFechaUtilidades(){
    const date = formatDate(new Date(), 'dd/MM/yyyy', 'en');
    const diaInicio = parseInt(date.split('/', 1)[0], 10);
    const mesInicio = parseInt(date.split('/', 2)[1], 10);
    const anioInicio = parseInt((date.split('/', 3)[2]).split(' ', 1)[0], 10);
    const limite = diaInicio - 7;
    const arrayFecha = [];
    for (let index = diaInicio; index > limite; index--) {
      if (index === 0 || index === -1 || index === -2 || index === -3 || index === -4 || index === -5 || index === -6){
        if (index === 0 ){
          const newFechaConsulta = '31' + '-' + (mesInicio !== 1 ? ((mesInicio - 1) <= 9 ? '0' + (mesInicio - 1) : (mesInicio - 1)) : 12) + '-' + (mesInicio !== 1 ? anioInicio : anioInicio - 1);
          // console.log(newFechaConsulta);
          arrayFecha.push(newFechaConsulta);
        }
        if (index === -1 ){
          const newFechaConsulta = '30' + '-' + (mesInicio !== 1 ? ((mesInicio - 1) <= 9 ? '0' + (mesInicio - 1) : (mesInicio - 1)) : 12) + '-' + (mesInicio !== 1 ? anioInicio : anioInicio - 1);
          // console.log(newFechaConsulta);
          arrayFecha.push(newFechaConsulta);
        }
        if (index === -2 ){
          const newFechaConsulta = '29' + '-' + (mesInicio !== 1 ? ((mesInicio - 1) <= 9 ? '0' + (mesInicio - 1) : (mesInicio - 1)) : 12) + '-' + (mesInicio !== 1 ? anioInicio : anioInicio - 1);
          // console.log(newFechaConsulta);
          arrayFecha.push(newFechaConsulta);
        }
        if (index === -3 ){
          const newFechaConsulta = '28' + '-' + (mesInicio !== 1 ? ((mesInicio - 1) <= 9 ? '0' + (mesInicio - 1) : (mesInicio - 1)) : 12) + '-' + (mesInicio !== 1 ? anioInicio : anioInicio - 1);
          // console.log(newFechaConsulta);
          arrayFecha.push(newFechaConsulta);
        }
        if (index === -4 ){
          const newFechaConsulta = '27' + '-' + (mesInicio !== 1 ? ((mesInicio - 1) <= 9 ? '0' + (mesInicio - 1) : (mesInicio - 1)) : 12) + '-' + (mesInicio !== 1 ? anioInicio : anioInicio - 1);
          // console.log(newFechaConsulta);
          arrayFecha.push(newFechaConsulta);
        }
        if (index === -5 ){
          const newFechaConsulta = '26' + '-' + (mesInicio !== 1 ? ((mesInicio - 1) <= 9 ? '0' + (mesInicio - 1) : (mesInicio - 1)) : 12) + '-' + (mesInicio !== 1 ? anioInicio : anioInicio - 1);
          // console.log(newFechaConsulta);
          arrayFecha.push(newFechaConsulta);
        }
        if (index === -6 ){
          const newFechaConsulta = '25' + '-' + (mesInicio !== 1 ? ((mesInicio - 1) <= 9 ? '0' + (mesInicio - 1) : (mesInicio - 1)) : 12) + '-' + (mesInicio !== 1 ? anioInicio : anioInicio - 1);
          // console.log(newFechaConsulta);
          arrayFecha.push(newFechaConsulta);
        }
      } else{
        // tslint:disable-next-line:max-line-length
        const newFechaConsulta = (index <= 9 ? '0' + index : index) + '-' + (mesInicio <= 9 ? (  '0' + mesInicio) : mesInicio) + '-' + anioInicio;
        arrayFecha.push(newFechaConsulta);
        // console.log(newFechaConsulta)
      }
    }
    // console.log(arrayFecha)
    return arrayFecha;
  }



  // async saveZip(cdrZip, nombre) {
  //   const data = await this.base64ToBlob(cdrZip);
  //   // this.base64ToBlob(cdrZip).then((data: any) => {
  //   //   FileSaver.saveAs(data, nombre);
  //   // });
  //   await FileSaver.saveAs(data, nombre);
  // }
 // ................ZIP

  async saveZip() {
    const lista = [];
    this.arrayMes.forEach(element => {
      // tslint:disable-next-line:max-line-length
      if ((element.tipoComprobante === 'boleta' || element.tipoComprobante === 'factura') && element.cdr && (element.cdr.sunatResponse.success === true)) {
        lista.push(element);
      }
    });
    console.log('FUNCION', this.contador, lista.length);
    const promesa = await new Promise<void>((resolve, reject) => {
      if (this.contador < lista.length) {
        console.log('arrayMes', this.arrayMes);
        console.log('UNO', this.arrayMes[this.contador]);
        if (lista[this.contador] && lista[this.contador].cdr) {
          console.log(lista[this.contador]);
          const binaryString = window.atob(lista[this.contador].cdr.sunatResponse.cdrZip);
          const binaryLen = binaryString.length;
          const ab = new ArrayBuffer(binaryLen);
          const ia = new Uint8Array(ab);
          for (let i = 0; i < binaryLen; i++) {
            ia[i] = binaryString.charCodeAt(i);
          }
          // tslint:disable-next-line:prefer-const
          let bb: any = new Blob([ab]);
          bb.lastModifiedDate = new Date();
          bb.name = 'archive.zip';
          // bb.type = 'zip';
          // return bb;
          FileSaver.saveAs(bb, lista[this.contador].serieComprobante + '-' + lista[this.contador].numeroComprobante + '.zip');
          this.contador ++;
          timer(2000).subscribe(() => {
            this.saveZip();
          });
        }
      } else {
        console.log('FIN');
        resolve();
        return promesa;
      }
    });
  }


  async saveXml() {
    const lista = [];
    this.arrayMes.forEach(element => {
      // tslint:disable-next-line:max-line-length
      if ((element.tipoComprobante === 'boleta' || element.tipoComprobante === 'factura') && element.cdr && (element.cdr.sunatResponse.success === true)) {
        lista.push(element);
      }
    });
    const promesa = await new Promise<void>((resolve, reject) => {
      if (this.contadorXML < lista.length) {
        const fileToExport = new Blob([lista[this.contadorXML].cdr.xml], {type: 'text/xml'});
        const a = document.createElement('a');
        a.href = URL.createObjectURL(fileToExport);
        a.target = '_blank';
        a.download = lista[this.contadorXML].serieComprobante + '-' + lista[this.contadorXML].numeroComprobante + '.xml';
        a.click();
        this.contadorXML ++;
        timer(2000).subscribe(() => {
          this.saveXml();
        });
      } else {
        console.log('FIN XML');
        resolve();
        return promesa;
      }
    });
  }
  // INGRESOSEGRESOS
  consultaIngresoEgreso(dia) {
    // tslint:disable-next-line:prefer-const
    let datosEgresoIngreso = [];

    return this.dataApi.obtenerIngresoEgresoDia(this.sede.toLowerCase(), dia).then( snapshot => {
      console.log('Ingresos  y Egresos' + dia, snapshot);
      if (snapshot.length === 0) {
        datosEgresoIngreso = [];
        return datosEgresoIngreso;
      } else {
        for (const datos of snapshot) {
          const formato: any = {
            'Nombre/Razon social': datos.nombreVendedor ? datos.nombreVendedor.toUpperCase() : null,
            'Tipo Doc': 'dniVendedor',
            'DNI/RUC': datos.dniVendedor ? datos.dniVendedor.toUpperCase() : null,
            'Tipo Comprobante': datos.tipo.toUpperCase(),
            'Serie Comprobante': null,
            'Num. Comprobante': null,
            'Serie con Numero': null,
            'Monto Pagado': datos.tipo === 'egreso' ? -datos.monto : datos.monto,
            'Metodo Pago': null,
            'Fecha Emision': dia,
            'Cant. bolsa': null,
            'Sede: ': null,
            'Estado Comprobante': null,
            'Producto/Servicio': datos.detalles.toUpperCase(),
          };
          datosEgresoIngreso.push(formato);
        }
        console.log(datosEgresoIngreso);
        return datosEgresoIngreso;
      }
    });
  }

}
