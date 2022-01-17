import { Component, OnInit } from '@angular/core';
import { MenuController, PopoverController, ModalController } from '@ionic/angular';
import { ProductoInterface } from '../../../../functions/src/index';
import { ItemDeVentaInterface } from 'src/app/models/venta/item-de-venta';
import { VentaInterface } from 'src/app/models/venta/venta';
import { PoppoverClientesComponent } from '../../components/poppover-clientes/poppover-clientes.component';
import { ModalProductosPage } from '../../modals/modal-productos/modal-productos.page';

@Component({
  selector: 'app-consulta-medica',
  templateUrl: './consulta-medica.page.html',
  styleUrls: ['./consulta-medica.page.scss'],
})
export class ConsultaMedicaPage implements OnInit {

  cliente;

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
  constructor(
    private menuCtrl: MenuController,
    private popoverController: PopoverController,
    private modalController: ModalController
    ) {
    this.menuCtrl.enable(true);
  }

  ngOnInit() {
  }

  changeTipo(newTipo: string) {
    this.tipo = newTipo;
  }

  async presentModalProductos() {
    const modal = await this.modalController.create({
      component: ModalProductosPage,
      cssClass: 'my-custom-class',
      mode: 'ios'
    });
    return await modal.present();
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

}
