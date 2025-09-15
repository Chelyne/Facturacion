import { Component, OnInit, ViewChild } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { VentaInterface } from 'src/app/models/venta/venta';
import { ConfirmarVentaService } from 'src/app/services/confirmar-venta.service';
import { MenuController, LoadingController, AlertController, ModalController } from '@ionic/angular';
import { isNullOrUndefined } from 'util';
import { Router } from '@angular/router';
import { StorageService } from '../../services/storage.service';
import jsPDF from 'jspdf';
import { formatDate } from '@angular/common';
import { NgxQrcodeElementTypes, NgxQrcodeErrorCorrectionLevels, QrcodeComponent } from '@techiediaries/ngx-qrcode';
import { ContadorDeSerieInterface } from '../../models/serie';
import { redondeoDecimal, formatearDateTime } from '../../global/funciones-globales';
import { ItemDeVentaInterface } from '../../models/venta/item-de-venta';
import { MontoALetras } from 'src/app/global/monto-a-letra';
import { GENERAL_CONFIG } from '../../../config/generalConfig';
import { GlobalService } from '../../global/global.service';
import { DataBaseService } from '../../services/data-base.service';
import { GLOBAL_FACTOR_ICBPER } from 'src/config/otherConfig';
import { DECIMAL_REGEXP_PATTERN } from 'src/app/global/validadores';
import { BoletasFacturasService } from '../../services/boletas-facturas.service';
import { HistorialClienteInterface, ProductosHistorialCliente } from 'src/app/models/historialCliente';
import { CajaChicaInterface } from 'src/app/models/CajaChica';
import { VerQrYapePage } from 'src/app/modals/ver-qr-yape/ver-qr-yape.page';

@Component({
  selector: 'app-confirmar-venta',
  templateUrl: './confirmar-venta.page.html',
  styleUrls: ['./confirmar-venta.page.scss'],
})
export class ConfirmarVentaPage implements OnInit {

  /** AFI */
  ICBP_PER = GLOBAL_FACTOR_ICBPER;

  sede = this.storage.datosAdmi.sede.toLocaleLowerCase();
  dniVendedor = this.storage.datosAdmi.dni;
  nombreVendedor = this.storage.datosAdmi.nombre;
  formPago: FormGroup;

  // Datos de la empresa
  RUC = GENERAL_CONFIG.datosEmpresa.ruc;
  LogoEmpresa = GENERAL_CONFIG.datosEmpresa.logo;
  nombreEmpresa = GENERAL_CONFIG.datosEmpresa.razon_social;
  urlFacturacion = GENERAL_CONFIG.datosEmpresa.dominio;

  tipoComprobante = 'boleta';
  serieComprobante: string;
  tipoPago = 'efectivo';

  // Variables para la interaccion con el usuario
  vuelto = 0;
  montoEntrante = 0;
  descuentoDeVentaMonto = 0;
  descuentoDeVentaPorcentaje = 0;

  // Variables generales para el calculo de montos de la venta
  importeNeto = 0.0;
  importeTotal = 0.0;
  importeBase = 0.0;
  igvImporteBase = 0.0;
  importeDescuento = 0.0;

  // Variable para almacenar la venta actual
  venta: VentaInterface;

  bolsa = false;
  porCobrar = false;
  canjeComprobante = false;
  motivoCanje
  cantidadBolsa = 0;

  loading;
  elementType = NgxQrcodeElementTypes.CANVAS;
  correctionLevel = NgxQrcodeErrorCorrectionLevels.HIGH;
  valueQR;
  @ViewChild('qr') qr: QrcodeComponent;
  fechaEmision = formatearDateTime('YYYY-MM-DD');
  fechaMaximo = formatearDateTime('YYYY-MM-DD');
  fechaMinimo = formatearDateTime('YYYY-MM-DD', this.restarDias(2));
  generandoPago: boolean;
  datosCaja: CajaChicaInterface;
  cajaChica = false;

  usuarioDespacho: any;
  guardarHistorial = true;
  constructor(
    private confirmarVentaServ: ConfirmarVentaService,
    private menuCtrl: MenuController,
    private router: Router,
    private dataApi: DataBaseService,
    private storage: StorageService,
    private loadingController: LoadingController,
    private servGlobal: GlobalService,
    private comprobanteSrv: BoletasFacturasService,
    private alertController: AlertController,
    private modalController: ModalController
  ) {
    this.formPago = this.createFormPago();
    console.log(this.fechaMinimo);
  }

  ionViewWillEnter() {
    this.comprobarSerieComprobante();
    this.generandoPago = false;
    this.venta = this.confirmarVentaServ.getVentaService();
    console.log(this.venta);
    if (!Object.entries(this.venta).length) {
      this.router.navigate(['/punto-venta']);
    } else {
      if (Object.entries(this.venta).length !== 0){
        this.importeNeto = this.venta.montoNeto;
        this.importeTotal = this.importeNeto;
        this.importeBase = this.importeTotal / 1.18;
        this.igvImporteBase = this.importeTotal - this.importeBase;

      } else {
        this.importeNeto = 0;
        this.importeTotal = 0;
        this.importeBase = 0;
        this.igvImporteBase = 0;
      }
      this.ActualizarMontoEntrante(this.importeTotal);
      this.calcularVuelto();
    }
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
    this.presentAlertDespacho();
  }

