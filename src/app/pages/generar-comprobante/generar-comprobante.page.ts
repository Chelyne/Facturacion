import { Component, OnInit } from '@angular/core';
import { MenuController, PopoverController, ModalController } from '@ionic/angular';
import { FormGroup, FormControl, Validators } from '@angular/forms';
import { GlobalService } from '../../global/global.service';
import { ItemDeVentaInterface } from 'src/app/models/venta/item-de-venta';
import { PoppoverClientesComponent } from '../../components/poppover-clientes/poppover-clientes.component';
import { StorageService } from 'src/app/services/storage.service';
import { DataBaseService } from '../../services/data-base.service';
import { Router } from '@angular/router';
import { ConfirmarVentaService } from '../../services/confirmar-venta.service';
import { VentaInterface } from 'src/app/models/venta/venta';
import { ModalReservaFiadoPage } from '../../modals/modal-reserva-fiado/modal-reserva-fiado.page';

@Component({
  selector: 'app-generar-comprobante',
  templateUrl: './generar-comprobante.page.html',
  styleUrls: ['./generar-comprobante.page.scss'],
})
export class GenerarComprobantePage implements OnInit {
  productoForm: FormGroup;
  listaItemsDeVenta: ItemDeVentaInterface[] = [];
  cliente;
  cajaChica = false;
  importeTotalPagar: number;
  constructor(
    private menuCtrl: MenuController,
    private globalServ: GlobalService,
    private popoverController: PopoverController,
    private dataApi: DataBaseService,
    private storage: StorageService,
    private router: Router,
    private confirmarVentaServ: ConfirmarVentaService,
    private modalCtlr: ModalController
  ) {
    this.menuCtrl.enable(true);
   }

  ngOnInit() {
    this.productoForm = this.createFormProducto();
  }

  ionViewDidEnter() {
    this.dataApi.validarCajaChicaVendedor('Aperturado', this.storage.datosAdmi.dni).then(data => {
      console.log('CAJA, ', data);
      if (data) {
        this.cajaChica = true;
      } else {
        this.cajaChica = false;
      }
    });
  }

  resetForm() {
    this.productoForm.reset({
      producto: {
        medida: 'unidad'
      }
    });
  }

  createFormProducto(){
    return new FormGroup({
      cantidad: new FormControl('', [Validators.required, Validators.min(1), Validators.pattern('^[0-9]*$')]),
      montoNeto: new FormControl('', [Validators.min(1), Validators.pattern('^[0-9]*\.?[0-9]*$')]),
      totalxprod: new FormControl('', [Validators.pattern('^[0-9]*\.?[0-9]*$')]),
      producto: new FormGroup({
        medida: new FormControl('unidad', [Validators.required]),
        nombre: new FormControl('', [Validators.required, Validators.minLength(2), Validators.maxLength(60)]),
        precio: new FormControl('', [Validators.required, Validators.min(1), Validators.pattern('^[0-9]*\.?[0-9]*$')]),
      }),
    });
  }

  get nombre() {return this.productoForm.get('producto.nombre'); }
  get cantidad() {return this.productoForm.get('cantidad'); }
  get medida() {return this.productoForm.get('medida'); }
  get precio() {return this.productoForm.get('producto.precio'); }
  get montoNeto() {return this.productoForm.get('montoNeto'); }
  get totalxprod() {return this.productoForm.get('totalxprod'); }

  agregarProducto() {
    this.productoForm.value.montoNeto = this.productoForm.value.producto.precio;
    this.productoForm.value.totalxprod = this.productoForm.value.producto.precio * this.productoForm.value.cantidad;
    console.log(this.productoForm.value);
    if (this.productoForm.valid) {
      this.listaItemsDeVenta.push(this.productoForm.value);
      this.calcularTotalaPagar();
      this.resetForm();
    } else {
      console.log(this.productoForm);
      this.globalServ.presentToast('Complete lo datos correctamente', {color: 'danger'});
    }
  }

  quitarProducto(item: any) {
    const index = this.listaItemsDeVenta.indexOf(item);
    if ( index !== -1 ) {
      this.listaItemsDeVenta.splice(index, 1);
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

  CrearVentaId(): string{
    const hoy = new Date();
    const hora = '' + hoy.getHours() + '' + hoy.getMinutes() + '' + hoy.getSeconds() + '' + hoy.getMilliseconds();
    return hora;
  }

  CrearItemDeVentas(): VentaInterface{
    return {
      cliente: this.cliente,
      listaItemsDeVenta: this.listaItemsDeVenta,
      idVenta: this.CrearVentaId(),
      montoNeto: this.importeTotalPagar,
      generado: true
      // totalPagarVenta: this.importeTotalPagar // Descuento 0;
    };
  }

  irPagar(){
    if (this.cliente) {
      if (this.listaItemsDeVenta.length > 0) {
        if (this.cajaChica) {
          this.confirmarVentaServ.setVenta(this.CrearItemDeVentas());
          this.router.navigate(['/confirmar-venta']).then(() => {
            this.listaItemsDeVenta = [];
            this.cliente = null;
          });
        } else {
          this.globalServ.presentToast('Por favor aperture su caja chica para vender', {color: 'danger'});
        }
      } else {
        this.globalServ.presentToast('Por favor agregue productos a vender o verifique que no haya productos con precio S/. 0.00', {color: 'danger', duracion: 3000});
      }
    } else {
      this.globalServ.presentToast('Por favor seleccione un cliente', {color: 'danger'});
    }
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
  hayProductosVentaCero() {
    for (const item of this.listaItemsDeVenta) {
      if (item.totalxprod === 0) {
        return true;
      }
    }
    return false;
  }
    // RESERVAR
    reservarFiar(accion: string){
      if (!this.cajaChica) {
        this.globalServ.presentToast('Por favor aperture su caja chica', {color: 'danger'});
        return;
      }
      if (this.cliente) {
        if (this.hayProductosVentaCero()) {
          this.globalServ.presentToast('No puedes agregar productos con precio s/. 0.00', {color: 'danger'});
        } else {
          // this.listaDeVentas.push(this.CrearItemDeVentas());
          // console.log(this.listaDeVentas);
          this.modalReservaFiado(accion);
        }
      } else {
        this.globalServ.presentToast('Selecione un cliente', {color: 'danger'});
      }
    }

    async modalReservaFiado(accion: string){
      const modal =  await this.modalCtlr.create({
        component: ModalReservaFiadoPage,
        componentProps: {
          dataModal: {
            evento: accion,
            cliente: this.cliente,
            productos: this.listaItemsDeVenta
          }
        }
      });
      await modal.present();
      const {data} = await modal.onWillDismiss();
      if (data && data.data === true) {
        this.listaItemsDeVenta = [];
        this.cliente = null;
        this.importeTotalPagar = 0;
      }
    }

}
