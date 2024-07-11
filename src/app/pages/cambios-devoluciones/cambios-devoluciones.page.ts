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
  //productos: ProductoInterface[] = null;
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
  
  
  async buscador(ev){
    this.buscando = true;

    const target = ev.detail.value;

    if (target.length) {
      if (this.buscarCodigoBarra) {
        this.buscadorService.BuscarV1(target).then( data => {
          console.log(data);
          if (data.length){
            console.log('sssssssssssssssssssssssssssssssssssssssssssssssssssssss');
                //this.AgregarItemDeVenta(this.productos[0]);
                this.producto1 = data[0]; 
          } else {
            this.focusLimpio();
            this.producto1 = null;
            this.servGlobal.presentToast('No se encontro el producto', {color: 'danger'});
          }
          this.buscando = false;
        });
      } else {
        this.buscadorService.BuscarV1(target).then( data => {
          console.log(data);
          if (data.length){
            this.producto1 = data[0]; 
               
            console.log(data[0])
          } else {
            this.focusLimpio();
            this.producto1 = null;
            this.servGlobal.presentToast('No se encontro el producto', {color: 'danger'});
          }
          this.buscando = false;
        });
      }
    } else {
      this.producto1 = null;
      this.buscando = null;
    }
  }
  async buscador2(ev){
    this.buscando = true;

    const target = ev.detail.value;

    if (target.length) {
      if (this.buscarCodigoBarra) {
        this.buscadorService.BuscarV1(target).then( data => {
          console.log(data);
          if (data.length){
            this.producto2 = data[0]; 
  
          } else {
            this.focusLimpio1();
            this.producto2 = null;
            this.servGlobal.presentToast('No se encontro el producto', {color: 'danger'});
          }
          this.buscando = false;
        });
      } else {
        this.buscadorService.BuscarV1(target).then( data => {
          console.log(data);
          if (data.length){
            console.log('sssssssssssssssssssssssssssssssssssssssssssssssssssssss');
                //this.AgregarItemDeVenta(this.productos[0]);
                this.producto2 = data[0];               
                console.log(data[0])
          } else {
            this.focusLimpio1();
            this.producto2 = null;
            this.servGlobal.presentToast('No se encontro el producto', {color: 'danger'});
          }
          this.buscando = false;
        });
      }
    } else {
      this.producto2 = null;
      this.buscando = null;
    }
  }
  focusLimpio() {
    console.log('limpiando datos');
    this.limpiarBuscador();
    this.search.value = null;
    this.search.setFocus();
  }
  limpiarBuscador() {
    this.buscando = null;
  }
  focusLimpio1() {
    console.log('limpiando datos 1');
    this.limpiarBuscador();
    this.search1.value = null;
    this.search1.setFocus();
  }
  async guardarCambios(){
    if(this.producto1 && this.producto2){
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
        console.log('rep', resp);

        await this.dataApi.incrementarStockProducto(formato.producto.id,'andahuaylas',1).then(res => {
          this.servGlobal.presentToast('Se incrementó el stock', {color: 'success'});
        }).catch(err => this.servGlobal.presentToast('No se pudo incrementar el stock', {color: 'danger'}));
  
        await this.dataApi.decrementarStockProducto(formato.cambio.id,'andahuaylas',1).then(res => {
          this.servGlobal.presentToast('Se redujo el stock', {color: 'success'});
        }).catch(err => this.servGlobal.presentToast('No se pudo incrementar el stock', {color: 'danger'}));
        })
        this.producto1 = null;
        this.producto2 = null;      
        this.servGlobal.presentToast('Se guardó cambio', {color: 'success', position: 'top'});    
    }
    else{
      this.servGlobal.presentToast('Ingrese producto', {color: 'danger'});
    }
  }
  

}
