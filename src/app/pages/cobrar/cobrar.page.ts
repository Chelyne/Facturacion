import { Component, OnInit } from '@angular/core';
import { StorageService } from '../../services/storage.service';
import { DataBaseService } from '../../services/data-base.service';
import { MenuController, LoadingController, AlertController } from '@ionic/angular';
import { formatearDateTime } from '../../global/funciones-globales';
import { GlobalService } from '../../global/global.service';

@Component({
  selector: 'app-cobrar',
  templateUrl: './cobrar.page.html',
  styleUrls: ['./cobrar.page.scss'],
})
export class CobrarPage implements OnInit {
  sede = this.storage.datosAdmi.sede;
  listaPorCobrar = [];
  sinDatos: boolean;
  loading;

  totalCuentasCobrar = 0;
  constructor(
    private storage: StorageService,
    private dataApi: DataBaseService,
    private menuCtrl: MenuController,
    private loadingController: LoadingController,
    private servGlobal: GlobalService,
    private alertController: AlertController
  ) { }

  ngOnInit() {
    this.consultaPorCobrar();
    this.menuCtrl.enable(true);
  }

  consultaPorCobrar() {
    this.totalCuentasCobrar = 0;
    this.dataApi.obtenerListaPorCobrar(this.sede).subscribe(datos => {
      console.log(datos);
      if (datos.length) {
        this.listaPorCobrar = datos;
        this.formatearFechas();
        this.sinDatos = false;
      } else {
        this.sinDatos = true;
      }
    });
  }

  formatearFechas() {
    this.listaPorCobrar.forEach(element => {
      element.fechaVenta = formatearDateTime('DD/MM/YYYY HH:mm', element.fecha);
      this.totalCuentasCobrar += element.monto;
    });
  }

  async presentAlertConfirmCobro(item: any) {
    const alert = await this.alertController.create({
      cssClass: 'my-custom-class',
      header: 'Confirme',
      message: 'Realizar cobro de  <strong>' + item.cliente.nombre.toUpperCase() + '</strong>?',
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
            this.realizarCobro(item);
          }
        }
      ]
    });

    await alert.present();
  }

  async realizarCobro(item: any) {
    await this.presentLoading('Guardando datos...');
    const ingresoEgreso = {
      monto: item.monto,
      detalles: item.detalles,
      tipo: 'ingreso',
      dniVendedor: this.storage.datosAdmi.dni,
      nombreVendedor: this.storage.datosAdmi.nombre
    };
    this.dataApi.guardarIngresoEgreso(ingresoEgreso, this.storage.datosAdmi.sede).then(() => {
      this.dataApi.actualizarPagoPorCobrar(this.sede, item.id, true).then(() => {
        this.servGlobal.presentToast('Se actualizo el estado de cobro', {position: 'middle'});
      });
      this.servGlobal.presentToast('Monto guardado como ingreso', {color: 'success'});
      this.loading.dismiss();
    });
  }

  async presentLoading(mensaje: string) {
    this.loading = await this.loadingController.create({
      cssClass: 'my-custom-class',
      message: mensaje,
    });
    await this.loading.present();
  }

}