  async presentAlertDespacho() {
    const alert = await this.alertController.create({
      header: 'Ingrese su DNI',
      backdropDismiss: false,
      mode: 'ios',
      inputs: [
        {
          name: 'dni',
          placeholder: 'DNI',
          attributes: {
            maxlength: 8,
          },
        }
      ],
      buttons: [
        {
          text: 'Aceptar',
          handler: data => {
            if (data.dni.length && data.dni.length === 8) {
              console.log('tenemos: ', data.dni)
              let dataDespacho;
              const sub = this.dataApi.obtenerUsuariosPorDNI(data.dni).subscribe(res => {
                sub.unsubscribe();
                if (res.length) {
                  dataDespacho = res[0];
                  this.usuarioDespacho = {
                    nombres: dataDespacho.nombre + ' ' + dataDespacho.apellidos,
                    dni: dataDespacho.dni,
                    sede: dataDespacho.sede
                  };
                  this.servGlobal.presentToast('Usuario: ' + dataDespacho.nombre.toUpperCase(), {color: 'success', position: 'top'});
                } else {
                  this.usuarioDespacho = null;
                  this.servGlobal.presentToast('Usuario no encontrado', {color: 'danger', position: 'top'});
                  this.presentAlertDespacho();
                }
              })
              // buscar usuario con el dni ... si no encunetra volver a llamar a funcion de manera recursiva os implemente un if else
            } else {
              this.usuarioDespacho = null;
              this.servGlobal.presentToast('Ingrese su DNI', {color: 'danger'});
              return false;
            }
          },
        },
      ],
    });

    await alert.present();
  }

  restarDias(dias){
    const fecha = new Date();
    fecha.setDate(fecha.getDate() - dias);
    return fecha;
  }

  comprobarSerieComprobante() {
    if (this.storage.datosAdmi) {
      if (this.tipoComprobante === 'boleta') {
        this.serieComprobante = GENERAL_CONFIG.sedes[this.sede].caja1.boleta; // FALTA QUE LA CAJA SEA DINAMICA
        console.log('SERIE: ', this.serieComprobante);
      } else if (this.tipoComprobante === 'factura') {
        this.serieComprobante = GENERAL_CONFIG.sedes[this.sede].caja1.factura; // FALTA QUE LA CAJA SEA DINAMICA
        console.log('SERIE: ', this.serieComprobante);
      } else if (this.tipoComprobante === 'n. venta') {
        this.serieComprobante = GENERAL_CONFIG.sedes[this.sede].caja1.notaVenta; // FALTA QUE LA CAJA SEA DINAMICA
        console.log('SERIE: ', this.serieComprobante);
      }
    } else {
      this.servGlobal.presentToast('Por favor vuelva a iniciar sesion y pruebe la sede de usuario');
    }
  }

  ngOnInit() {
    this.menuCtrl.enable(true);
    this.formPago.setControl('montoIngreso',
      new FormControl(this.importeTotal, [Validators.required, Validators.pattern(DECIMAL_REGEXP_PATTERN)])
    );
  }

  createFormPago(){
    return new FormGroup({
      montoIngreso: new FormControl(0, [Validators.required, Validators.pattern(DECIMAL_REGEXP_PATTERN)]),
      descuentoMonto: new FormControl('', [Validators.pattern(DECIMAL_REGEXP_PATTERN)]),
      descuentoPorcentaje: new FormControl('', [Validators.pattern(DECIMAL_REGEXP_PATTERN)])
    });
  }

  get montoIngreso() { return this.formPago.get('montoIngreso'); }
  get descuentoMonto() { return this.formPago.get('descuentoMonto'); }
  get descuentoPorcentaje() { return this.formPago.get('descuentoPorcentaje'); }

  resetFormPago() {
    this.formPago.reset();
  }

  realizarDescuentoMonto(){
    this.descuentoDeVentaPorcentaje = null;
    console.log('Realizar descuento');
    this.descuentoDeVentaMonto =  parseFloat(this.formPago.value.descuentoMonto);

    if (isNaN(this.descuentoDeVentaMonto)) {
      this.descuentoDeVentaMonto = 0;
    }
    this.importeDescuento = this.descuentoDeVentaMonto;
    this.importeTotal = this.importeNeto - this.importeDescuento;

    this.importeBase = this.importeTotal / 1.18;
    this.igvImporteBase = this.importeTotal - this.importeBase;

    // modificar el campo: montoEntrante
    this.ActualizarMontoEntrante(this.importeTotal);
    this.calcularVuelto();
  }

  realizarDescuentoPorcentaje(){
    this.descuentoDeVentaMonto = null;
    console.log('Realizar descuento %');
    this.descuentoDeVentaPorcentaje =  parseFloat(this.formPago.value.descuentoPorcentaje);

    if (isNaN(this.descuentoDeVentaPorcentaje)) {
      this.descuentoDeVentaPorcentaje = 0;
    }
    this.importeDescuento = (this.importeNeto * this.descuentoDeVentaPorcentaje / 100);

    this.importeTotal = this.importeNeto - this.importeDescuento;
    this.importeBase = this.importeTotal / 1.18;
    this.igvImporteBase = this.importeTotal - this.importeBase;

    this.ActualizarMontoEntrante(this.importeTotal);
    this.calcularVuelto();
  }

  ActualizarMontoEntrante(monto: number){
    console.log('%cMONTOOOOO', 'color:white; background-color:black', monto);
    this.formPago.setControl('montoIngreso',
    new FormControl(monto.toFixed(2), [Validators.required, Validators.pattern(DECIMAL_REGEXP_PATTERN)]));
  }

  calcularVuelto(){
    this.montoEntrante = parseFloat(this.formPago.value.montoIngreso);
    if (isNaN(this.montoEntrante)){
      this.montoEntrante = 0;
    }
    this.vuelto =  this.montoEntrante - redondeoDecimal(this.importeTotal, 2);
    this.vuelto = redondeoDecimal(this.vuelto, 2);
  }


  sumarAMontoEntrante(montoAdd: number){
    console.log(montoAdd);
    this.montoEntrante =  montoAdd;
    this.formPago.setControl('montoIngreso',
    new FormControl(this.montoEntrante, [Validators.required, Validators.pattern(DECIMAL_REGEXP_PATTERN)]));
    this.calcularVuelto();
  }

