import { Component, OnInit, ɵConsole } from '@angular/core';
import { VentaInterface } from '../../models/venta/venta';
import { FormGroup, FormControl } from '@angular/forms';
import { StorageService } from '../../services/storage.service';
import { ApiPeruService } from 'src/app/services/api/api-peru.service';
import { LoadingController, MenuController, ToastController } from '@ionic/angular';
import { DataBaseService } from '../../services/data-base.service';
import { GlobalService } from '../../global/global.service';
import { ProductoInterface } from '../../models/ProductoInterface';
import * as FileSaver from 'file-saver';
import { MostrarPorcentaje, formatearDateTime } from 'src/app/global/funciones-globales';
import { BoletasFacturasService } from '../../services/boletas-facturas.service';
import { CategoriasService } from 'src/app/services/categorias.service';

@Component({
  selector: 'app-lista-de-ventas',
  templateUrl: './lista-de-ventas.page.html',
  styleUrls: ['./lista-de-ventas.page.scss'],
})
export class ListaDeVentasPage implements OnInit {
  listaDeVentas: VentaInterface[] = [];
  listaDeProductos = [];
  sede = this.storage.datosAdmi.sede;
  fechaventas = '02-01-2021';
  fechaventasReverso = '2021-01-02';

  fechaventaDDMMYYYY = '02-01-2021';
  fechaventaYYYYMMDD = '2021-01-02';


  ventasForm: FormGroup;
  sinDatos;
  buscando;

  loading;
  enviroment = '';

  totalBoletas = 0;
  totalFacturas = 0;
  totalNotas = 0;
  totalAnulados = 0;

  totalAceptados = 0;
  totalRechazados = 0;
  notasCDR = [];
  notasCDRAnulado = [];

  // beta o produccion
  activo = false;
  activoNotas = false;

  fechaConsulta = formatearDateTime('YYYY-MM-DD');
  constructor(
    private dataApi: DataBaseService,
    private storage: StorageService,
    private apiPeru: ApiPeruService,
    private menuCtrl: MenuController,
    private toastController: ToastController,
    private loadingController: LoadingController,
    private servGlobal: GlobalService,
    private comprobanteSrv: BoletasFacturasService,
    private categorias: CategoriasService
  ) {
    this.ventasForm = this.createFormGroup();
    this.setEnviroment();
    console.log(this.fechaConsulta);
   }

  ngOnInit() {
    this.menuCtrl.enable(true);
    const event = {
      detail: {
        value:  this.fechaConsulta
      }
    };
    //this.ObtenerVentas(event);
    this.ObtenerVentasConNotasIncluidas(event)
  }

  createFormGroup() {
    return new FormGroup({
      fechadeventa: new FormControl(),
    });
  }

  // NoEnviados(){ // no se si usamoss

  //   this.ObtenerVentas();

  // }

/* -------------------------------------------------------------------------- */
/*                           obtener lista de ventas                          */
/* -------------------------------------------------------------------------- */
/* -------------------------------------------------------------------------- */

  ObtenerVentas(event: any){
    console.log(event);
    this.buscando = true;
    // const fecha = this.ventasForm.value.fechadeventa;
    // this.fechaventaYYYYMMDD = this.ventasForm.value.fechadeventa;
    // this.ventasForm.value.fechadeventa = this.ventasForm.value.fechadeventa.split('-').reverse().join('-');
    // console.log(this.ventasForm.value.fechadeventa);
    // this.fechaventaDDMMYYYY = this.ventasForm.value.fechadeventa;
    // console.log(this.fechaventaDDMMYYYY, this.fechaventaYYYYMMDD);

    const fecha = event.detail.value.split('-').reverse().join('-');
    const datata = this.dataApi.obtenerVentasPorDiaBoletaFacturaObs(this.sede, fecha).subscribe(data => {
      datata.unsubscribe(); //no se debe suscribir
      if (data.length > 0) {
        this.listaDeVentas = data;
        console.log(this.listaDeVentas);
        // this.obtenerListaProductosDeVenta(this.listaDeVentas).then( data => console.log(data))

        this.sinDatos = false;
        this.buscando = false;

        this.generarTotales(this.listaDeVentas);
      } else {
        this.listaDeVentas = [];
        this.sinDatos = true;
        this.buscando = false;

        this.totalBoletas = 0;
        this.totalFacturas = 0;
        this.totalNotas = 0;
        this.totalAnulados = 0;

        this.totalAceptados = 0;
        this.totalRechazados = 0;
        this.notasCDR = [];
        this.notasCDRAnulado = [];
      }
    });

    // console.log('hola', this.sedes);
    // console.log('ventas', this.fechaventas);
    // console.log('listaventas', this.listaDeVentas);
  }
  ObtenerVentasConNotasIncluidas(event: any){
    console.log(event);
    this.buscando = true;

    const fecha = event.detail.value.split('-').reverse().join('-');
    this.dataApi.obtenerVentasPorDiaObs(this.sede, fecha).subscribe(data => {
      if (data.length > 0) {
        console.log('hay datos');
        this.listaDeVentas = data;
        console.log(this.listaDeVentas);
        // this.obtenerListaProductosDeVenta(this.listaDeVentas).then( data => console.log(data))

        this.sinDatos = false;
        this.buscando = false;

        this.generarTotales(this.listaDeVentas);
      } else {
        this.listaDeVentas = [];
        this.sinDatos = true;
        this.buscando = false;

        this.totalBoletas = 0;
        this.totalFacturas = 0;
        this.totalNotas = 0;
        this.totalAnulados = 0;

        this.totalAceptados = 0;
        this.totalRechazados = 0;
        this.notasCDR = [];
        this.notasCDRAnulado = [];
      }
    });

  }

