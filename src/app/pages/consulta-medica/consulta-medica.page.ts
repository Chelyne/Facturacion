import { Component, OnInit } from '@angular/core';
import { MenuController, PopoverController, ModalController, AlertController } from '@ionic/angular';
import { ItemDeVentaInterface } from 'src/app/models/venta/item-de-venta';
import { VentaInterface } from 'src/app/models/venta/venta';
import { PoppoverClientesComponent } from '../../components/poppover-clientes/poppover-clientes.component';
import { ModalProductosPage } from '../../modals/modal-productos/modal-productos.page';
import { VariantesInterface, ProductoInterface } from 'src/app/models/ProductoInterface';
import { PopoverVariantesComponent } from 'src/app/components/popover-variantes/popover-variantes.component';
import { StorageService } from 'src/app/services/storage.service';
import { GlobalService } from 'src/app/global/global.service';
import { DataBaseService } from 'src/app/services/data-base.service';
import { ConfirmarVentaService } from 'src/app/services/confirmar-venta.service';
import { CajaChicaInterface } from 'src/app/models/CajaChica';
import { ModalIngresosEgresosPage } from '../../modals/modal-ingresos-egresos/modal-ingresos-egresos.page';
import { ModalVentasPage } from 'src/app/modals/modal-ventas/modal-ventas.page';
import { AgregarEditarClientePage } from '../../modals/agregar-editar-cliente/agregar-editar-cliente.page';
import { ModalAgregarProductoPage } from 'src/app/modals/modal-agregar-producto/modal-agregar-producto.page';
import { formatearDateTime } from 'src/app/global/funciones-globales';
import { Router } from '@angular/router';
import { BoletasFacturasService } from '../../services/boletas-facturas.service';
import { ModalVerDetalleHistorialPage } from '../../modals/modal-ver-detalle-historial/modal-ver-detalle-historial.page';
import { HistorialClienteInterface, ProductosHistorialCliente } from '../../models/historialCliente';
import { GENERAL_CONFIG } from 'src/config/generalConfig';
import { ModalAgregarTipoLunaPage } from 'src/app/modals/modal-agregar-tipo-luna/modal-agregar-tipo-luna.page';
import { NumberOnlyValidation } from 'src/app/global/validadores';
import { VerQrYapePage } from 'src/app/modals/ver-qr-yape/ver-qr-yape.page';

@Component({
  selector: 'app-consulta-medica',
  templateUrl: './consulta-medica.page.html',
  styleUrls: ['./consulta-medica.page.scss'],
})
export class ConsultaMedicaPage implements OnInit {
  sede = this.storage.datosAdmi.sede.toLocaleLowerCase();
  dniVendedor = this.storage.datosAdmi.dni;
  nombreVendedor = this.storage.datosAdmi.nombre;
  numberOnlyValidation = NumberOnlyValidation;
  rolDatosAdmi = this.storage.datosAdmi.rol.toLocaleLowerCase();

  cliente;

  // ADD NUEVO CLIENTE INGRESO EGRESO
  dataModal = {
    evento: '',
  };

  // Ventas
  listaDeVentas: VentaInterface[] = [];
  venta: VentaInterface;
  importeTotalPagar = 0; // estaba sin definir


  // ObjetoVentas o ItemsDeVenta
  // listaItemsDeVenta:ItemDeVentaInterface[] = [];
  listaItemsDeVenta: ItemDeVentaInterface[] = [];

  // Productos
  listaDeProductos: ProductoInterface[];
  productoItem: ProductoInterface;
  cajaChica = false;

  tipo = 'monofocal';
  nombreMontura: string;

  datosCaja: CajaChicaInterface;

  esfNegativo: any[];
  esfPositivo: any[];
  esfericoGeneral: any [];
  cilNegativo: any[];

  // Datos medida de vista
  luna;
  lunaCargada = false;
  listaLuna ;
  // dataLunaSelect: any;

  esferaOD = '0.00';
  cilindroOD = '0.00';
  ejeOD: string;
  dipOD: string;

  esferaOI = '0.00';
  cilindroOI = '0.00';
  ejeOI: string;
  dipOI: string;

  add = '0.00';
  listaAdd: any[];

  fechaEntrega: string;
  fechaProximaCita: string;
  fechaEntregaMinimo = formatearDateTime('YYYY-MM-DD');

  aCuenta = 0;
  seReserva = true;

  bloqueado = false;
  mensajeSaldo: string;

  listaRegalo = [];
  tipoPago = 'efectivo';
  citaProxima = '3 meses'