  ponerMontoExactoYCalularVuelto(){
    this.montoEntrante = this.importeTotal;
    this.formPago.setControl('montoIngreso',
    new FormControl(this.montoEntrante.toFixed(2), [Validators.required, Validators.pattern(DECIMAL_REGEXP_PATTERN)]));
    this.calcularVuelto();
  }

  cancelarVenta(){
    console.log('cancelar venta');
    this.confirmarVentaServ.resetService();
    this.resetFormPago();
    this.bolsa = false;
    this.porCobrar = false;
    this.canjeComprobante = false;
    this.motivoCanje= '';
    this.router.navigate([this.venta.paginaAnterior]);
  }

  SeleccionarComprobante(comprobante: string){
    console.log('comprobnte:', comprobante);
    this.tipoComprobante = comprobante;

    if (comprobante === 'factura'){
      if (this.venta.cliente.tipoDoc === 'dni') {
        this.servGlobal.presentToast('No puedes emitir comprobante a cliente sin RUC', {color: 'danger'});
        this.tipoComprobante = 'boleta';
      } else {
        this.comprobarSerieComprobante();
      }
    } else if (comprobante === 'boleta'){
      this.comprobarSerieComprobante();
    }else if (comprobante === 'n. venta'){
      this.comprobarSerieComprobante();
    }
  }

  cambiarPrecioUnitarioSiLoRequiere(listaItemsDeVenta: ItemDeVentaInterface[]): ItemDeVentaInterface[]{
    for (const itemdeventa of listaItemsDeVenta) {
      if ( itemdeventa.totalxprod !== itemdeventa.montoNeto){
        itemdeventa.precio = itemdeventa.totalxprod / itemdeventa.cantidad;
      }
    }
    return listaItemsDeVenta;
  }

  async generarPago(){
    if (this.importeTotal > 0) {
      this.generandoPago = true;
      await this.presentLoading('Generando Venta');
      this.venta.tipoComprobante = this.tipoComprobante;
      this.venta.serieComprobante = this.serieComprobante;
      this.venta.vendedor = this.storage.datosAdmi;
      this.venta.bolsa = this.bolsa;
      this.venta.porCobrar = this.porCobrar;
      this.venta.canjeComprobante = this.canjeComprobante;
      this.venta.motivoCanje = this.motivoCanje;
      this.venta.cantidadBolsa = this.cantidadBolsa;
      this.venta.tipoPago = this.tipoPago;
      this.venta.montoNeto = this.importeNeto;
      this.venta.descuentoVenta = this.importeDescuento;
      this.venta.totalPagarVenta = this.importeTotal;
      this.venta.igv = this.igvImporteBase;
      this.venta.montoBase = this.importeBase;
      this.venta.estadoVenta = 'registrado';
      this.venta.listaItemsDeVenta = this.cambiarPrecioUnitarioSiLoRequiere(this.venta.listaItemsDeVenta);
      this.venta.montoPagado = this.montoEntrante;
      this.venta.usuarioDespacho = this.usuarioDespacho;
      if (this.tipoComprobante !== 'n. venta') {
        console.log('FF', this.fechaEmision);
        // const fechaForm = this.fechaEmision.split('-').join('/') + ' ' + formatearDateTime('HH:MM:SS');
        const fechaE = new Date(formatearDateTime('YYYY-MM-DD HH:MM:SS', this.fechaEmision));
        console.log(fechaE);
        this.venta.fechaEmision = this.fechaEmision !== formatearDateTime('YYYY-MM-DD') ? fechaE : null;
        console.log(this.fechaEmision);
      }
      if (this.venta.extra && this.venta.extra.adelanto > 0) {
        this.venta.totalSinAdelanto = this.venta.totalPagarVenta - this.venta.extra.adelanto;
      }
      console.log('Se generó el pago');
      this.obtenerCorrelacionComprobante().then((numero: ContadorDeSerieInterface[]) => {
          this.venta.numeroComprobante = (numero[0].correlacion + 1).toString();
          const fecha = formatDate(new Date(), 'dd-MM-yyyy', 'en');
          this.generarQR(this.RUC +  '|'  + '03' +  '|' + this.serieComprobante +  '|' + this.venta.numeroComprobante +  '|' +
          this.venta.totalPagarVenta +  '|' + fecha +  '|' + this.venta.cliente.numDoc);
          this.dataApi.confirmarVenta(this.venta, this.storage.datosAdmi.sede).then(async data => {
            // !this.venta.extra || this.venta.extra.evento !== 'fiar' ||
            if (!this.venta.generado) {
              console.log('DECREMENTARA', this.venta);
              for (const itemVenta of this.venta.listaItemsDeVenta) {
                if (itemVenta.producto && (itemVenta.producto.tipo === 'bifocal' || itemVenta.producto.tipo === 'multifocal')) {
                  // NO SE DECREMENTA STOCK
                  console.log('NO DECREMENTA NADA');
                } else {
                  if (itemVenta.producto && (itemVenta.producto.tipo === 'monofocal')) {
                    // decrementar luna DISTINTO
                    console.log('DECREMENTARA DISTINTO');
                  } else {
                    if (itemVenta.producto.id) {
                      await this.dataApi.decrementarStockProducto(itemVenta.producto.id, this.storage.datosAdmi.sede, itemVenta.cantidad);
                    }
                  }
                }
              }
            }

            // DECREMENTAR STOCK DE LOS REGALOS
            if (this.venta.listaRegalo && this.venta.listaRegalo.length) {
              for (const item of this.venta.listaRegalo) {
                await this.dataApi.decrementarStockProducto(item.id, this.storage.datosAdmi.sede, item.cantidad);
                console.log('regalo decrementado: ', item);
              }
            }

            this.dataApi.actualizarCorrelacion(numero[0].id, this.storage.datosAdmi.sede, numero[0].correlacion + 1);
            if (this.venta.extra && this.venta.extra.adelanto > 0) {
              const ingresoEgreso = {
                monto: this.venta.extra.adelanto,
                detalles: 'Adelanto de ' + this.venta.cliente.nombre,
                tipo: 'egreso',
                idReservaFiado: this.venta.extra.id,
                dniVendedor: this.dniVendedor,
                idCajaChica: this.datosCaja.id,
                nombreVendedor: this.nombreVendedor,
                noMostrar: true,
              };
              this.dataApi.guardarIngresoEgreso(ingresoEgreso, this.sede).then(() => {
                this.servGlobal.presentToast('Adelanto guardado como egreso');
              });
            }
            if (this.venta.porCobrar) {
              const porCobrarDatos = {
                monto: this.venta.montoNeto,
                detalles: 'Cuenta pendiente de ' + this.venta.cliente.nombre.toUpperCase(),
                dniVendedor: this.dniVendedor,
                nombreVendedor: this.nombreVendedor,
                productos: this.venta.listaItemsDeVenta,
                cliente: {
                  id: this.venta.cliente.id,
                  nombre: this.venta.cliente.nombre,
                  dni: this.venta.cliente.numDoc,
                },
                fechaVenta: new Date(),
                pagado: false
              };
              this.dataApi.guardarPorCobrar(porCobrarDatos, this.sede).then(() => {
                this.servGlobal.presentToast('Cuenta por cobrar registrado');
              });
            }
            if (this.venta.dataConsulta && this.guardarHistorial) { //  && !this.canjeComprobante agregado el 16/08/2022
              await this.guardarHistorialClinico(this.venta.dataConsulta);
            }
            // for (const itemVenta of this.venta.listaItemsDeVenta) {
            //   this.dataApi.decrementarStockProducto(itemVenta.producto.id, this.storage.datosAdmi.sede, itemVenta.cantidad);
            // }
            // this.dataApi.actualizarCorrelacion(numero[0].id, this.storage.datosAdmi.sede, numero[0].correlacion + 1);
            this.resetFormPago();
            this.cantidadBolsa = 0;
            this.bolsa = false;
            this.porCobrar = false;
            this.canjeComprobante = false;
            this.motivoCanje='';
            this.tipoPago = 'efectivo';
            this.confirmarVentaServ.resetService();
            this.router.navigate([this.venta.paginaAnterior]);
            this.generarComprobante();
            // Actualizar RESERVA O FIADO COMO PAGADO
            if (this.venta.extra) {
              this.dataApi.actualizarPagoReservaFiado(this.sede, this.venta.extra.id, true).then(() => {
                this.servGlobal.presentToast('Se actualizo el estado', {position: 'middle'});
              });
            }
            console.log('guardado', data);
            this.loading.dismiss();
            this.servGlobal.presentToast('Venta exitosa', {color: 'success'});
          });
      }).catch(error => {
        this.servGlobal.presentToast('Ocurrió un error al obetener la correlacion: ' + error, {color: 'danger'});
      });
    } else {
      this.servGlobal.presentToast('El TOTAL tiene que ser mayor a s/. 0.00', {color: 'danger'});
    }
  }