  generarTotales(ventas: VentaInterface[]) {
    this.totalBoletas = 0;
    this.totalFacturas = 0;
    this.totalNotas = 0;
    this.totalAnulados = 0;

    this.totalAceptados = 0;
    this.totalRechazados = 0;
    this.notasCDR = [];
    this.notasCDRAnulado = [];
    if (ventas && ventas.length) {
      ventas.forEach(venta => {
        if (venta.tipoComprobante === 'boleta') {
          this.totalBoletas++;
        }
        if (venta.tipoComprobante === 'factura') {
          this.totalFacturas++;
        }
        if (venta.tipoComprobante === 'n. venta') {
          this.totalNotas++;
        }
        if (venta.estadoVenta === 'anulado') {
          this.totalAnulados++;
        }

        if (venta.cdr && venta.cdr.sunatResponse.success) {
          this.totalAceptados++;
        }

        if (venta.cdr && !venta.cdr.sunatResponse.success) {
          this.totalRechazados++;
        }

        // tslint:disable-next-line:max-line-length
        if (venta.cdr && !venta.cdr.sunatResponse.error && venta.cdr.sunatResponse.cdrResponse.notes && venta.cdr.sunatResponse.cdrResponse.notes.length) {
          const data = {
            boleta: venta.cdr.sunatResponse.cdrResponse.id,
            // notas: venta.cdr.sunatResponse.cdrResponse.notes
          };
          this.notasCDR.push(data);
        }

        // tslint:disable-next-line:max-line-length
        if (venta.cdrAnulado && !venta.cdr.sunatResponse.error && venta.cdrAnulado.cdr.sunatResponse.cdrResponse && venta.cdrAnulado.cdr.sunatResponse.cdrResponse.notes && venta.cdrAnulado.cdr.sunatResponse.cdrResponse.notes.length) {
          const data = {
            boleta: venta.cdrAnulado.cdr.sunatResponse.cdrResponse.id,
            // notas: venta.cdrAnulado.cdr.sunatResponse.cdrResponse.notes
          };
          this.notasCDRAnulado.push(data);
        }
      });
    }
  }
/* -------------------------------------------------------------------------- */
/*                           obtener lista de ventas                          */
/* -------------------------------------------------------------------------- */



  // EnviarComprobante(){
  //   for (const venta of this.listaDeVentas) {
  //     this.apiPeru.enviarComprobanteASunat(venta);
  //   }
  // }

  enviarUnComprobante(venta: VentaInterface) {
    console.log(venta);
    this.apiPeru.enviarASunatAdaptador(venta).then(exito => console.log('Comprobante enviado con ', exito))
    .catch( err => console.log('Error al enviar el comprobante', err));
  }


  async presentLoading(mensaje: string) {
    this.loading = await this.loadingController.create({
      cssClass: 'my-custom-class',
      message: mensaje,
      // duration: 10000
    });
    await this.loading.present();
  }

