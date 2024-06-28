import { formatDate } from '@angular/common';
import { Component, OnInit, ViewChild } from '@angular/core';
import { MenuController } from '@ionic/angular';
import { GlobalService } from 'src/app/global/global.service';
import { ProductoInterface } from 'src/app/models/ProductoInterface';
import { BuscadorService } from 'src/app/services/buscador.service';
import { DataBaseService } from 'src/app/services/data-base.service';
import { StorageService } from 'src/app/services/storage.service';

@Component({
  selector: 'app-cambios-devoluciones',
  templateUrl: './cambios-devoluciones.page.html',
  styleUrls: ['./cambios-devoluciones.page.scss'],
})
export class CambiosDevolucionesPage implements OnInit {
  sedes = this.storage.datosAdmi.sede;
  productos: ProductoInterface[] = null;
  producto1: any;
  producto2: any;
  sinDatos = false;
  listaDeCambios: any = [];
  buscando: boolean;
  buscarCodigoBarra = false;
  @ViewChild('search', {static: false}) search: any;
  @ViewChild('search1', {static: false}) search1: any;

  constructor(private menuCtrl: MenuController,
              private servGlobal: GlobalService,
              private buscadorService: BuscadorService,
              private dataApi: DataBaseService,
              private storage: StorageService,
  ) { 
    this.menuCtrl.enable(true);
  }

  ngOnInit() {
    this.ObtenerCambios();
  }
  ObtenerCambios(){
    console.log('cambios....')
    this.dataApi.obtenerListaCambios(this.sedes).subscribe(data => {
      console.log(data)
      if (data.length) {
        this.listaDeCambios = data;
        this.sinDatos = false;
      } else {
        this.sinDatos = true;
      }
    });
  }
  limpiarProducto(num){
    if(num == 1){
      this.producto1= null;
    }
    if(num == 2){
      this.producto2= null;
    }

  }
  toggleMenu() {
    const splitPane = document.querySelector('ion-split-pane');
    const windowWidth = window.innerWidth;
    const splitPaneShownAt = 992;
    const when = `(min-width: ${splitPaneShownAt}px)`;
    if (windowWidth >= splitPaneShownAt) {
      // split pane view is visible
      const open = splitPane.when === when;
      splitPane.when = open ? false : when;
    } else {
      // split pane view is not visible
      // toggle menu open
      const menu = splitPane.querySelector('ion-menu');
      return menu.open();
    }
  }
  //BUSCADOR
  
  async buscador(ev,num){
    console.log(num)
    this.buscando = true;

    const target = ev.detail.value;

    if (target.length) {
      if (this.buscarCodigoBarra) {
        this.buscadorService.BuscarV1(target).then( data => {
          console.log(data);
          if (data.length){
            this.productos = data;
  
            /** si todo es buscado por codigo de barra agregar */
            if (this.productos){
              if (this.productos.length){ //  && this.buscadorService.isFullStringoOrNamber(target) === 'allNumber' && target.length >= 5 
                console.log('sssssssssssssssssssssssssssssssssssssssssssssssssssssss');
                //this.AgregarItemDeVenta(this.productos[0]);
                if(num==1){
                  this.producto1 = this.productos[0];                  
                  this.focusLimpio();
                }if(num ==2){
                  this.producto2 = this.productos[0];
                  this.focusLimpio1();
                }
                console.log(this.productos[0])
              }
            }
          } else {
            this.focusLimpio();
            this.focusLimpio1();
            this.productos = null;
            this.servGlobal.presentToast('No se encontro el producto', {color: 'danger'});
          }
          this.buscando = false;
        });
      } else {
        this.buscadorService.BuscarV1(target).then( data => {
          console.log(data);
          if (data.length){
            this.productos = data;
  
            /** si todo es buscado por codigo de barra agregar */
            if (this.productos){
              if (this.productos.length){ //  && this.buscadorService.isFullStringoOrNamber(target) === 'allNumber' && target.length >= 5 
                console.log('sssssssssssssssssssssssssssssssssssssssssssssssssssssss');
                //this.AgregarItemDeVenta(this.productos[0]);
                if(num==1){
                  this.producto1 = this.productos[0]; 
                this.focusLimpio();
                }if(num ==2){
                  this.producto2 = this.productos[0];
                this.focusLimpio1();
                }
                console.log(this.productos[0])
              }
            }
          } else {
            this.focusLimpio();
            this.focusLimpio1()
            this.productos = null;
            this.servGlobal.presentToast('No se encontro el producto', {color: 'danger'});
          }
          this.buscando = false;
        });
      }
    } else {
      this.productos = null;
      this.buscando = null;
    }
  }
  focusLimpio() {
    this.limpiarBuscador();
    this.productos = null;
    this.search.value = null;
    this.search.setFocus();
  }
  limpiarBuscador() {
    this.buscando = null;
  }
  focusLimpio1() {
    this.limpiarBuscador();
    this.productos = null;
    this.search1.value = null;
    this.search1.setFocus();
  }
  limpiarBuscador1() {
    this.buscando = null;
  }
  async guardarCambios(){
    if(this.producto1 || this.producto2){
      console.log(this.producto1); 
      console.log(this.producto2); 
      const formato = {
        producto: {
          id: this.producto1.id,
          nombre: this.producto1.nombre
        },
        cambio: {
          id: this.producto2.id,
          nombre: this.producto2.nombre
        },
        fechaRegistro: formatDate(new Date(), 'dd-MM-yyyy', 'en')
        
       }
      await this.dataApi.guardarCambioProducto(formato, this.sedes).then(async resp => {
        console.log('guardando cambios');
        this.servGlobal.presentToast('Se guardó cambio', {color: 'success'});
        })
        await this.dataApi.incrementarStockProducto(this.producto1.id,'andahuaylas',1).then(res => {
          this.servGlobal.presentToast('Se incrementó el stock', {color: 'success'});
        }).catch(err => this.servGlobal.presentToast('No se pudo incrementar el stock', {color: 'danger'}));
  
        await this.dataApi.decrementarStockProducto(this.producto2.id,'andahuaylas',1).then(res => {
          this.servGlobal.presentToast('Se redujo el stock', {color: 'success'});
        }).catch(err => this.servGlobal.presentToast('No se pudo incrementar el stock', {color: 'danger'}));
        this.focusLimpio();
        this.focusLimpio1();
        this.producto1 = null;
        this.producto2 = null;
      
    }
    else{
      this.servGlobal.presentToast('Ingrese producto', {color: 'danger'});
    }
  }
  

}