  async presentLoading(mensaje: string) {
    this.loading = await this.loadingController.create({
      cssClass: 'my-custom-class',
      message: mensaje,
      duration: 10000
    });
    await this.loading.present();
  }

  changeBolsa() {
    console.log('bolsa', this.bolsa);
    if (this.bolsa === true) {
      this.cantidadBolsa = 1;
      this.servGlobal.presentToast('Bolsa agregada');
      this.importeTotal = this.importeTotal + this.ICBP_PER;
    } else {
      this.servGlobal.presentToast('Bolsa quitada');
      this.importeTotal = this.importeTotal - (this.ICBP_PER * this.cantidadBolsa);
      this.cantidadBolsa = 0;
    }
    this.ponerMontoExactoYCalularVuelto();
  }

  changePorCobrar() {
    console.log('PorCobrar ', this.porCobrar);
    if (this.porCobrar === true) {
      this.servGlobal.presentToast('Venta pendiente de cobro');
    }
  }

  seleccionTipoPago(tipo: string) {
    this.tipoPago = tipo;
    if (this.tipoPago === 'tarjeta' || this.tipoPago === 'yape') {
      this.ponerMontoExactoYCalularVuelto();
    }
    if(this.tipoPago === 'yape'){
      this.AbrirModalYapeQr();

    }
  }

  getImage() {
    const canvas = document.querySelector('canvas') as HTMLCanvasElement;
    const imageData = canvas.toDataURL('image/jpeg').toString();
    return imageData;
    }

  digitosFaltantes(caracter: string, num: number) {
    let final = '';
    for ( let i = 0; i < num; i++) {
      final = final + caracter;
    }
    return final;
  }

  // GUARDAR HISTORIA CLINICA
  guardarHistorialClinico(dataConsulta){
    // console.log(dataConsulta.cliente.numDoc);
    const datosIngresar = this.darFormatoHistorialClinico(dataConsulta);
    const dniPaciente = this.venta.cliente.numDoc;
    if (dniPaciente){
      this.dataApi.guardarHistorialClinico(dniPaciente, datosIngresar).then(res => {
        console.log('guardado correctamente historial');
        this.servGlobal.presentToast('Historial guardado correctamente', {color: 'success'});
      }).catch( () => this.servGlobal.presentToast('No se pudo guardar historialClinico', {color: 'danger'}));
    }else{
    }
  }