  async actualizarStockDelDia() {
    const lista = [...this.listaDeVentas];
    if (lista.length) {
      for (const venta of lista) {
        console.log('ENVIAMOS: ', venta);
        if (venta.estadoVenta !== 'anulado') {
          await this.dataApi.obtenerProductosDeVenta(venta.idListaProductos, this.sede).then(ventas => {
            console.log('PRODUCTOS: ', ventas);
            this.listaDeProductos = this.listaDeProductos.concat(ventas);
          });
        }
      }
      this.actualizarStockProductos(this.listaDeProductos);
      console.log('LISTA: ', this.listaDeProductos);
    } else {
      this.servGlobal.presentToast('No hay list de ventas', {color: 'danger'});
    }
  }

  async actualizarStockProductos(lista: any[]) {
    for (const item of lista) {
      await this.dataApi.decrementarStockProducto(item.idProducto, this.sede, item.cantidad).then(() => {
        // console.log('Actualizado: ', producto.nombre, ' de ', producto.cantStock, ' a ', cantidad);
      });
    }
    console.log('TERMINAMOS DE HOY');
  }

  async enviarComprobantesDelDia() {
    let maximo = 0;
    let index = 0;

    /**
     * @PASO1 :Enviar boletas y factura a SUNAT
     */
    const lista = [...this.listaDeVentas];
    maximo = lista.length;

    if (lista.length) {

      await this.presentLoading('Enviando comprobantes, Por favor espere...');


      for (const venta of lista) {
        index += 1;
        console.log('VENTA_A_SER_ENVIADA', venta);

        let response: any;

        if ((venta.tipoComprobante === 'boleta' || venta.tipoComprobante === 'factura') && !venta.cdr) {
          MostrarPorcentaje(index, maximo);

          response = await this.apiPeru.enviarASunatAdaptador(venta).catch( err => err);

          if (response === 'COMPROBANTE NO ENVIADO A SUNAT' || response === 'NO SE GUARDO EL CDR'){
            console.log('Error al Enviar Comprobantes: ', response);
            this.loading.dismiss();
            return;
          }

          if (
            !response.success ||
            Object.entries(response.observaciones).length ||
            response.observaciones.length
          ){
            return;
          }

        } else {
          console.log('Es nota de venta' , venta);
        }

      }

      /**
       * @PASO2 :Enviar notas de credito
       */
      const lista2 = [...this.listaDeVentas];
      maximo = lista.length;
      index = 0;

      for (const venta of lista2) {
        index += 1;

        let response: any;
        if (venta.estadoVenta === 'anulado' && venta.cdr && venta.cdr.sunatResponse.success) {
          if (!venta.cdrAnulado){
            MostrarPorcentaje(index, maximo);
            response = await this.apiPeru.enviarNotaDeCreditoAdaptador(venta);
            if (
              !response.success ||
              Object.entries(response.observaciones).length ||
              response.observaciones.length
            ){
              return;
            }
          }
        } else {
          if (venta.estadoVenta === 'anulado') {
            console.log('comprobante A ser ANULADO aun no emitido a SUNAT', venta);
          }
        }

        if (
          response === 'COMPROBANTE NO ENVIADO A SUNAT' ||
          response === 'NO SE GUARDO EL CDR' ||
          response === 'NO INCREMENTO LA CORRELACION'
        ){
          console.log('Error al Enviar Comprobantes: ', response);
          this.loading.dismiss();
          return;
        }
      }

      this.loading.dismiss();

      this.presentToast('Comprobantes enviados.');

    } else {
      this.presentToast('No hay ventas para enviar.');
    }

  }

  async setEnviroment(){
    this.enviroment = await this.apiPeru.obtenerEnviroment().then((env) => env).catch(() => ('INVALID_ENVIROMENT'));
    if (this.enviroment === 'beta') {
      this.activo = false;
    } else if (this.enviroment === 'produccion') {
      this.activo = true;
    }
  }

  async cambiarBetaProduccion(){
    this.enviroment = null;
    this.enviroment = await this.apiPeru.toggleEnviromentEmpresa().then((env) => env).catch(() => ('INVALID_ENVIROMENT'));
    if (this.enviroment === 'beta') {
      this.activo = false;
    } else if (this.enviroment === 'produccion') {
      this.activo = true;
    }
  }

  // async obtenerListaVentas() {
  //   const dia =  formatDate(new Date(), 'dd-MM-yyyy', 'en');
  //   console.log(dia);
  //   const promesa = new Promise((resolve, reject) => {
  //     this.dataApi.listaVentasDia(this.storage.datosAdmi.sede, dia).subscribe((datos => {
  //       console.log('no imprimir', datos);
  //       resolve(datos);
  //     }));
  //   });
  //   return promesa;
  // }

  formatearNotaCredito() {
    const lista = [...this.listaDeVentas];
    this.apiPeru.formatearVentas(lista);
  }

