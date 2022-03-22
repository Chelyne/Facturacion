import { Component, Input, OnInit } from '@angular/core';
import { ModalController, AlertController, LoadingController } from '@ionic/angular';
import { ClienteInterface } from '../../models/cliente-interface';
import { GlobalService } from '../../global/global.service';
import { DataBaseService } from '../../services/data-base.service';
import { StorageService } from '../../services/storage.service';
import { ItemDeVentaInterface } from '../../models/venta/item-de-venta';
import { CajaChicaInterface } from 'src/app/models/CajaChica';

@Component({
  selector: 'app-modal-reserva-fiado',
  templateUrl: './modal-reserva-fiado.page.html',
  styleUrls: ['./modal-reserva-fiado.page.scss'],
})
export class ModalReservaFiadoPage implements OnInit {
  sede = this.storage.datosAdmi.sede.toLocaleLowerCase();
  dniVendedor = this.storage.datosAdmi.dni;
  nombreVendedor = this.storage.datosAdmi.nombre;
  @Input() dataModal: {
    evento: 'reservar' | 'fiar',
    cliente: ClienteInterface,
    productos: ItemDeVentaInterface[],
    adelanto?: number,
    descripcion?: string,
    fechaEntrega?: Date,
    readonly?: boolean
  };

  adelanto = 0;
  descripcion: string;
  fechaEntrega: Date;
  totalGeneral = 0;
  loading;
  datosCaja: CajaChicaInterface;
  cajaChica = false;
  constructor(private modalCtrl: ModalController,
              private servGlobal: GlobalService,
              private alertController: AlertController,
              private dataApi: DataBaseService,
              private storage: StorageService,
              private loadingController: LoadingController) { }

  ngOnInit() {
    console.log(this.dataModal);
    this.calcularTotalGeneral();
    if (this.dataModal.readonly) {
      this.adelanto = this.dataModal.adelanto;
      this.descripcion = this.dataModal.descripcion;
      this.fechaEntrega = this.dataModal.fechaEntrega;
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

  calcularTotalGeneral() {
    this.dataModal.productos.forEach((producto: any) => {
      this.totalGeneral += producto.totalxprod;
    });
  }

  cerrarModal(){
    this.modalCtrl.dismiss();
  }

  guardarReservarFiar() {
    if (this.adelanto === 0) {
      this.presentAlertConfirm();
    } else if (this.adelanto > 0){
      this.guardarDatos();
    } else {
      this.servGlobal.presentToast('El adelanto no puede ser negativo', {color: 'danger'});
    }
  }

  async guardarDatos() {
    await this.presentLoading('Guardando...');
    const data: any = {
      evento: this.dataModal.evento,
      adelanto: this.adelanto,
      cliente: this.dataModal.cliente,
      productos: this.dataModal.productos,
      fecha: new Date(),
      pagado: false,
      anulado: false,
      dniVendedor: this.dniVendedor,
      nombreVendedor: this.nombreVendedor
    };
    if (this.descripcion) {
      data.descripcion = this.descripcion;
    }
    if (this.fechaEntrega) {
      data.fechaEntrega = this.fechaEntrega;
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
        };
        if (data.adelanto > 0) {
          this.dataApi.guardarIngresoEgreso(ingresoEgreso, this.sede).then(() => {
            this.servGlobal.presentToast('Adelanto guardado como ingreso');
          });
        }
        if (data.evento === 'fiar') {
          for (const item of data.productos) {
            console.log('Antes: ', item);
            this.dataApi.decrementarStockProducto(item.producto.id, this.sede, item.cantidad).then(() => {
              this.servGlobal.presentToast('Stock actualizado', {position: 'middle'});
            });
          }
        }
        this.servGlobal.presentToast('Guardado correctamente', {color: 'success'});
      } else {
        this.servGlobal.presentToast('No se pudo guardar ' + this.dataModal.evento, {color: 'danger'});
      }
      this.modalCtrl.dismiss({
        data: true
      });
      this.loading.dismiss();
    });
  }

  async presentLoading(mensaje: string) {
    this.loading = await this.loadingController.create({
      cssClass: 'my-custom-class',
      message: mensaje,
      duration: 10000
    });
    await this.loading.present();
  }

  async presentAlertConfirm() {
    const alert = await this.alertController.create({
      cssClass: 'my-custom-class',
      header: 'Confirme',
      message: '<strong>' + this.dataModal.evento.toLocaleUpperCase() + '</strong> con S/. 0.00 de adelanto?',
      mode: 'ios',
      buttons: [
        {
          text: 'Cancelar',
          role: 'cancel',
          cssClass: 'secondary',
          handler: (blah) => {
            console.log('Confirm Cancel: blah');
          }
        }, {
          text: 'Aceptar',
          handler: () => {
            console.log('Confirm Okay');
            this.guardarDatos();
          }
        }
      ]
    });
    await alert.present();
  }
}
