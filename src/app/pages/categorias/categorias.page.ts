import { Component, OnInit } from '@angular/core';
import { MenuController, ModalController, AlertController, LoadingController } from '@ionic/angular';
import { DbDataService } from 'src/app/services/db-data.service';
import { CategoriaInterface } from '../../models/CategoriaInterface';
import { StorageService } from '../../services/storage.service';
import { Router } from '@angular/router';
import { DataBaseService } from '../../services/data-base.service';
import { GlobalService } from '../../global/global.service';
import { ModalAgregarCategoriasPage } from '../../modals/modal-agregar-categorias/modal-agregar-categorias.page';
import { GENERAL_CONFIG } from '../../../config/apiPeruConfig';
import { EditarCategoriaPage } from 'src/app/modals/editar-categoria/editar-categoria.page';

@Component({
  selector: 'app-categorias',
  templateUrl: './categorias.page.html',
  styleUrls: ['./categorias.page.scss'],
})
export class CategoriasPage implements OnInit {
  logo = GENERAL_CONFIG.datosEmpresa.logo;
  sede = this.storage.datosAdmi.sede;
  listaDeCategorias: CategoriaInterface[] = [];
  listaProductosBorrar = [];
  sinDatos: boolean;
  textoBuscar = '';
  loading;
  constructor(
    private menuCtrl: MenuController,
    private dataApi: DataBaseService,
    private storage: StorageService,
    private router: Router,
    private modalCtlr: ModalController,
    private servGlobal: GlobalService,
    private alertController: AlertController,
    private loadingController: LoadingController
  
    ) {
    this.menuCtrl.enable(true);
   }

  ngOnInit() {
    this.ObtenerCategorias();
  }

  // Obtener lista de productos
  ObtenerCategorias(){
    this.dataApi.obtenerListaCategorias(this.sede).subscribe(data => {
      console.log(data);
      if (data.length) {
        this.listaDeCategorias = data;
        this.sinDatos = false;
      } else {
        this.sinDatos = true;
        this.servGlobal.presentToast('Posible error de conexion', {color: 'danger', duracion: 2000});
      }
    });
  }
 

  irListaProductos(categoria: string) {
    console.log('ojo', categoria, this.sede);
    this.router.navigate(['/productos-lista', categoria, this.sede]);
  }


  buscarCategoria(event) {
    const texto = event.target.value;
    this.textoBuscar = texto;
  }

  async abrirModalNuevaCategoria(){

    const modal =  await this.modalCtlr.create({
      component: ModalAgregarCategoriasPage,
      // cssClass: 'modal-fullscreen',
      componentProps: {
        sede: this.sede,
      }
    });

    await modal.present();
  }

  async alertEliminarCategoria(categoria: CategoriaInterface) {
    this.obtenerProductos(categoria.categoria);
    const alert = await this.alertController.create({
      cssClass: 'my-custom-class',
      header: 'Alerta',
      message: '¿Está seguro que desea eliminar la categoria? Recordarle que tambien se borrarán los productos que son de la Categoria',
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
          text: 'Eliminar',
          handler: () => {
            this.eliminarCat(categoria.id);
            this.eliminarProductos();

          }
        }
      ]
    });
    await alert.present();
  }


  eliminarCat(id: string) {
    console.log(id);
    this.dataApi.eliminarCategoria(id, this.sede).then(res => {
      console.log(res);
      this.servGlobal.presentToast('Categoria eliminada', {color: 'success', duracion: 2000});
    }).catch(err => {
      this.servGlobal.presentToast('No se pudo eliminar la categoria, error: ' + err, {color: 'danger', duracion: 2000});
    });
  }
  async presentModalEditarCategoria(cat) {
    const modal = await this.modalCtlr.create({
      component: EditarCategoriaPage,
      cssClass: 'modal-fullscreen'  ,

      componentProps: {
        sede: this.sede,
        dataCat: cat,
      }
    });
    await modal.present();

    // const { data } =  await modal.onWillDismiss();
    // if (data) {
    //   this.dataApi2.actualizarProducto(data.producto).then(() => {
    //     this.srvGlobal.presentToast('Producto se actualizó correctamente', {color: 'success'});
    //   }).catch(() => {
    //     this.srvGlobal.presentToast('Producto no se actualizó', {color: 'danger'});

    //   });
    // }
  }
  obtenerProductos(categoria: string){
    this.dataApi.ObtenerProductosCategoria(this.sede, categoria).subscribe(datos => {
      console.log(datos);
      this.listaProductosBorrar =  datos;
   
    });
  }
  async eliminarProductos(){
    await this.presentLoading('Eliminando los productos de la categoria');
    for (const item of this.listaProductosBorrar) {
      console.log('eliminando',item);
      this.dataApi.eliminarProducto(item.id, this.sede).then(res => {
        console.log(res);
      }).catch(err => {
      });
      
    }
    this.loading.dismiss();
    this.servGlobal.presentToast('Se borraron  la categoría y los productos', {color: 'success', position: 'top'});
  }
  async presentLoading(mensaje: string) {
    this.loading = await this.loadingController.create({
      cssClass: 'my-custom-class',
      message: mensaje,
      duration: 10000
    });
    await this.loading.present();
  }

}
