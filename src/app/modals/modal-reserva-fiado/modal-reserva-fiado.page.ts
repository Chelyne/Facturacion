import { Component, Input, OnInit } from '@angular/core';
import { AlertController, LoadingController, ModalController } from '@ionic/angular';
import { GlobalService } from 'src/app/global/global.service';
import { CajaChicaInterface } from 'src/app/models/CajaChica';
import { ClienteInterface } from 'src/app/models/cliente-interface';
import { ItemDeVentaInterface } from 'src/app/models/venta/item-de-venta';
import { DataBaseService } from 'src/app/services/data-base.service';
import { StorageService } from 'src/app/services/storage.service';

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
    fechaProximaCita?: Date,
    readonly?: boolean,
    idCajaChica?: string,
    listaAdelantos?: any[],
    idReserva?: string,
  };

  adelanto = 0;
  nuevoAdelanto = 0;
  descripcion: string;
  fechaEntrega: Date;
  fechaProximaCita: Date;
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
      this.fechaProximaCita = this.dataModal.fechaProximaCita;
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
          idCajaChica: this.datosCaja.id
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

  async addAdelanto() {
    if (!this.dataModal.idCajaChica) {
      return this.servGlobal.presentToast('Por favor aperture su caja chica', {color: 'danger'});
    }
    if (this.nuevoAdelanto && this.nuevoAdelanto > 0) {
      if ((this.dataModal.adelanto + this.nuevoAdelanto) > this.totalGeneral) {
        this.servGlobal.presentToast('No puedese agregar un monto mayor al total', {color: 'danger'});
      } else {
        const alert = await this.alertController.create({
          cssClass: 'my-custom-class',
          header: 'Confirme',
          message: 'Esta seguro de agregar <strong>S/. ' + this.nuevoAdelanto + '</strong> al adelanto inicial?',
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
              text: 'Agregar',
              handler: async () => {
                console.log('Confirm Okay');
                this.presentLoading('Agregando nuevo adelanto...');
                const adelanto: number = this.dataModal.adelanto + this.nuevoAdelanto;
                this.dataModal.listaAdelantos.push({monto: this.nuevoAdelanto, fecha: new Date()});
                // tslint:disable-next-line:max-line-length
                await this.dataApi.actualizarPagoReservaFiadoAdelanto(this.sede, this.dataModal.idReserva, adelanto, this.dataModal.listaAdelantos)
                .then(async res => {
                  console.log('RES', res);
                  if (res === 'exito') {
                    this.servGlobal.presentToast('Se agrego el nuevo adelanto');
                    const ingresoEgreso = {
                      monto: this.nuevoAdelanto,
                      detalles: 'NUEVO ADELANTO' + ' de ' + ' productos para ' + this.dataModal.cliente.nombre,
                      tipo: 'ingreso',
                      idReservaFiado: this.dataModal.idReserva,
                      dniVendedor: this.dniVendedor,
                      nombreVendedor: this.nombreVendedor,
                      idCajaChica: this.dataModal.idCajaChica
                    };
                    await this.dataApi.guardarIngresoEgreso(ingresoEgreso, this.sede).then(() => {
                      this.servGlobal.presentToast('Adelanto guardado como ingreso');
                    });
                    this.cerrarModal();
                  } else {
                    this.servGlobal.presentToast('No se pudo agregar el nuevo adelanto', {color: 'danger'});
                  }
                });
                this.loading.dismiss();
              }
            }
          ]
        });
        await alert.present();
      }
    } else {
      this.servGlobal.presentToast('Agregue un monto para agregar nuevo adelanto');
    }
  }

}
