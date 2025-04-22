import { formatDate } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { LoadingController, MenuController, ModalController } from '@ionic/angular';
import * as moment from 'moment';
import { GlobalService } from 'src/app/global/global.service';
import { ModalDetallesTraspasoPage } from 'src/app/modals/modal-detalles-traspaso/modal-detalles-traspaso.page';
import { TraspasoInterface } from 'src/app/models/Compra';
import { BuscadorService } from 'src/app/services/buscador.service';
import { DataBaseService } from 'src/app/services/data-base.service';
import { StorageService } from 'src/app/services/storage.service';

@Component({
  selector: 'app-lista-traspasos',
  templateUrl: './lista-traspasos.page.html',
  styleUrls: ['./lista-traspasos.page.scss'],
})
export class ListaTraspasosPage implements OnInit {
  sede = this.storage.datosAdmi.sede.toLocaleLowerCase();  
  datosAdmi = this.storage.datosAdmi;
  listaDeTraspasos: TraspasoInterface[] = [];
  loading;
  sinDatos: boolean;
  constructor(
    private dataApi: DataBaseService,
        private storage: StorageService,
        private modalCtlr: ModalController,
        private menuCtrl: MenuController,
        private servGlobal: GlobalService,
        private loadingController: LoadingController,
        private router: Router
  ) {
    this.obtenerTraspasosSedes(this.sede);
    // if(this.sede == 'almacen'){
    //   this.obtenerTraspasosAlmacen();
    // }
    // else {
      
    // }
   
   }

  ngOnInit() {
    this.menuCtrl.enable(true);
    console.log(this.sede);
  }
  // obtenerTraspasosAlmacen(){
  //   this.dataApi.obtenerListaTraspasos().subscribe(data => {
  //     if (data.length) {
  //       this.sinDatos = false;
        
  //       for (const element of data) {
  //         console.log(element.fechaDeEmision, typeof element.fechaDeEmision);
  //         element.fechaDeEmision = new Date(moment.unix(element.fechaDeEmision.seconds).format('D MMM YYYY H:mm'));
  //         element.fechaDeEmision = formatDate(element.fechaDeEmision, 'dd-MM-yyyy', 'en');                 
  //       }
  //       this.listaDeTraspasos = data;
  //     }else {
  //       this.sinDatos = true;
  //     }
  //   });
  // }
  obtenerTraspasosSedes(sede:string){
    console.log('lista de traspasos por sede', this.sede);
    this.dataApi.obtenerListaTraspasoSede(sede).subscribe(data => {
      console.log(this.listaDeTraspasos);
      if (data.length) {
        for (const element of data) {
          console.log(element.fechaDeEmision,typeof element.fechaDeEmision) ;
          element.fechaDeEmision = new Date(moment.unix(element.fechaDeEmision.seconds).format('D MMM YYYY H:mm'));
          element.fechaDeEmision = formatDate(element.fechaDeEmision, 'dd-MM-yyyy', 'en');                  
          
          if(element.fechaAceptacion){
            element.fechaAceptacion = new Date(moment.unix(element.fechaAceptacion.seconds).format('D MMM YYYY H:mm'));
            element.fechaAceptacion = formatDate(element.fechaAceptacion, 'dd-MM-yyyy', 'en');

          }              
        }
        this.listaDeTraspasos = data;
        this.sinDatos = false;
      }else {
        this.sinDatos = true;
      }
    });
  }
  AceptarTraslado(itemTraslado: TraspasoInterface){
    console.log(itemTraslado);
    this.AbrilModalDetalles(itemTraslado, true);
  }
  verDetallesTraslado(itemTraslado: TraspasoInterface){
    console.log(itemTraslado);
    this.AbrilModalDetalles(itemTraslado, false);
  }
  async AbrilModalDetalles(item: TraspasoInterface, valor: boolean){
    console.log('ITEM DE COMPRA EN COMPRAS', item);
              const modal =  await this.modalCtlr.create({
                component: ModalDetallesTraspasoPage,
                // cssClass: 'modal-fullscreen',
                componentProps: {
                  dataModal: {itemTraspaso: item, seEdita:valor},
                  
                }
              });
              await modal.present();

  }
  // async updateAceptarTraslado(item: TraspasoInterface){
  //   //this.comprando = true;
  //   await this.presentLoading('Actualizando datos de Traslado...');
  //   console.log(item.id);
  //   const itemDeTraspaso:TraspasoInterface = {
  //     id: item.id,
  //     fechaAceptacion: new Date(),
  //     responsableAcepta: {
  //       id:this.datosAdmi.id,
  //       dni: this.datosAdmi.dni,
  //       nombre:this.datosAdmi.nombre,
  //       apellidos:this.datosAdmi.apellidos
  //     },
  //     estado: 'aceptado'      
  //   };
  //   this.dataApi.actualizarDatosTraslado(itemDeTraspaso).then(() => {
  //     this.servGlobal.presentToast('Traslado Aceptado', {color: 'success', duracion: 2000, position: 'top'});
  //     //this.comprando = false;
  //     this.loading.dismiss();
  //     //this.router.navigate(['/lista-de-compras']);
  //   }).catch( () => {
  //     this.servGlobal.presentToast('No se pudo rechazar el traslado, intentelo nuevamente.', {color: 'danger', duracion: 2000, position: 'top'});
  //     //this.comprando = false;
  //     this.loading.dismiss();
  //   });
    

  // }


  RechazarTraslado(itemTraslado){    
    this.servGlobal.crearAlertController('¿Está seguro de <b>Rechazar</b> los productos Trasladados?', 'Aceptar',
      () => this.updateRechazarTraslado(itemTraslado))
  }
  
  async updateRechazarTraslado(item){
    //this.comprando = true;
    await this.presentLoading('Actualizando datos de Traslado...');
    console.log(item.id);
    const itemDeTraspaso:TraspasoInterface = {
      id: item.id,
      fechaAceptacion: new Date(),
      responsableAcepta: {
        id:this.datosAdmi.id,
        dni: this.datosAdmi.dni,
        nombre:this.datosAdmi.nombre,
        apellidos:this.datosAdmi.apellidos
      },
      estado: 'rechazado'      
    };
    this.dataApi.actualizarDatosTraslado(itemDeTraspaso).then(() => {
      this.servGlobal.presentToast('Traslado Rechazado', {color: 'success', duracion: 2000, position: 'top'});
      //this.comprando = false;
      this.loading.dismiss();
      //this.router.navigate(['/lista-de-compras']);
    }).catch( () => {
      this.servGlobal.presentToast('No se pudo rechazar el traslado, intentelo nuevamente.', {color: 'danger', duracion: 2000, position: 'top'});
      //this.comprando = false;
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
  BorrarTraslado(itemTraspaso){    
    this.servGlobal.crearAlertController('¿Está seguro de <b>Borrar</b> el traslado?', 'Aceptar',
      () => {
        this.dataApi.eliminarTraspaso(itemTraspaso.id).then(()=>{
          this.servGlobal.presentToast('Traspaso Eliminado', {color: 'success', duracion: 2000, position: 'top'});
        }).catch(()=>{
          this.servGlobal.presentToast('No se pudo eliminar Traspaso', {color: 'danger', duracion: 2000, position: 'top'});
        })

      })
  }

}
