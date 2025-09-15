import { Component, OnInit, ViewChild } from '@angular/core';
import { IonSlides, MenuController, ModalController } from '@ionic/angular';
import { GlobalService } from 'src/app/global/global.service';
import { ModalAgregarTipoLunaPage } from 'src/app/modals/modal-agregar-tipo-luna/modal-agregar-tipo-luna.page';
import { DataBaseService } from 'src/app/services/data-base.service';
import { StorageService } from 'src/app/services/storage.service';

@Component({
  selector: 'app-lista-lunas',
  templateUrl: './lista-lunas.page.html',
  styleUrls: ['./lista-lunas.page.scss'],
})
export class ListaLunasPage implements OnInit {
  @ViewChild('sliderRef')slider: IonSlides;
  sede =  this.storage.datosAdmi.sede.toLocaleLowerCase();
   valorSegment = 'monofocal';
    NroSlide = 0;
    listaMonofocal = [];
    listaBifocal = [];
    listaMultifocal = [];
    sinDatos;
    sinMonofocal: boolean;
    sinBifocal: boolean;
    sinMultifocal: boolean;
    loading;

  constructor( private menuCtrl: MenuController,
              private storage: StorageService,
              private servGlobal: GlobalService,
              private modalController: ModalController,
              private dataApi: DataBaseService,) { 
     this.menuCtrl.enable(true);
  }

  ngOnInit() {
    this.consultaDatos('monofocal');
  }
   segmentChanged(event) {
    this.valorSegment = event.detail.value;
    console.log(this.valorSegment);
    switch (this.valorSegment) {
      case 'monofocal': this.NroSlide = 0; this.consultaDatos(this.valorSegment); break;
      case 'bifocal': this.NroSlide = 1; this.consultaDatos(this.valorSegment); break;
      case 'multifocal': this.NroSlide = 2; this.consultaDatos(this.valorSegment); break;
      default:
        break;
    }
    this.slider.slideTo(this.NroSlide);
  }

  getNumSlide(slider) {
    slider.getActiveIndex().then(numero => {
      this.NroSlide = numero;
      switch (this.NroSlide) {
        case 0:
          this.valorSegment = 'monofocal'; break;
        case 1:
          this.valorSegment = 'bifocal';  break;
        case 2:
          this.valorSegment = 'multifocal';  break;
        default:
          break;
      }
    });
    document.getElementById(this.valorSegment).scrollIntoView({
      behavior: 'smooth',
      block: 'center',
      inline: 'center'
    });
  }
  async consultaDatos(tipo){
    console.log(tipo);
    if (tipo == 'monofocal'){
      await this.dataApi.obtenerListaTipoLuna(this.sede, tipo).then(data => {
      console.log(data);
      if (data.length) {
        this.listaMonofocal = data;
        this.sinMonofocal = false;
      } else {
        this.sinMonofocal = true;
        this.listaMonofocal = [];
      }
    });
    }
    if (tipo == 'bifocal'){
      await this.dataApi.obtenerListaTipoLuna(this.sede, tipo).then(data => {
      console.log(data);
      if (data.length) {
        this.listaBifocal = data;
        this.sinBifocal = false;
      } else {
        this.sinBifocal = true;
        this.listaBifocal = [];
      }
    });
    }
    if (tipo == 'multifocal'){
      await this.dataApi.obtenerListaTipoLuna(this.sede, tipo).then(data => {
      console.log(data);
      if (data.length) {
        this.listaMultifocal = data;
        this.sinMultifocal = false;
      } else {
        this.sinMultifocal = true;
        this.listaMultifocal = [];
      }
    });
    } 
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
  alertEliminarTipoLuna(dato){
    console.log('vamos a eliminar');
    console.log(dato);
    if(dato){
      this.servGlobal.crearAlertController('Estas seguro de eliminar <b>' +  dato.nombre + '</b> del tipo: <b>'+  dato.tipoLuna.toUpperCase(),
      'Eliminar', ()=>{
        console.log('vamos a eliminar yupi');
        this.dataApi.eliminarTipoLunaSede(this.sede, dato.id).then((data)=> {
          this.servGlobal.presentToast('Se eliminó la luna correctamente', {position:'top', color:'success'});
          console.log('eliminando.....')
        })
        .catch((err) => {this.servGlobal.presentToast('No se pudo eliminar la luna', {position:'top', color:'danger'});})
      })
    }else{
      this.servGlobal.presentToast('Elija un tipo de luna', {position:'top', color:'danger'});
    }
  }

}