  usuarioDespacho: any;
  celularCliente;
  cambiarEliminarLuna= false;
  constructor(
    private menuCtrl: MenuController,
    private popoverController: PopoverController,
    private modalController: ModalController,
    public storage: StorageService,
    private servGlobal: GlobalService,
    private dataApi: DataBaseService,
    private confirmarVentaServ: ConfirmarVentaService,
    private router: Router,
    private comprobanteSrv: BoletasFacturasService,
    private alertController: AlertController

    ) {
    this.menuCtrl.enable(true);
    this.esfNegativo = this.generarIntervaloNegativo(0, -24, 0.25).reverse();
    this.esfPositivo = this.generarIntervaloPositivo(0.25, 8, 0.25);
    this.esfericoGeneral = this.esfPositivo.reverse().concat(this.esfNegativo.reverse());
    this.cilNegativo = this.generarIntervaloNegativo(0, -8, 0.25);
    this.listaAdd = this.generarIntervaloPositivo(0, 6, 0.25);
    //asignando la fecha de proxima cita por defecto
    var e1 = new Date()
    e1.setMonth(e1.getMonth() + 3);
    this.fechaProximaCita = formatearDateTime('YYYY-MM-DDTHH:mm',e1 );
    console.log(this.fechaProximaCita);
  }

  ngOnInit() {
    this.ObtenerListaLunaTipo('monofocal');
  }