  enviarNotaCredito(venta: VentaInterface) {
    this.apiPeru.enviarNotaDeCreditoAdaptador(venta).then(details => {
      console.log(details);
      this.servGlobal.presentToast('Nota de credito enviado, detalles: ' + details, {color: 'success'});
    });
  }

  async presentToast(mensaje: string, colors?: string, icono?: string) {
    const toast = await this.toastController.create({
      message: mensaje,
      duration: 2000,
      position: 'top',
      color: colors,
      buttons: [
        {
          side: 'start',
          icon: icono,
          // text: 'Favorite',
        }
      ]
    });
    toast.present();
  }

  // NOTE: No envia resumen diario solo formatea.
  enviarResumenDiario(){
    console.log(this.fechaventas);
    this.apiPeru.formatearResumenDiario(this.listaDeVentas, this.fechaventaYYYYMMDD);
  }
  async FormatearResumenDiario(){

    console.log(this.fechaventas);
   const  datosObtenidos = await this.compararArreglos();
    console.log(datosObtenidos);
    
    
    this.apiPeru.formatearResumenDiario(datosObtenidos, this.fechaventaYYYYMMDD);
  }



  //----------- SACAR LOS QUE SON IGUALES EN DOS ARREGLOS OBTENIDOS DE GETDATA()-----------
  async  compararArreglos() {
    const constFacturacion  = await this.categorias.getData() ; // OBTENIDOS DEL DIA
    const constSunat = await this.categorias.getSunat() ; //LISTA DE SUNAT OBTENIDOS DE LOS QUE FALTAN
    var arregloPrincipal;
    var arregloSecundario;
   // const arregloSecundario = await this.categorias.getSunat() ;
   await constSunat.forEach(async (datosSunat: any) => {
    console.log('Sunat', datosSunat)
    arregloPrincipal = datosSunat;
});
await constFacturacion.forEach(async (datosFacturacion: any) => {
    console.log('Facturacion', datosFacturacion)
    arregloSecundario= datosFacturacion;
     });
   
     console.log(' princpal' + arregloPrincipal, 'Secundario'+ arregloSecundario)
    const elementosDiferentes = this.obtenerElementosDiferentes(arregloPrincipal, arregloSecundario);

    console.log('Elementos diferentes:', elementosDiferentes);
    return elementosDiferentes;
  }

  obtenerElementosDiferentes(arregloPrincipal: any[], arregloSecundario: any[]): any[] {
    // Filtrar los elementos que no están en el arreglo principal
    const elementosDiferentes = arregloSecundario.filter(elementoSecundario =>      arregloPrincipal.some(elementoPrincipal => this.sonObjetosIguales(elementoPrincipal, elementoSecundario))
    );
    return elementosDiferentes;
  }

  private sonObjetosIguales(obj1: any, obj2: any): boolean {
    // console.log(obj1,obj2);
    // Compara los objetos por sus propiedades
    return (obj1.nroDocFacturacion === obj2.numeroComprobante);
  }
  //----------------------

  async descargarZIP(venta: VentaInterface) {
    await this.presentLoading('Descargando...');
    const binaryString = window.atob(venta.cdr.sunatResponse.cdrZip);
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
    this.loading.dismiss();
    FileSaver.saveAs(bb, venta.serieComprobante + '-' + venta.numeroComprobante + '.zip');
  }

  async descargarXML(venta: VentaInterface) {
    await this.presentLoading('Descargando...');
    const fileToExport = new Blob([venta.cdr.xml], {type: 'text/xml'});
    const a = document.createElement('a');
    a.href = URL.createObjectURL(fileToExport);
    a.target = '_blank';
    a.download = venta.serieComprobante + '-' + venta.numeroComprobante + '.xml';
    this.loading.dismiss();
    a.click();
  }

  DarformatoALasVentas(){
    this.apiPeru.formatearVentas(this.listaDeVentas);
  }
  // GENERAR COMPROBANTE SERVICE
  comprobante(venta){
    this.comprobanteSrv.generarComprobante(venta, this.sede);
  }
  async cambiarNotas(event){
    console.log(event, this.activoNotas);
    const diaFormato = {
      detail: {
        value:  this.fechaConsulta
      }
    };
    if (event.detail.checked === true) {
      console.log('mostrar todos');
      this.ObtenerVentasConNotasIncluidas(diaFormato);
    } else{
      console.log('mostrar solo boletas y facturas');
      this.ObtenerVentas(diaFormato);
    }
  }

}

