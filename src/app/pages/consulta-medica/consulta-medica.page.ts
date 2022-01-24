import { Component, OnInit } from '@angular/core';
import { MenuController, PopoverController, ModalController } from '@ionic/angular';
import { ProductoInterface } from '../../../../functions/src/index';
import { ItemDeVentaInterface } from 'src/app/models/venta/item-de-venta';
import { VentaInterface } from 'src/app/models/venta/venta';
import { PoppoverClientesComponent } from '../../components/poppover-clientes/poppover-clientes.component';
import { ModalProductosPage } from '../../modals/modal-productos/modal-productos.page';
import { VariantesInterface } from 'src/app/models/ProductoInterface';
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

@Component({
  selector: 'app-consulta-medica',
  templateUrl: './consulta-medica.page.html',
  styleUrls: ['./consulta-medica.page.scss'],
})
export class ConsultaMedicaPage implements OnInit {

  cliente;

  // ADD NUEVO CLIENTE INGRESO EGRESO
  dataModal = {
    evento: '',
  };

  // Ventas
  listaDeVentas: VentaInterface[] = [];
  venta: VentaInterface;
  importeTotalPagar: number;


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

  constructor(
    private menuCtrl: MenuController,
    private popoverController: PopoverController,
    private modalController: ModalController,
    public storage: StorageService,
    private servGlobal: GlobalService,
    private dataApi: DataBaseService,
    private confirmarVentaServ: ConfirmarVentaService,
    ) {
    this.menuCtrl.enable(true);
    this.esfNegativo = this.generarIntervaloNegativo(0, -24, 0.25);
    this.esfPositivo = this.generarIntervaloPositivo(0.25, 8, 0.25).reverse();
    this.esfericoGeneral = this.esfPositivo.concat(this.esfNegativo);
    this.cilNegativo = this.generarIntervaloNegativo(0, -8, 0.25);
    console.log(this.esfericoGeneral);
  }

  ngOnInit() {
  }

  ionViewWillEnter() {
    if (this.confirmarVentaServ.getEsCancelado()){
      this.listaItemsDeVenta = [];
      this.confirmarVentaServ.setVenta({});
      this.confirmarVentaServ.setEsCancelado(false);
      this.calcularTotalaPagar();
      this.cliente = '';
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

  generarIntervaloPositivo(desde: number, hasta: number, intervalo: number) {
    const newArray = [];
    let contador = 0;
    for (let index = desde; index <= hasta; index = index + intervalo) {
      const element = index;
      newArray[contador] =  '+' + element.toFixed(2);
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
    this.tipo = newTipo;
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
      this.nombreMontura = data.data.nombre;
      this.AgregarItemDeVenta(data.data);
    }
  }

  async AgregarItemDeVenta(productoSelect: ProductoInterface){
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
      cliente: this.cliente,
      listaItemsDeVenta: this.listaItemsDeVenta,
      idVenta: this.CrearVentaId(),
      montoNeto: this.importeTotalPagar,
      idCajaChica: this.datosCaja.id,
      vendedor: {
        id: this.storage.datosAdmi.id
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
    console.log(data);
    if (data && data.cliente) {
      this.cliente = data.cliente;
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

}