      // DAR FORMATO CONSULTA CLINICA
  darFormatoHistorialClinico(data){
    console.log('formateando historialClilnico', data);
    // tslint:disable-next-line:prefer-const //AGREGADO EL 09 DE OCTUBRE PORQUE SOLO HACIA EN RESERVAR
    let dataProductos = [];
    // tslint:disable-next-line:prefer-const
    let dataRegalos = [];
    if (this.venta.listaItemsDeVenta.length) {
      console.log(' entra a productos');
      for (const item of this.venta.listaItemsDeVenta) {
      console.log('formatea datos');
      const formato: ProductosHistorialCliente = {
        cantidad: item.cantidad ,
        medida: item.medida ,
        nombreProducto: item.producto.nombre ,
        tipoProducto: item.producto.tipo ? item.producto.tipo : 'sinTipo' ,
        subCategoriaProducto: item.producto.subCategoria ? item.producto.subCategoria : null ,
        totalxprod: item.totalxprod ,
        precio: item.precio ,
        regalo: item.producto.regalo ? item.producto.regalo : false,
      };
      dataProductos.push(formato);
      }
      for (const item of this.venta.listaRegalo) {
        console.log('formatea regalos', item);
        const formato2: ProductosHistorialCliente = {
        cantidad: item.cantidad ,
        medida: item.medida ,
        nombreProducto: item.nombre ,
        tipoProducto: item.tipo ? item.tipo : 'sinTipo' ,
        subCategoriaProducto: item.subCategoria ? item.subCategoria : null ,
        totalxprod: 0,
        precio: item.precio ,
        regalo: true,
        };
        dataRegalos.push(formato2);
      }
        }
    return  {
      dniCliente: this.venta.cliente.numDoc,
      nombreCliente: this.venta.cliente.nombre,
      fechaAtencion: new Date(),
      dniVendedor: this.storage.datosAdmi.dni,
      nombreVendedor: this.storage.datosAdmi.nombre,
      nombreDespacho:  (this.usuarioDespacho && this.usuarioDespacho.nombres) ? (this.usuarioDespacho.nombres.split(' ', 1).join()) : '.... ',
      fechaEntrega: new Date(),
      productos: dataProductos,
      listaRegalo: dataRegalos,
      dataConsulta: data,
      montoNeto: this.venta.montoNeto?this.venta.montoNeto:0,
      tipoPago: this.tipoPago,

      canjeComprobante: this.canjeComprobante,
      motivoCanje: this.canjeComprobante?this.motivoCanje:null
    };
 }