  ionViewWillEnter() {
    if (this.confirmarVentaServ.getEsCancelado()){
      this.listaItemsDeVenta = [];
      this.confirmarVentaServ.setVenta({});
      this.confirmarVentaServ.setEsCancelado(false);
      this.calcularTotalaPagar();
      this.cliente = '';
      this.desbloquearReset();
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
              console.log('tenemos: ', data.dni);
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
                  this.irPagar();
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

  generarIntervaloPositivo(desde: number, hasta: number, intervalo: number) {
    const newArray = [];
    let contador = 0;
    for (let index = desde; index <= hasta; index = index + intervalo) {
      const element = index;
      newArray[contador] =   ((index > 0) ? '+' : '') + element.toFixed(2);
      contador++;
    }
    return newArray;
  }

  generarIntervaloNegativo(desde: number, hasta: number, intervalo: number) {
    const newArray = [];
    let contador = 0;
    for (let index = desde; index >= hasta; index = index - intervalo) {
      const element = index;
      newArray[contador] = element.toFixed(2);
      contador++;
    }
    return newArray;
  }

  changeTipo(newTipo: string) {
    this.cambiarEliminarLuna= false;
    console.log('ver tacho', this.cambiarEliminarLuna)
    this.cambiarLunaCargada();
    this.tipo = newTipo;
    this.luna = null;
    // // this.listaLuna = GENERAL_CONFIG.lunas[newTipo];
    this.ObtenerListaLunaTipo(newTipo);
    console.log(this.listaLuna);
  }
  ObtenerListaLunaTipo(newTipo: string){
    console.log('consultando...');
    this.dataApi.obtenerListaTipoLuna(this.sede, newTipo).then(res => {
      this.listaLuna = res;
    }).catch(err => console.log(err));
  }

  async presentModalAgregarTipoLunas() {
    const modal = await this.modalController.create({
      component: ModalAgregarTipoLunaPage,
      cssClass: 'modal-fullscreen',
      mode: 'ios'
    });
    await modal.present();

    // const { data } = await modal.onWillDismiss();
    // if (data && data.data) {
    //   console.log('DATA: ', data);
    //   this.nombreMontura = data.data.nombre;
    //   this.AgregarItemDeVenta(data.data);
    // }
  }
  async presentModalProductos() {
    const modal = await this.modalController.create({
      component: ModalProductosPage,
      cssClass: 'modal-fullscreen',
      mode: 'ios'
    });
    await modal.present();

    const { data } = await modal.onWillDismiss();
    if (data && data.data) {
      console.log('DATA: ', data);
      if(data.data.cantStock <=0){
        console.log('no se puede agregar un producto que no tiene stock'); 
        this.servGlobal.presentToast('No Hay stock, escoja otro producto', {color: 'danger', position: 'bottom'});
      }else {
        this.nombreMontura = data.data.nombre;
        this.AgregarItemDeVenta(data.data);
      }

      
    }
  }

  async modalRegalo() {
    const modal = await this.modalController.create({
      component: ModalProductosPage,
      cssClass: 'modal-fullscreen',
      mode: 'ios',
      componentProps: {
        categoriaSelect: 'accesorios'
      }
    });
    await modal.present();

    const { data } = await modal.onWillDismiss();
    if (data && data.data) {
      data.data.regalo = true;
      this.listaRegalo.push(data.data);
      console.log('DATA: ', data, this.listaRegalo);
      // this.AgregarItemDeVenta(data.data);
    }
  }

  generarIdProducto() {
    console.log('random')
    return (Math.floor((Math.random() * 999999) + 1)).toString();
  }

  async AbrirModalYapeQr(){
      const modal =  await this.modalController.create({
        component: VerQrYapePage,
        });
      return await modal.present();
    }

  async AgregarItemDeVenta(productoSelect: ProductoInterface){
    if (!productoSelect.id) {
      productoSelect.id = this.generarIdProducto();
    }
    try {
      let varianteSelected: VariantesInterface;
      let idProdItem: string = productoSelect.id;

      if (productoSelect.variantes && productoSelect.variantes.length) {
        const data = await this.presentPopoverVariantes(productoSelect);
        if (data.variante){
          varianteSelected = data.variante;
          console.log('%c⧭', 'color: #bfffc8', varianteSelected);
          idProdItem = `${productoSelect.id}-${varianteSelected.medida}`;
          console.log('%c%s', 'color: #731d6d', idProdItem);
        } else {
          return;
        }
      } else {
        /** variante por defecto */
        varianteSelected = {
          medida: productoSelect.medida,
          factor: 1,
          precio: parseFloat(`${productoSelect.precio}`) || 0
        };
      }

      let producExist = false;

      if (this.listaItemsDeVenta.length) {
        console.log('%c⧭', 'color: #997326', this.listaItemsDeVenta);
        for (const item of this.listaItemsDeVenta) {

          console.log('%c%s', 'color: #1d3f73', idProdItem, item.idProducto, Boolean(idProdItem === item.idProducto));
          if (idProdItem === item.idProducto){
              producExist = true;
              item.cantidad += 1;
              item.totalxprod = item.cantidad * varianteSelected.precio;
              break;
          }
        }
      }

      if (!producExist){
        const productoCreado = this.CrearItemDeVenta(productoSelect, varianteSelected);
        if (productoCreado){
          this.listaItemsDeVenta.unshift(productoCreado);
        }
      }

      this.calcularTotalaPagar();
      this.servGlobal.presentToast('Agregado a lista de venta', {icon: 'cart-outline', duracion: 500, position: 'top'});


    } catch (error) {
      console.log('%cOCURRIO UN ERROR', 'color:white;background-color:red' , error);
      this.servGlobal.presentToast(error, {color: 'danger'});
    }
  }

  calcularTotalaPagar(){
    let totalxpagar = 0;

    for (const item of this.listaItemsDeVenta) {
      totalxpagar += item.totalxprod;
    }
    // console.log(totalxpagar);

    this.importeTotalPagar = totalxpagar;
  }

  CrearItemDeVenta(itemProducto: ProductoInterface, variante: VariantesInterface): ItemDeVentaInterface{
    // if (!itemProducto.precio) {
    //   itemProducto.precio = 0;
    // }

    const TryToconvertNumber = (numero: any) => {
      if (typeof(numero) === 'number'){
        return numero;
      }
      const num = parseFloat(`${numero}`);
      return num;
    };

    variante.factor = TryToconvertNumber(variante.factor);
    if (isNaN(variante.factor)){
      throw String('El factor es una cadena, Edite el producto');
    }

    variante.precio = TryToconvertNumber(variante.precio);
    if (isNaN(variante.precio)){
      throw String('El precio es una cadena, Edite el producto');
    }

    const itemDeventa: ItemDeVentaInterface =  {
      producto: itemProducto,
      cantidad: 1,
      precio: variante.precio,
      factor: variante.factor,
      medida: variante.medida,
      montoNeto: variante.precio,
      descuentoProducto: 0,
      porcentajeDescuento: 0,
      totalxprod: variante.precio /** ya que descuento es */
    };

    if (itemProducto.variantes && itemProducto.variantes.length){
      // itemDeventa.idProducto = itemProducto.id;
      itemDeventa.idProducto = `${itemProducto.id}-${variante.medida}`;
    } else {
      itemDeventa.idProducto = `${itemProducto.id}`;
    }
    // itemDeventa.idProducto = `${itemProducto.id}-${variante.medida}`;


    console.log('%c⧭', 'color: #cc0088', itemDeventa);

    return itemDeventa;
  }

  CrearItemDeVentas(): VentaInterface{
    return {
      paginaAnterior: 'consulta-medica',
      cliente: this.cliente,
      listaItemsDeVenta: this.listaItemsDeVenta,
      idVenta: this.CrearVentaId(),
      montoNeto: this.importeTotalPagar,
      idCajaChica: this.datosCaja.id,
      vendedor: {
        id: this.storage.datosAdmi.id
      },
      listaRegalo: this.listaRegalo.length ? this.listaRegalo : [],
      dataConsulta: {
        tipo: this.tipo,
        luna: this.luna,
        montura: this.nombreMontura || null,
        medida: {
          esferaOD: this.esferaOD,
          cilindroOD: this.cilindroOD,
          dipOD: this.dipOD || 0,
          ejeOD: this.ejeOD || 0,
          esferaOI: this.esferaOI,
          cilindroOI: this.cilindroOI,
          dipOI: this.dipOI || 0,
          ejeOI: this.ejeOI || 0,
          add: this.add,
        },
        fechaEntrega: this.fechaEntrega,
        fechaProximaCita: this.fechaProximaCita,
      }
      // totalPagarVenta: this.importeTotalPagar // Descuento 0;
    };
  }

  CrearVentaId(): string{
    const hoy = new Date();
    const hora = '' + hoy.getHours() + '' + hoy.getMinutes() + '' + hoy.getSeconds() + '' + hoy.getMilliseconds();
    return hora;
  }

  async presentPopoverVariantes(productoSelect: ProductoInterface) {
    console.log('PRODUCTO DE VENTA CON VARIANTE', productoSelect);

    const popover = await this.popoverController.create({
      component: PopoverVariantesComponent,
      cssClass: 'popoverVariantes',
      componentProps: {
        producto: productoSelect
      },
      translucent: true
    });
    await popover.present();

    const { data } = await popover.onWillDismiss();
    if (data) {
      return data; /** retorna data.variante */
    }
    this.nombreMontura = null;
    return 'VARIANTE_NO_SELECT';
  }

   // busqueda de clientes
   async abrirPoppoverClientes(ev: any) {
    console.log(ev);
    const popover = await this.popoverController.create({
      component: PoppoverClientesComponent,
      cssClass: 'poppoverCliente',
      event: ev,
      translucent: true,
      mode: 'ios',
      componentProps: {
        seleccionado: this.cliente
      }
    });
    await popover.present();

    const { data } = await popover.onWillDismiss();
    if (data && data.cliente) {
      if (data.cliente.fechaNacimiento) {
        console.log(data);
        data.cliente.edad = await this.servGlobal.calcularEdad(data.cliente.fechaNacimiento); //  fecha: 'YYYY-MM-DD'
      }
      this.cliente = data.cliente;
      await (await this.getHistorialPaciente(data.cliente.numDoc)).subscribe(res => {
        this.cliente.historial = res;
      });
    }
  }

  QuitarListaDeVenta(){
    this.listaItemsDeVenta = [];
    this.importeTotalPagar = 0;
  }

  quitarProducto(evento: {id: string}){

    let index = 0;
    const idProdItem: string = evento.id;

    if (this.listaItemsDeVenta.length > 0) {

      for (const itemDeVenta of this.listaItemsDeVenta) {
        if (idProdItem === itemDeVenta.idProducto){
            // console.log('quitar producto', index);
            this.listaItemsDeVenta.splice(index, 1);
            break;
        }
        index++;
      }
    }

    this.calcularTotalaPagar();
  }

  eliminarRegalo(item) {
    const i = this.listaRegalo.indexOf(item);
    console.log(i);
    if (i !== -1) {
      this.listaRegalo.splice(i, 1);
    }
  }
    // MODAL INGRESOS EGRESOS
    modalIngresoEgreso(accion: string){
      console.log(accion);
      if (accion === 'Ingreso') {
        this.dataModal.evento = 'ingreso';
      } else if (accion === 'Egreso') {
        this.dataModal.evento = 'egreso';
      } else{
        console.log('La funcion no es valida');
      }
      this.abrirModalIngresosEgresos();
    }

    async abrirModalIngresosEgresos(){
      const modal =  await this.modalController.create({
        component: ModalIngresosEgresosPage,
        componentProps: {
          dataModal: this.dataModal
        }
      });
      return await modal.present();
    }

    async modalVentas() {
      const modal = await this.modalController.create({
        component: ModalVentasPage,
        cssClass: 'modal-fullscreen'
      });
      return await modal.present();
    }

  // AGREGAR NUEVO CLIENTE
  AgregarNuevoCliente(){
    this.dataModal.evento = 'agregar';
    this.abrirModal();
  }

  async abrirModal(){
    const modal =  await this.modalController.create({
      component: AgregarEditarClientePage,
      componentProps: {
        dataModal: this.dataModal
      }
    });
    await modal.present();

    // const {data} = await modal.onWillDismiss();
    // console.log(data);
    // if (data && data.data) {
    //   if (data.evento === 'agregar') {
    //     console.log('agregar', data.data);
    //     this.agregar(data.data);
    //   }
    // }
  }

  async abrirModalNuevoProducto(){
    const modal =  await this.modalController.create({
      component: ModalAgregarProductoPage,
      cssClass: 'modal-fullscreen'
    });
    await modal.present();
  }

  inputModificado(
    evento: ItemDeVentaInterface
  ){
    const itemVentaActualizado: ItemDeVentaInterface = evento;

    if (this.listaItemsDeVenta.length > 0) {
      for (let itemDeVenta of this.listaItemsDeVenta) {
        if (itemVentaActualizado.idProducto === itemDeVenta.idProducto){
          itemDeVenta = itemVentaActualizado;
          break;
        }
      }
    }

    this.calcularTotalaPagar();
  }

  async agregarMedidaProducto() {
    if (this.tipo && this.luna && this.luna.nombre && this.esferaOD && this.cilindroOD && this.esferaOI && this.cilindroOI) {
      // buscamos el producto y agregamos
      console.log(this.tipo, this.luna, this.esferaOD, this.cilindroOD, this.esferaOI, this.cilindroOI);
      if (this.tipo === 'monofocal') {
        // LUNA OJO DERECHO
        const sus = await this.dataApi.obtenerProductoMedida(this.sede, this.luna.nombre, this.esferaOD).subscribe(res => {
          sus.unsubscribe();
          if (res && res.length) {
            res[0].tipo = res[0].nombre;
            // tslint:disable-next-line:max-line-length
            res[0].nombre = res[0].nombre + ' ' + res[0].material + ' ' +  res[0].medidaLente + '/' + res[0].combinacion[this.cilindroOD].nombreCombinacion;
            res[0].precio = res[0].combinacion[this.cilindroOD].precio;
            const producto: ProductoInterface = res[0];
            this.AgregarItemDeVenta(producto);
          } else {
            this.servGlobal.presentToast('No se pudo encontrar la medida seleccionada', {color: 'danger', position: 'bottom'});
            let data: any = {};
            data.tipo = this.tipo;
            data.nombre = this.tipo + ' ' + this.luna.nombre + ' ' +  this.esferaOD + '/' + this.cilindroOD;
            data.precio = 0;
            data.cantidad = 1;
            data.medida = 'unidad';
            const producto: ProductoInterface = data;
            this.AgregarItemDeVenta(producto);
          }
        });

        // LUNA OJO IZQUIERDO
        const sus2 = await this.dataApi.obtenerProductoMedida(this.sede, this.luna.nombre, this.esferaOI).subscribe(res => {
          sus2.unsubscribe();
          if (res && res.length) {
            res[0].tipo = res[0].nombre;
            // tslint:disable-next-line:max-line-length
            res[0].nombre = res[0].nombre + ' ' + res[0].material + ' ' +  res[0].medidaLente + '/' + res[0].combinacion[this.cilindroOI].nombreCombinacion;
            res[0].precio = res[0].combinacion[this.cilindroOI].precio;
            const producto: ProductoInterface = res[0];
            this.AgregarItemDeVenta(producto);
          } else {
            this.servGlobal.presentToast('No se pudo encontrar la medida seleccionada', {color: 'danger', position: 'bottom'});
            let data: any = {};
            data.tipo = this.tipo;
            data.nombre = this.tipo + ' ' + this.luna.nombre + ' ' +  this.esferaOI + '/' + this.cilindroOI;
            data.precio = 0;
            data.cantidad = 1;
            data.medida = 'unidad';
            const producto: ProductoInterface = data;
            this.AgregarItemDeVenta(producto);
          }
        });

        this.bloqueado = true;
      } else if (this.tipo === 'bifocal' || this.tipo === 'multifocal'){
        const producto: ProductoInterface = {
          // tslint:disable-next-line:max-line-length
          nombre: this.tipo + ' ' + this.luna.nombre + ' ' + this.esferaOD + '/' + this.cilindroOD + ' | ' + this.esferaOI + '/' + this.cilindroOI,
          cantidad: 1,
          medida: 'unidad',
          // precio: (this.tipo === 'bifocal') ? this.dataLunaSelect.bifocal : this.dataLunaSelect.multifocal,
          precio: this.luna.precioVenta,
          tipo: this.tipo
        };
        this.AgregarItemDeVenta(producto);
        this.bloqueado = true;
      }
    } else {
      this.servGlobal.presentToast('Complete las medidas y la luna para agregar', {color: 'danger', position: 'bottom'});
    }
  }

  desbloquearReset() {
    this.bloqueado = false;
    // resetear todas la variables

    // Datos medida de vista
    this.luna = null;
    this.esferaOD = '0.00';
    this.cilindroOD = '0.00';
    this.ejeOD = null;
    this.dipOD = null;
    this.esferaOI = '0.00';
    this.cilindroOI = '0.00';
    this.ejeOI = null;
    this.dipOI = null;
    this.add = '0.00';

    this.nombreMontura = '';

    this.QuitarListaDeVenta();
    this.aCuenta = 0;
    this.fechaEntrega = null;
    this.fechaProximaCita= null;
    this.tipo = 'monofocal';
    this.listaRegalo = [];
    // this.listaLuna = GENERAL_CONFIG.lunas[this.tipo];
    this.ObtenerListaLunaTipo(this.tipo);
    this.citaProxima = '3 meses';

    this.lunaCargada = false;
  }


  hayProductosVentaCero() {
    for (const item of this.listaItemsDeVenta) {
      if (item.totalxprod === 0) {
        return true;
      }
    }
    return false;
  }

  async alertCorrecto() {
    const alert = await this.alertController.create({
      cssClass: 'my-custom-class',
      header: 'CONFIRMADO',
      subHeader: 'Reservado correctamente',
      mode: 'ios',
      // message: 'Reservado correctamente',
      buttons: ['OK']
    });

    await alert.present();

    const { role } = await alert.onDidDismiss();
    console.log('onDidDismiss resolved with role', role);
    this.desbloquearReset();
    this.cliente = null;
  }

  async preImpresionTicketReserva() {
    if (!this.fechaEntrega) {
      this.servGlobal.presentToast('Complete la fecha de entrega', {color: 'danger'});
      return;
    }
    if (!this.fechaProximaCita) {
      this.servGlobal.presentToast('Complete la fecha de la próxima cita', {color: 'danger'});
      return;
    }
    if (this.cliente) {
      if (this.listaItemsDeVenta.length > 0 && !this.hayProductosVentaCero()) {
        if (this.cajaChica) {
          const dataConsulta = this.CrearItemDeVentas();
          await this.imprimirTicketReserva(dataConsulta); // crear funcion
        } else {
          this.servGlobal.presentToast('Por favor aperture su caja chica para vender', {color: 'danger'});
        }
      } else {
        this.servGlobal.presentToast('Por favor agregue productos a vender o verifique que no haya productos con precio S/. 0.00', {color: 'danger', duracion: 3000});
      }
    } else {
      this.servGlobal.presentToast('Por favor seleccione un cliente', {color: 'danger'});
    }
  }

  async irPagar(){
    if (!this.listaRegalo.length) {
      this.servGlobal.presentToast('Seleccione un regalo', {color: 'danger'});
      return;
    }
    if (!this.fechaEntrega) {
      this.servGlobal.presentToast('Complete la fecha de entrega', {color: 'danger'});
      return;
    }
    if (!this.fechaProximaCita) {
      this.servGlobal.presentToast('Complete la fecha de próxima cita', {color: 'danger'});
      return;
    }
    if (this.cliente) {
      if (this.listaItemsDeVenta.length > 0 && !this.hayProductosVentaCero()) {
        if (this.cajaChica) {
          if (this.seReserva) {
            if (this.usuarioDespacho) {
              // alert de confirmacion
              // await this.servGlobal.crearAlertController('Esta seguro de realizar la reserva?','Aceptar', async() => { //YA NO VUELVE A CONFIRMAR 18/08/2022
                const dataConsulta = this.CrearItemDeVentas();
                console.log('DATOS CONSULTA', dataConsulta);
                await this.guardarDatosReserva(); // crear funcion
                await this.guardarHistorialClinico(dataConsulta); // crear funcion
                for (let index = 0; index < 3; index++) {
                  await this.imprimirTicketReserva(dataConsulta); // crear funcion
                }
                this.usuarioDespacho = null;
                this.alertCorrecto();
              // })
            } else {
              this.presentAlertDespacho();
            }
          } else {
            // CASO QUE NO SE HAGA LA RESERVA
            if (this.importeTotalPagar - this.aCuenta === 0) {
              this.confirmarVentaServ.setVenta(this.CrearItemDeVentas());
              this.router.navigate(['/confirmar-venta']);
            } else {
              this.servGlobal.presentToast('El saldo debe ser 0.00 para confirma la venta', {color: 'danger'});
            }
          }
        } else {
          this.servGlobal.presentToast('Por favor aperture su caja chica para vender', {color: 'danger'});
        }
      } else {
        this.servGlobal.presentToast('Por favor agregue productos a vender o verifique que no haya productos con precio S/. 0.00', {color: 'danger', duracion: 3000});
      }
    } else {
      this.servGlobal.presentToast('Por favor seleccione un cliente', {color: 'danger'});
    }
  }
  // GUARDAR HISTORIA CLINICA
  guardarHistorialClinico(dataConsulta){
    console.log(dataConsulta.cliente.numDoc);
    const datosIngresar = this.darFormatoHistorialClinico(dataConsulta);
    const dniPaciente = dataConsulta.cliente.numDoc;
    if (dniPaciente){
      this.dataApi.guardarHistorialClinico(dniPaciente, datosIngresar).then(res => {
        console.log('guardado correctamente historial');
        this.servGlobal.presentToast('Historial guardado correctamente', {color: 'success'});
      }).catch( () => this.servGlobal.presentToast('No se pudo guardar historialClinico', {color: 'danger'}));
    }else{

    }
  }

  imprimirTicketReserva(data){
    const datosIngresar = this.darFormatoHistorialClinico(data);
    console.log('DATOS A IMPRIMIRRRR', datosIngresar);
    this.comprobanteSrv.TiketNotaPedido(datosIngresar, this.sede);
  }

  // DAR FORMATO CONSULTA CLINICA
  darFormatoHistorialClinico(data){
     // tslint:disable-next-line:prefer-const
     let dataProductos = [];
     // tslint:disable-next-line:prefer-const
     let dataRegalos = [];
     console.log('formateando historialClilnico', data);
    //  const dataProductos
     if (data.listaItemsDeVenta.length) {
        console.log(' entra a productos');
        for (const item of data.listaItemsDeVenta) {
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
        for (const item of data.listaRegalo) {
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

     const aux: HistorialClienteInterface = {
       dniCliente: data.cliente.numDoc,
       nombreCliente: data.cliente.nombre,
       celularCliente: data.cliente.celular,
       fechaAtencion: new Date(),
       dniVendedor: this.storage.datosAdmi.dni,
       nombreVendedor: this.storage.datosAdmi.nombre,
       dataConsulta: data.dataConsulta,
       montoNeto: data.montoNeto,
       productos: dataProductos,
       adelanto: this.aCuenta ? this.aCuenta : 0,
       listaRegalo: dataRegalos,
       nombreDespacho: (this.usuarioDespacho && this.usuarioDespacho.nombres) ? (this.usuarioDespacho.nombres.split(' ', 1).join()) : '.... ',
       tipoPago: this.tipoPago
     };
     console.log('AUX', aux);
     return aux;
  }


  // guardarReserva() {
  //   if (this.aCuenta === 0) {
  // tslint:disable-next-line:max-line-length
  //     this.servGlobal.crearAlertController('<strong>' + this.dataModal.evento.toLocaleUpperCase() + '</strong> con S/. 0.00 de adelanto?', 'Aceptar', () => this.guardarDatos());
  //   } else if (this.aCuenta > 0){
  //     this.guardarDatos();
  //   } else {
  //     this.servGlobal.presentToast('El adelanto no puede ser negativo', {color: 'danger'});
  //   }
  // }

  async guardarDatosReserva() {
    const loading = await this.servGlobal.presentLoading('Guardando...');
    const data: any = {
      evento: 'reservar',
      adelanto: this.aCuenta || 0,
      listaAdelantos: [{monto: this.aCuenta || 0, fecha: new Date()}],
      cliente: this.cliente,
      productos: this.listaItemsDeVenta,
      fecha: new Date(),
      pagado: false,
      anulado: false,
      dniVendedor: this.dniVendedor,
      nombreVendedor: this.nombreVendedor,
      nombreDespacho: this.usuarioDespacho.nombres,
      listaRegalo: this.listaRegalo.length ? this.listaRegalo : [],
      tipoPago: this.tipoPago,
    };
    // opcion de comentarios proximamente
    // if (this.descripcion) {
    //   data.descripcion = this.descripcion;
    // }
    if (this.fechaEntrega) {
      data.fechaEntrega = this.fechaEntrega;
    }
    if (this.fechaProximaCita) {
      data.fechaProximaCita = this.fechaProximaCita;
    }
    this.dataApi.guardarReservaFiado(data, this.sede).then(id => {
      if (id) {
        const ingresoEgreso = {
          monto: data.adelanto,
          detalles: this.dataModal.evento + ' ' + data.productos.length + ' productos para ' + data.cliente.nombre,
          tipo: 'ingreso',
          idReservaFiado: id,
          dniVendedor: this.dniVendedor,
          nombreVendedor: this.nombreVendedor,
          idCajaChica: this.datosCaja.id,
          tipoPago: this.tipoPago,
        };
        if (data.adelanto > 0) {
          this.dataApi.guardarIngresoEgreso(ingresoEgreso, this.sede).then(() => {
            this.servGlobal.presentToast('Adelanto guardado como ingreso');
          });
        }
        // NO SE US EN ESTA EMPRESA
        // if (data.evento === 'fiar') {
        //   for (const item of data.productos) {
        //     console.log('Antes: ', item);
        //     this.dataApi.decrementarStockProducto(item.producto.id, this.sede, item.cantidad).then(() => {
        //       this.servGlobal.presentToast('Stock actualizado', {position: 'middle'});
        //     });
        //   }
        // }
        this.servGlobal.presentToast('Guardado correctamente', {color: 'success'});
      } else {
        this.servGlobal.presentToast('No se pudo guardar ' + this.dataModal.evento, {color: 'danger'});
      }
      // que hacer una vez que se guarde todo
      this.listaItemsDeVenta = [];
      this.cliente = null;
      this.importeTotalPagar = 0;
      loading.dismiss();
    });
  }
  // OBTENER HISTORIAL CLINICO
  async getHistorialPaciente(dniPaciente: string) {
    // let HistorialPaciente = [];
    return await this.dataApi.obtenerHistorialPaciente(dniPaciente);
    // .subscribe( data => {
    //   return data;
    // });
    // return HistorialPaciente;
  }

  // creo que ya no sirve a testear
  precioLunaBifocalMultifocal(item: any) {
    this.luna = item.detail.value;
    console.log(item);
    this.cambiarEliminarLuna = true;
    // let i = GENERAL_CONFIG.lunas[this.tipo].indexOf( this.luna );
    // this.dataLunaSelect = GENERAL_CONFIG.lunas[this.tipo][i];
  }

  cambiarLunaCargada() {
    this.lunaCargada = false;
  }


  async verHistorialClinico(){
    const modal =  await this.modalController.create({
      component: ModalVerDetalleHistorialPage,
      componentProps: {
        listaHistorial: this.cliente.historial,
      },
      cssClass: 'modal-fullscreen'
    });
    await modal.present();

    const {data} = await modal.onWillDismiss();
    if (data && data.data) {

      await this.desbloquearReset();
      console.log(data);
      const datos = data.data;
      // actualizamos la lista de las lunas al que se va a cargar
      // this.listaLuna = GENERAL_CONFIG.lunas[datos.dataConsulta.tipo];
      this.ObtenerListaLunaTipo(datos.dataConsulta.tipo);
      console.log(this.listaLuna);
      this.tipo = datos.dataConsulta.tipo;
      this.luna = datos.dataConsulta.luna;
      this.lunaCargada = true;

      // medida
      this.esferaOD = datos.dataConsulta.medida.esferaOD;
      this.cilindroOD = datos.dataConsulta.medida.cilindroOD;
      this.ejeOD = datos.dataConsulta.medida.ejeOD;
      this.dipOD = datos.dataConsulta.medida.dipOD;

      this.esferaOI = datos.dataConsulta.medida.esferaOI;
      this.cilindroOI = datos.dataConsulta.medida.cilindroOI;
      this.ejeOI = datos.dataConsulta.medida.ejeOI;
      this.dipOI = datos.dataConsulta.medida.dipOI;
      this.add = datos.dataConsulta.medida.add;
    }
  }

  validarSaldo(ev: any) {
    const cuenta = parseInt(ev.detail.value, 10);
    console.log(cuenta, this.aCuenta, this.importeTotalPagar);
    if (this.importeTotalPagar - this.aCuenta >= 0) {
      this.mensajeSaldo = null;
    } else {
      this.mensajeSaldo = 'No puede ser mayor al total';
    }
  }
  alertGuardarCelularCliente(cliente){
    console.log(this.celularCliente,cliente);
    if(cliente!==undefined){
      this.servGlobal.crearAlertController("Esta seguro de cambiar el celular de: <b>" + cliente.nombre.toUpperCase() +" <b>","Aceptar",
      ()=>{
        console.log(cliente.id, this.celularCliente);
    this.dataApi.actualizarCelularCliente(cliente.id,this.celularCliente).then(() => {
      this.servGlobal.presentToast('Se actualizó el celular correctamente',{position:"top",color:"success"});
    }).catch(() =>{
      this.servGlobal.presentToast('No se pudo Actualizar los datos',{position:"top",color:"danger"});
    })
      }
      )

    }else{
      this.servGlobal.presentToast('Elija un cliente',{position: "top", color: "danger"})
    }
  }
  cambiarCelularCliente(idCliente, celular){
    
  }
  cambioFechaCita(ev){
    console.log(ev.detail.value);
    if(ev.detail.value == '3 meses'){
      var e1 = new Date()
      e1.setMonth(e1.getMonth() + 3);
      this.fechaProximaCita = formatearDateTime('YYYY-MM-DDTHH:mm',e1 );
      console.log(this.fechaProximaCita)
    }else if(ev.detail.value == '6 meses'){
      var e2 = new Date()
      e2.setMonth(e2.getMonth() + 6);
      this.fechaProximaCita = formatearDateTime('YYYY-MM-DDTHH:mm',e2 );
      console.log(this.fechaProximaCita)
      
    }
    if(ev.detail.value =='12 meses'){
      var e3 = new Date()
      e3.setMonth(e3.getMonth() + 12);
      this.fechaProximaCita = formatearDateTime('YYYY-MM-DDTHH:mm',e3 );
      console.log(this.fechaProximaCita)
    }
  }
  alertEliminarTipoLuna(){
    console.log('vamos a eliminar');
    console.log(this.luna);
    if(this.luna){
      this.servGlobal.crearAlertController('Estas seguro de eliminar <b>' +  this.luna.nombre + '</b> del tipo: <b>'+  this.luna.tipoLuna.toUpperCase(),
      'Eliminar', ()=>{
        console.log('vamos a eliminar yupi');
        this.dataApi.eliminarTipoLunaSede(this.sede, this.luna.id).then((data)=> {
          this.servGlobal.presentToast('Se eliminó la luna correctamente', {position:'top', color:'success'});
          this.luna = null;
          console.log('eliminando.....')
        })
        .catch((err) => {this.servGlobal.presentToast('No se pudo eliminar la luna', {position:'top', color:'danger'});})
      })
    }else{
      this.servGlobal.presentToast('Elija un tipo de luna', {position:'top', color:'danger'});
    }
  }
  onMetodoChange(event: any) {
  const val = event.detail ? event.detail.value : event.target.value;
  if (val === 'yape') {
    this.AbrirModalYapeQr();
  }
}
}
