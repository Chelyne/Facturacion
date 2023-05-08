import { formatDate } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { AlertController, MenuController, PopoverController } from '@ionic/angular';
import { PopoverMetodosPagoComponent } from 'src/app/components/popover-metodos-pago/popover-metodos-pago.component';
import { GlobalService } from 'src/app/global/global.service';
import { CajaChicaInterface } from 'src/app/models/CajaChica';
import { DataBaseService } from 'src/app/services/data-base.service';
import { StorageService } from 'src/app/services/storage.service';

@Component({
  selector: 'app-lista-ingreso-egreso',
  templateUrl: './lista-ingreso-egreso.page.html',
  styleUrls: ['./lista-ingreso-egreso.page.scss'],
})
export class ListaIngresoEgresoPage implements OnInit {
  sede =  this.storage.datosAdmi.sede;
  cajaChica = false;
  datosCaja: CajaChicaInterface;
  fechaActualFormateado = formatDate(new Date(), 'dd-MM-yyyy', 'en');
  listaIngresoEgreso = [];
  rol = this.storage.datosAdmi.rol;

  constructor( private menuCtrl: MenuController,
    private storage: StorageService,
    private globalSrv: GlobalService,
    private popoverCtrl: PopoverController,
    private alertController: AlertController,
    private dataApi: DataBaseService,) {
      console.log(this.fechaActualFormateado);
     }

  ngOnInit() {
    this.menuCtrl.enable(true);
    this.consultaIngresoEgresoCajaChica();
  
  }
    ionViewDidEnter() {
      this.dataApi.validarCajaChicaVendedor('Aperturado', this.storage.datosAdmi.dni).then(data => {
        //console.log('CAJA, ', data);
        if (data && data.length) {
          this.cajaChica = true;
          this.datosCaja = data[0];
        } else {
          this.cajaChica = false;
        }
      });
    }

  consultaIngresoEgresoCajaChica (){
    return this.dataApi.obtenerIngresoEgresoDia(this.sede.toLowerCase(), this.fechaActualFormateado).then( (snapshot: any) => {
      console.log('datos ingresos', snapshot);
      if(snapshot.length === 0){
        this.listaIngresoEgreso = []
      }else {
        this.listaIngresoEgreso = snapshot;
        console.log(this.listaIngresoEgreso);
      }
  })}

  async CambiarTipoPago(ev, ingresoEgreso){
    console.log('popover comprobante');
    // this.generarComprobante(venta, typoAccion);
    const popover = await this.popoverCtrl.create({
      component: PopoverMetodosPagoComponent,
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
      switch (data.action.tipo) {
        case 'yape': console.log('yape'); this.confirmarMetodoPago(ingresoEgreso,data.action.tipo) ; break;
        case 'tarjeta': console.log('tarjeta'), this.confirmarMetodoPago(ingresoEgreso,data.action.tipo);  break;
        case 'efectivo': console.log('efectivo'), this.confirmarMetodoPago(ingresoEgreso,data.action.tipo);  break;
      }
    }
  }
  async confirmarMetodoPago(ingresoEgreso, typoAccion: string) {
    console.log('venta', ingresoEgreso)
    const alert = await this.alertController.create({
      cssClass: 'my-custom-class',
      header: 'Confirme',
      message: 'Esta seguro de  cambiar el <strong>'+ ingresoEgreso.tipo
      +'</strong>  con monto de s/. <strong>'+ingresoEgreso.monto.toFixed(2) +'</strong>  de <strong>'+ ingresoEgreso.tipoPago+ '</strong> a <strong>'+typoAccion.toUpperCase()+ '</strong> ?',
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
            this.UpdateMetodoPago(ingresoEgreso,typoAccion);
          }
        }
      ]
    });

    await alert.present();
  }
  async UpdateMetodoPago(ingresoEgreso, New_metPago: string){
    const fecha  = formatDate(new Date(), 'dd-MM-yyyy', 'en');
    await this.dataApi.actualizarVentaMetodoPagoIngresoEgreso( this.sede,fecha,ingresoEgreso.id, New_metPago ).then(() => {
      console.log('se actualizó bien');
      this.globalSrv.presentToast('Se actualizó correctamente los datos',{color:'success'})
      // console.log('Actualizado: ', producto.nombre, ' de ', producto.cantStock, ' a ', cantidad);
    }).catch(err => this.globalSrv.presentToast('No se pudo actualizar  los datos',{color:'danger'}));

  }

  
  

}