  generarComprobante() {
    const qr = this.getImage();
    console.log(qr);
    console.log(this.tipoComprobante);
    switch (this.tipoComprobante) {
      case 'boleta': {
        let index = 41;
        const doc = new jsPDF( 'p', 'mm', [45, index  + (this.venta.listaItemsDeVenta.length * 7) + 7 + 30 + 12]);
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
        doc.text(this.venta.serieComprobante + '-' + this.digitosFaltantes('0', (8 - this.venta.numeroComprobante.length)) + this.venta.numeroComprobante, 22.5, 27, {align: 'center'});
        doc.text(this.venta.cliente.tipoDoc.toUpperCase() + ': ' + this.venta.cliente.numDoc , 22.5, 31, {align: 'center'});
        doc.text( 'Cliente: ', 22.5, 33, {align: 'center'});
        if (this.venta.cliente.nombre.length  >= 40){
          const prue = this.venta.cliente.nombre.split(' ');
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
          doc.text(this.convertirMayuscula(primero), 22.5, 35, {align: 'center'});
          doc.text(this.convertirMayuscula(restante), 22.5, 37, {align: 'center'});
          console.log('1' + primero, '2' + restante);
          }else {
          doc.text((this.convertirMayuscula(this.venta.cliente.nombre)), 22.5, 35, {align: 'center'});
          }
        // tslint:disable-next-line:max-line-length
        doc.text('Fecha: ' + (this.venta.fechaEmision ? formatearDateTime('DD/MM/YYYY', this.venta.fechaEmision) : formatDate(new Date(), 'dd/MM/yyyy', 'en')) + '  ' + 'Hora: ' + formatDate(new Date(), 'HH:mm aa', 'en'), 22.5, 39, {align: 'center'});
        doc.setFontSize(5);

        for (const c of this.venta.listaItemsDeVenta) {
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
          doc.text( c.cantidad.toFixed(2) + '    ' + c.medida + '      ' + c.precio.toFixed(2), 2, index + 3, {align: 'justify'});
          doc.text((c.totalxprod).toFixed(2), 43, index + 3, {align: 'right'} );

          doc.text( '__________________________________________', 22.5, index +  3, {align: 'center'});
          index = index + 3;
        }
        doc.text('SubTotal: S/ ', 35, index + 3, {align: 'right'});
        doc.text(this.venta.montoBase.toFixed(2), 43, index + 3, {align: 'right'});
        doc.text('Descuento: S/ ', 35, index + 5, {align: 'right'});
        doc.text(this.venta.descuentoVenta.toFixed(2), 43, index + 5, {align: 'right'});
        doc.text('I.G.V.: S/ ', 35, index + 7, {align: 'right'});
        doc.text(this.venta.igv ? this.venta.igv.toFixed(2) : '0.00', 43, index + 7, {align: 'right'});
        index = index + 6;
        doc.text(`ICBP(${this.ICBP_PER.toFixed(2)}): S/`, 35, index + 3, {align: 'right'});
        doc.text((this.venta.cantidadBolsa * this.ICBP_PER).toFixed(2), 43, index + 3, {align: 'right'});
        doc.text('Importe Total: S/ ', 35, index + 5, {align: 'right'});
        doc.text(this.venta.totalPagarVenta.toFixed(2), 43, index + 5, {align: 'right'});
        doc.text('Vuelto: S/ ', 35, index + 7, {align: 'right'});
        doc.text(this.vuelto.toFixed(2), 43, index + 7, {align: 'right'});
        doc.setFontSize(3.5);
        doc.text(MontoALetras(this.venta.totalPagarVenta), 2, index + 9, {align: 'left'});
        doc.setFontSize(4);
        doc.text('Vendedor: ' + this.convertirMayuscula(this.venta.vendedor.nombre), 2, index + 11, {align: 'left'});
        doc.text('Forma de Pago: ' + this.convertirMayuscula(this.venta.tipoPago) , 2, index + 13, {align: 'left'});
        doc.addImage(qr, 'JPEG', 15, index + 14, 15, 15);
        index = index + 30;
        doc.setFontSize(4);
        // tslint:disable-next-line:max-line-length
        doc.text('Representación impresa del comprobante de pago\r de Venta Electrónica, esta puede ser consultada en\r' + this.urlFacturacion + ' /buscar\r Pasado los 30 días, no hay lugar a reclamos\rNO ACEPTAMOS DEVOLUCIONES', 22.5, index + 3, {align: 'center'});
        doc.text('GRACIAS POR SU COMPRA', 22.5, index + 12, {align: 'center'});
        doc.autoPrint();
        // window.open(doc.output('bloburl').toString(), '_blank');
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
        // tslint:disable-next-line:no-shadowed-variable
        let index = 0;
        let numerador = 12;
        // tslint:disable-next-line:no-shadowed-variable
        const doc = new jsPDF( 'p', 'mm', [45, 47  + (this.venta.listaItemsDeVenta.length * 7) + 19 + 25 + 12]);
        doc.addImage(this.LogoEmpresa, 'JPEG', 11, 1, 22, 8);
        doc.setFont('helvetica');
        doc.setFontSize(5.4);
        doc.text(this.nombreEmpresa, 22.5, numerador, {align: 'center'});
        // COMPROBAR DATOS DE LA EMPRESA POR SEDE
        doc.text(GENERAL_CONFIG.sedes[this.sede].direccion.direccionCorta, 22.5, numerador + 2, {align: 'center'});
        doc.setFontSize(6);
        doc.text(GENERAL_CONFIG.sedes[this.sede].direccion.referencia, 22.5, numerador + 4, {align: 'center'});
        doc.text('Telefono: ' + GENERAL_CONFIG.sedes[this.sede].telefono, 22.5, numerador + 7, {align: 'center'});
        doc.text('Ruc: ' + this.RUC, 22.5, numerador + 9, {align: 'center'});
        doc.text('Factura de Venta electrónica', 22.5, numerador + 13, {align: 'center'});
        // tslint:disable-next-line:max-line-length
        doc.text(this.venta.serieComprobante + '-' + this.digitosFaltantes('0', (8 - this.venta.numeroComprobante.length)) + this.venta.numeroComprobante, 22.5, numerador + 15, {align: 'center'});
        // tslint:disable-next-line:max-line-length
        doc.text(this.convertirMayuscula(this.venta.cliente.tipoDoc) + ': ' + this.venta.cliente.numDoc , 2, numerador + 19, {align: 'left'});
        doc.text('Cliente:', 2, numerador + 21, {align: 'left'});
        numerador = numerador + 21;
        if (this.venta.cliente.nombre.length  >= 40){
          const prue = this.venta.cliente.nombre.split(' ');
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
          doc.text((this.convertirMayuscula(this.venta.cliente.nombre)), 2, numerador + 2, {align: 'left'});
          numerador = numerador + 2;
          }
        if (this.venta.cliente.direccion && this.venta.cliente.direccion.length  >= 40){
          const prue = this.venta.cliente.direccion.split(' ');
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
          }else if (this.venta.cliente.direccion) {
            doc.text('Direccion:', 2, numerador + 2, {align: 'left'});
            doc.text((this.convertirMayuscula(this.venta.cliente.direccion)), 2, numerador + 4, {align: 'left'});
            numerador = numerador + 4;
          }
        // tslint:disable-next-line:max-line-length
        doc.text('Fecha: ' + (this.venta.fechaEmision ? formatearDateTime('DD/MM/YYYY', this.venta.fechaEmision) : formatDate(new Date(), 'dd/MM/yyyy', 'en')) + '  ' + 'Hora: ' + formatDate(new Date(), 'HH:mm aa', 'en'), 22.5, numerador + 3, {align: 'center'});
        doc.setFontSize(5);
        index = numerador + 5;

        for (const c of this.venta.listaItemsDeVenta) {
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
          doc.text( c.cantidad.toFixed(2) + '    ' + c.medida + '      ' + c.precio.toFixed(2), 2, index + 3, {align: 'justify'});
          doc.text((c.totalxprod).toFixed(2), 43, index + 3, {align: 'right'} );

          doc.text( '__________________________________________', 22.5, index +  3, {align: 'center'});
          index = index + 3;
        }
        doc.text('OP. GRAVADAS:', 2, index + 3, {align: 'left'});
        doc.text( (this.venta.totalPagarVenta / 1.18).toFixed(2), 43, index + 3, {align: 'right'});
        doc.text('OP. INAFECTA:', 2, index + 5, {align: 'left'});
        doc.text( (0).toFixed(2), 43, index + 5, {align: 'right'});
        doc.text('OP. EXONERADA:', 2, index + 7, {align: 'left'});
        doc.text( (0).toFixed(2), 43, index + 7, {align: 'right'});
        doc.text('OP. GRATUITA', 2, index + 9, {align: 'left'});
        doc.text( (0).toFixed(2), 43, index + 9, {align: 'right'});
        doc.text('OP. EXPORTACIÓN', 2, index + 11, {align: 'left'});
        doc.text( (0).toFixed(2), 43, index + 11, {align: 'right'});
        doc.text('DESCUENTO', 2, index + 13, {align: 'left'});
        doc.text( (this.venta.descuentoVenta).toFixed(2), 43, index + 13, {align: 'right'});
        doc.text('I.G.V. (18%)', 2, index + 15, {align: 'left'});
        doc.text( (this.calcularIGVincluido(this.venta.totalPagarVenta)).toFixed(2), 43, index + 15, {align: 'right'});
        doc.text(`ICBP(${this.ICBP_PER.toFixed(2)}): S/`, 2, index + 17, {align: 'left'});
        doc.text( (this.venta.cantidadBolsa * this.ICBP_PER).toFixed(2), 43, index + 17, {align: 'right'});
        doc.text('I.S.C.', 2, index + 19, {align: 'left'});
        doc.text( (0).toFixed(2), 43, index + 19, {align: 'right'});
        doc.text( '__________________________________________', 22.5, index + 19, {align: 'center'});

        index = index + 19;
        doc.text('TOTAL IMPORTE:', 2, index + 3, {align: 'left'});
        doc.text('s/ ' + this.venta.totalPagarVenta.toFixed(2), 43, index + 3, {align: 'right'});
        doc.setFontSize(3);
        doc.text(MontoALetras(this.venta.totalPagarVenta), 2, index + 5, {align: 'left'});
        doc.setFontSize(4);
        doc.text('Vendedor: ' + this.convertirMayuscula(this.venta.vendedor.nombre), 2, index + 7, {align: 'left'});
        doc.text('Forma de Pago: ' + this.convertirMayuscula(this.venta.tipoPago) , 2, index + 9, {align: 'left'});


        doc.addImage(qr, 'JPEG', 15, index + 10, 15, 15);
        index = index + 25;
        doc.setFontSize(4);
        // tslint:disable-next-line:max-line-length
        doc.text('Representación impresa del comprobante de pago\r de Factura Electrónica, esta puede ser consultada en\r ' + this.urlFacturacion + ' /buscar\rPasado los 30 días, no hay lugar a reclamos \rNO ACEPTAMOS DEVOLUCIONES', 22.5, index + 3, {align: 'center'});
        doc.text('GRACIAS POR SU COMPRA', 22.5, index + 12, {align: 'center'});
        doc.autoPrint();
        // window.open(doc.output('bloburl').toString(), '_blank');
        // IMPRIME EN LA MISMA PAGINA
        const hiddFrame = document.createElement('iframe');
        hiddFrame.style.position = 'fixed';
        // "visibility: hidden" would trigger safety rules in some browsers like safari，
        // in which the iframe display in a pretty small size instead of hidden.
        // here is some little hack ~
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
        let index = 41;
        // tslint:disable-next-line:no-shadowed-variable
        const doc = new jsPDF( 'p', 'mm', [45, index  + (this.venta.listaItemsDeVenta.length * 7) + 9 + 20 + 12]);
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
        doc.text(this.venta.serieComprobante + '-' + this.digitosFaltantes('0', (8 - this.venta.numeroComprobante.length)) + this.venta.numeroComprobante, 22.5, 27, {align: 'center'});
        doc.text(this.venta.cliente.tipoDoc.toUpperCase() + ': ' + this.venta.cliente.numDoc , 22.5, 31, {align: 'center'});
        doc.text( 'Cliente:', 22.5, 33, {align: 'center'});
        if (this.venta.cliente.nombre.length  >= 40){
          const prue = this.venta.cliente.nombre.split(' ');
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
          doc.text(this.convertirMayuscula(primero), 22.5, 35, {align: 'center'});
          doc.text(this.convertirMayuscula(restante), 22.5, 37, {align: 'center'});
          console.log('1' + primero, '2' + restante);
          }else {
          doc.text((this.convertirMayuscula(this.venta.cliente.nombre)), 22.5, 35, {align: 'center'});
          }
        // tslint:disable-next-line:max-line-length
        doc.text('Fecha: ' + formatDate(new Date(), 'dd/MM/yyyy', 'en') + '  ' + 'Hora: ' + formatDate(new Date(), 'HH:mm aa', 'en'), 22.5, 39, {align: 'center'});
        doc.setFontSize(5);

        for (const c of this.venta.listaItemsDeVenta) {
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
          doc.text( c.cantidad.toFixed(2) + '    ' + c.medida + '      ' + c.precio.toFixed(2), 2, index + 3, {align: 'justify'});
          doc.text((c.totalxprod).toFixed(2), 43, index + 3, {align: 'right'} );

          doc.text( '__________________________________________', 22.5, index +  3, {align: 'center'});
          index = index + 3;
        }
        if (this.venta.bolsa) {
          console.log(this.venta.bolsa, this.venta.cantidadBolsa);
          doc.text('BOLSA PLASTICA ', 2, index + 3);
          // tslint:disable-next-line:max-line-length
          doc.text( this.venta.cantidadBolsa.toFixed(2) + '    ' + 'Unidad' + '      ' + (this.ICBP_PER).toFixed(2), 2, index + 5, {align: 'justify'});
          doc.text((this.venta.cantidadBolsa * this.ICBP_PER).toFixed(2), 43, index + 5, {align: 'right'} );
          doc.text( '__________________________________________', 22.5, index +  5, {align: 'center'});
          index = index + 5;

        }
        if (this.venta.descuentoVenta > 0) {
          doc.text('SubTotal: S/ ', 35, index + 3, {align: 'right'});
          doc.text((this.venta.montoNeto + (this.venta.cantidadBolsa * this.ICBP_PER)).toFixed(2), 43, index + 3, {align: 'right'});
          doc.text('Descuento: S/ ', 35, index + 5, {align: 'right'});
          doc.text(this.venta.descuentoVenta.toFixed(2), 43, index + 5, {align: 'right'});
          index = index + 4;
        }
        doc.text('Importe Total: S/ ', 35, index + 3, {align: 'right'});
        doc.text(this.venta.totalPagarVenta.toFixed(2), 43, index + 3, {align: 'right'});
        if (this.vuelto > 0) {
          doc.text('Vuelto: S/ ', 35, index + 5, {align: 'right'});
          doc.text(this.vuelto.toFixed(2), 43, index + 5, {align: 'right'});
        }
        doc.setFontSize(3.5);
        doc.text(MontoALetras(this.venta.totalPagarVenta), 2, index + 7, {align: 'left'});
        doc.setFontSize(4);
        doc.text('Vendedor: ' + this.convertirMayuscula(this.venta.vendedor.nombre), 2, index + 9, {align: 'left'});
        doc.text('Forma de Pago: ' + this.convertirMayuscula(this.venta.tipoPago) , 2, index + 11, {align: 'left'});

        doc.setFontSize(5);
        doc.text('GRACIAS POR SU PREFERENCIA', 22.5, index + 15, {align: 'center'}); // 13
        doc.text('DOCUMENTO NO VALIDO PARA SUNAT', 22.5, index + 17, {align: 'center'});
        doc.text('RECLAME SU COMPROBANTE', 22.5, index + 19, {align: 'center'});
        doc.text('VERIFIQUE SU COMPRA \r NO SE ACEPTAN DEVOLUCIONES', 22.5, index + 21, {align: 'center'});
        doc.text( '__________________________________________', 22.5, index + 24, {align: 'center'});
        index = index + 22;
        // doc.text('EL VETERINARIO TE RECUERDA:', 2, index + 3, {align: 'left'});
        // doc.text('-Desparasitar a tu mascota cada 2 meses', 2, index + 6, {align: 'left'});
        // doc.text('-Completar todas sus vacunas', 2, index + 8, {align: 'left'});
        // doc.text('-Cuida el aseo e higiene de tu engreido', 2, index + 10, {align: 'left'});

        doc.autoPrint();
        // window.open(doc.output('bloburl').toString(), '_blank');
        // IMPRIME EN LA MISMA PAGINA
        const hiddFrame = document.createElement('iframe');
        hiddFrame.style.position = 'fixed';
        // "visibility: hidden" would trigger safety rules in some browsers like safari，
        // in which the iframe display in a pretty small size instead of hidden.
        // here is some little hack ~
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

  generarQR(value: string) {
    this.valueQR = value;
  }

  finalizarNotaVenta() {
    this.tipoComprobante = 'n. venta';
    this.comprobarSerieComprobante();
    this.generarPago();
  }

  obtenerCorrelacionComprobante() {
    const promesa = new Promise((resolve, reject) => {
      this.dataApi.obtenerCorrelacionComprobante(this.serieComprobante, this.storage.datosAdmi.sede).subscribe(datos => {
        if (datos.length > 0) {
          resolve(datos);
        } else {
          reject(datos);
        }
      });
    });
    return promesa;
  }

  agregarBolsa() {
    this.cantidadBolsa++;
    this.importeTotal = this.importeTotal + this.ICBP_PER;
    this.ponerMontoExactoYCalularVuelto();
  }

  quitarBolsa() {
    if (this.cantidadBolsa > 1) {
      this.cantidadBolsa--;
      this.importeTotal = this.importeTotal - this.ICBP_PER;
    } else {
      this.servGlobal.presentToast('Minimo 0');
      this.bolsa = false;
    }
    this.ponerMontoExactoYCalularVuelto();
  }

  calcularPrecioTotalItemProducto(itemDeVenta: ItemDeVentaInterface){
    return itemDeVenta.totalxprod;
  }

  // IMPRIMIR TICKET DE RESERVA
  imprimirTicketReserva(){
    const datosIngresar = this.darFormatoImprimirTicket(this.venta);
    console.log('DATOS A IMPRIMIRRRR', datosIngresar);
    this.comprobanteSrv.TiketNotaPedido(datosIngresar, this.sede);
  }

  // DAR FORMATO CONSULTA CLINICA
  darFormatoImprimirTicket(data){
    // tslint:disable-next-line:prefer-const
    let dataProductos = [];
    // tslint:disable-next-line:prefer-const
    let dataRegalos = [];
    for (const item of this.venta.listaItemsDeVenta) {
      console.log('formatea datos');
      const formato: ProductosHistorialCliente = {
        cantidad: item.cantidad ,
        medida: item.medida,
        nombreProducto: item.producto.nombre ,
        tipoProducto: item.producto.tipo ? item.producto.tipo : 'sinTipo' ,
        subCategoriaProducto: item.producto.subCategoria ? item.producto.subCategoria : null ,
        totalxprod: item.totalxprod ,
        precio: item.precio ,
        regalo: item.producto.regalo ? item.producto.regalo : false,
      };
      dataProductos.push(formato);
    }
    for (const item of data.listaRegalo) {
      console.log('formatea regalos', item);
      const formato2: ProductosHistorialCliente = {
      cantidad: item.cantidad ,
      medida: item.medida ,
      nombreProducto: item.nombre ,
      tipoProducto: item.tipo ? item.tipo : 'sinTipo' ,
      subCategoriaProducto: item.subCategoria ? item.subCategoria : null ,
      totalxprod: 0 ,
      precio: item.precio ,
      regalo: true,
      };
      dataRegalos.push(formato2);
}
    console.log('formateando historialClilnico', data);
    const aux: any = {
      dniCliente: this.venta.cliente.numDoc,
      nombreCliente: this.venta.cliente.nombre,
      celularCliente: data.cliente.celular,
      fechaAtencion: new Date(),
      dniVendedor: this.storage.datosAdmi.dni,
      nombreVendedor: this.storage.datosAdmi.nombre,
      dataConsulta: data.dataConsulta,
      montoNeto: data.montoNeto,
      productos: dataProductos,
      adelanto: this.venta.montoNeto || 0,
      listaRegalo: dataRegalos,
      tipoPago: this.tipoPago? this.tipoPago : ' ',
      nombreDespacho: (this.usuarioDespacho && this.usuarioDespacho.nombres) ? this.usuarioDespacho.nombres.split(' ', 1) : '....'

    };
    console.log('AUX', aux);
    return aux;
 }
  async AbrirModalYapeQr(){
      const modal =  await this.modalController.create({
        component: VerQrYapePage,
        });
      return await modal.present();
    }
}
