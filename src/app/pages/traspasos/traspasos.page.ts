import { Component, OnInit } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { LoadingController, MenuController, ModalController } from '@ionic/angular';
import { GlobalService } from 'src/app/global/global.service';
import { EditarProductoPage } from 'src/app/modals/editar-producto/editar-producto.page';
import { ModalAgregarProductoPage } from 'src/app/modals/modal-agregar-producto/modal-agregar-producto.page';
//import { ModalEditarItemCompraPage } from 'src/app/modals/modal-editar-item-compra/modal-editar-item-compra.page';
import { ModalEditarItemTraspasoPage } from 'src/app/modals/modal-editar-item-traspaso/modal-editar-item-traspaso.page';
import { ItemDeTraspasoInterface, TraspasoInterface } from 'src/app/models/Compra';
import { ProductoInterface } from 'src/app/models/ProductoInterface';
import { BuscadorService } from 'src/app/services/buscador.service';
import { DataBaseService } from 'src/app/services/data-base.service';
import { EditarTraspasoService } from 'src/app/services/editar-traspaso.service';
import { StorageService } from 'src/app/services/storage.service';

@Component({
  selector: 'app-traspasos',
  templateUrl: './traspasos.page.html',
  styleUrls: ['./traspasos.page.scss'],
})
export class TraspasosPage implements OnInit {

  sede = this.storage.datosAdmi.sede.toLocaleLowerCase();
  
  datosAdmi = this.storage.datosAdmi;
  sedeDestino = 'andahuaylas';
  // Datos del buscador
  buscando = false;
  
  
  listaDeProductosObservada: ProductoInterface[] = [];
  listaDeProductos: ProductoInterface[] = [];
  productSelect: ProductoInterface = null;
  formItemDeCompras: FormGroup;
  compra: TraspasoInterface = {};
  loading;
   // COMPRA
    ACTUALIZAR_COMPRA = false;
    compraAserActualizada: TraspasoInterface = {};

  // lista productos
   listaItemsDeCompra: ItemDeTraspasoInterface[] = [];

  constructor(          private dataApi: DataBaseService,
                        private storage: StorageService,
                        private modalCtlr: ModalController,
                        private menuCtrl: MenuController,
                        private editTraspaso: EditarTraspasoService,
                        private globalService: GlobalService,
                        private buscadorService: BuscadorService,
                        private loadingController: LoadingController,
                        private router: Router
  ) { 
    this.obtenerProductos();
    this.formItemDeCompras = this.createFormTraspaso();
  }

  ngOnInit() {
    this.menuCtrl.enable(true);
    this.obtenerCompraFromService();

  if (Object.entries(this.compra).length !== 0){
    this.ACTUALIZAR_COMPRA = true;
    this.listaItemsDeCompra = this.compra.listaItemTraspaso;
  }
  }


  obtenerCompraFromService(){
    this.compra = {...this.editTraspaso.getTraspaso()};
    console.log('this compras',this.compra);
    /** Utilizando el patron prototype */
    this.compraAserActualizada = JSON.parse(JSON.stringify(this.editTraspaso.getTraspaso()));
    this.editTraspaso.setTraspaso({});
  }


  obtenerProductos(){
    this.dataApi.obtenerListaProductos(this.sede).subscribe(data => {
      this.listaDeProductosObservada = data;
      this.listaDeProductos = data;
    });
  }
    createFormTraspaso(){
      return new FormGroup({
        sedeTraspaso: new FormControl('', [Validators.required]),
              });
    }
    get sedeTraspaso() { return this.formItemDeCompras.get('sedeTraspaso'); }

    /* -------------------------------------------------------------------------- */
     /*                                 Buscador                                   */
  /* -------------------------------------------------------------------------- */
  buscador(ev: any){
    this.buscando = true;

    const target = ev.detail.value;

    if (target.length) {
      this.buscadorService.Buscar(target).then( data => this.listaDeProductos = data);
    } else  {
      this.listaDeProductos = this.listaDeProductosObservada;
    }
  }

  limpiarBuscador() {
    this.buscando = false;
  }
      /*                     PRODUCTOS: AGREGAR Y ACTUALIZAR                        */
      /* -------------------------------------------------------------------------- */
    
      async modalNuevoProducto(){
    
        const modal =  await this.modalCtlr.create({
          component: ModalAgregarProductoPage,
          cssClass: 'modal-fullscreen'
        });
    
        await modal.present();
      }
    
      async modalEditarProducto(producto: ProductoInterface) {
        const modal = await this.modalCtlr.create({
          component: EditarProductoPage,
          cssClass: 'modal-fullscreen',
          componentProps: {
            dataProducto: producto,
          }
        });
        await modal.present();
    
        const { data } =  await modal.onWillDismiss();
        if (data) {
          this.dataApi.actualizarProducto(data.producto).then(() => {
            this.globalService.presentToast('Producto se actualizó correctamente', {color: 'success'});
          }).catch(() => {
            this.globalService.presentToast('Producto no se actualizó', {color: 'danger'});
    
          });
        }
      }
        /* -------------------------------------------------------------------------- */
        /* -------------------------------------------------------------------------- */
        /* -------------------------------------------------------------------------- */
        // AGREGAR NUEVO ITEM A COMPRA
      
        async modalAgregarItemDeCompra(item: ProductoInterface){
          const itemDeCompra: ItemDeTraspasoInterface= {
            producto: item,
           // descuento: 0,
            // cantidad: 0,
            id: item.id,
            // pu_compra: 0,
            //totalCompraxProducto: 0
          };
          console.log('ADD ITEM', itemDeCompra);
          const modal =  await this.modalCtlr.create({
            component: ModalEditarItemTraspasoPage,
            // cssClass: 'modal-fullscreen',
            componentProps: {
              dataModal: {itemCompra: itemDeCompra}
            }
          });
          await modal.present();
      
          const {data} = await modal.onDidDismiss();
          if (data){
            console.log(data);
            this.listaItemsDeCompra.push(data.itemCompraModicado);
            //this.calcularTotalaPagar();
            this.globalService.presentToast('Producto agregado', {duracion: 500});
            // this.actualizarItemEnListaItemCompra(data.itemCompraModicado);
          }
        }
      
        /* -------------------------------------------------------------------------- */
        /*                         modal editar itemDeCompra                          */
        /* -------------------------------------------------------------------------- */
      
        async modalEditarItemDeCompra(itemDeCompra: ItemDeTraspasoInterface){
          console.log('ITEM DE COMPRA EN COMPRAS', itemDeCompra);
          const modal =  await this.modalCtlr.create({
            component: ModalEditarItemTraspasoPage,
            // cssClass: 'modal-fullscreen',
            componentProps: {
              dataModal: {itemCompra: itemDeCompra}
            }
          });
          await modal.present();
      
          const {data} = await modal.onDidDismiss();
          if (data){
            this.actualizarItemEnListaItemCompra(data.itemCompraModicado);
          }
        }
      
        async actualizarItemEnListaItemCompra(itemCompraModificado: ItemDeTraspasoInterface ){
          let index = 0;
          for (const itemDeCompra of this.listaItemsDeCompra) {
            if (itemDeCompra.id === itemCompraModificado.id){
              this.listaItemsDeCompra[index] = itemCompraModificado;
              break;
            }
            index++;
          }
          //this.calcularTotalaPagar();
        }
      
        /* -------------------------------------------------------------------------- */
        /* -------------------------------------------------------------------------- */
        /* -------------------------------------------------------------------------- */
        async presentLoading(mensaje: string) {
          this.loading = await this.loadingController.create({
            cssClass: 'my-custom-class',
            message: mensaje,
            duration: 10000
          });
          await this.loading.present();

        }

        async generarTraspaso(){
          console.log('sede destino:', this.sedeDestino);
          console.log('lista:', this.listaItemsDeCompra);
          if(this.sedeDestino === this.sede){
            this.globalService.presentToast('No se puede realizar traspaso a  la misma Sede.', {color: 'danger', position: 'top'});
          }else {
            this.globalService.crearAlertController('¿Está seguro de enviar productos a <b>' +  this.sedeDestino.toLocaleUpperCase() +' </b>', 'Aceptar',
            async () => {
              if(this.listaItemsDeCompra.length){
                await this.presentLoading('Generando Traspaso...');
                this.GuardarTraspasoenBd();  
            }
            else{
              this.globalService.presentToast('Ingrese productos a traspasar', {color: 'danger'});
            }
            }) 

          }
           
        }
        async GuardarTraspasoenBd(){
          const itemDeTraspaso:TraspasoInterface = {
            listaItemTraspaso: this.listaItemsDeCompra,
            sedeDestino:this.sedeDestino,
            sedeOrigen: this.sede,
            fechaAceptacion: null,
            fechaDeEmision:new Date() ,
            responsableAcepta:null,
            responsableEnvio: {
              id:this.datosAdmi.id,
              dni: this.datosAdmi.dni,
              nombre:this.datosAdmi.nombre,
              apellidos:this.datosAdmi.apellidos
            },
            estado: 'pendiente'
            
          };
          console.log(' datos a ingresar', itemDeTraspaso);
          this.dataApi.guardarTraspaso(itemDeTraspaso).then((Id) => {
            if (Id){
              this.limpiarListaDeCompras();
              this.globalService.presentToast('Se guardó el traspaso con éxito', {color: 'success', position: 'top'});
              this.loading.dismiss();
            } else {
              this.globalService.presentToast('El traspaso no se realizó.', {color: 'danger', position: 'top'});
              this.loading.dismiss();
            }
          }).catch( err => {
            console.log(err);
            this.globalService.presentToast('El traspaso no se realizó.', {color: 'danger',  position: 'top'});
            this.loading.dismiss();
          });
          
        }
        cambiarSede(ev){
          console.log(ev.detail.value)
          this.sedeDestino = ev.detail.value;

        }

        /* -------------------------------------------------------------------------- */
        /*                      formulario de item de compras                         */
        /* -------------------------------------------------------------------------- */
      
        // createFormCompras(){
        //   return new FormGroup({
        //     nombre: new FormControl('', [Validators.required]),
        //     descripcion: new FormControl('', []),
        //     cantidad: new FormControl('', [Validators.required, Validators.pattern('^[0-9]*$')]),
        //     pu_compra: new FormControl('', [Validators.required, Validators.pattern('^[0-9]*\.?[0-9]*$')]),
        //     descuento: new FormControl('', [Validators.pattern('^[0-9]*\.?[0-9]*$')])
        //   });
        // }
      
        // updateFormCompras(productSelect: ProductoInterface){
        //   return new FormGroup({
        //     nombre: new FormControl(productSelect.nombre, [Validators.required]),
        //     descripcion: new FormControl(productSelect.descripcionProducto ? productSelect.descripcionProducto : 'No hay descripcion', []),
        //     cantidad: new FormControl('', [Validators.required, Validators.pattern('^[0-9]*$')]),
        //     pu_compra: new FormControl('', [Validators.required, Validators.pattern('^[0-9]*\.?[0-9]*$')]),
        //     descuento: new FormControl('', [Validators.pattern('^[0-9]*\.?[0-9]*$')])
        //   });
        // }
      
        // editFormCompras(itemCompra: ItemDeTraspasoInterface){
        //   return new FormGroup({
        //     nombre: new FormControl(itemCompra.producto.nombre, [Validators.required]),
        //     descripcion: new FormControl(itemCompra.producto.descripcionProducto, []),
        //     cantidad: new FormControl(itemCompra.cantidad, [Validators.required, Validators.pattern('^[0-9]*$')]),
           
        //   });
        // }
      
        // get nombre() { return this.formItemDeCompras.get('nombre'); }
        // get descripcion() { return this.formItemDeCompras.get('descripcion'); }
        // get pu_compra() { return this.formItemDeCompras.get('pu_compra'); }
        // get cantidad() { return this.formItemDeCompras.get('cantidad'); }
        // get descuento() { return this.formItemDeCompras.get('descuento'); }
      
        /* -------------------------------------------------------------------------- */
        /* -------------------------------------------------------------------------- */
        /* -------------------------------------------------------------------------- */
    
    
    
      /* -------------------------------------------------------------------------- */
      /*                                  cleaners                                  */
      /* -------------------------------------------------------------------------- */
      limpiarProductSelect(){
        this.productSelect = null;
      }
    
      limpiarListaDeCompras(){
        this.listaItemsDeCompra = [];
        //this.calcularTotalaPagar();
      }
    
      limpiarFormCompra() {
        this.productSelect = null;
       // this.formItemDeCompras = this.createFormCompras();
      }
      /* -------------------------------------------------------------------------- */
      /* -------------------------------------------------------------------------- */
      /* -------------------------------------------------------------------------- */
      /**
   * @objetivo : Eliminar un item de ListaItemsDeCompra
   */
  eliminarItemDeCompra(idItemCompra: string){
    let index = 0;

    if (this.listaItemsDeCompra.length) {

      for (const itemDeCompra of this.listaItemsDeCompra) {
        if (idItemCompra === itemDeCompra.id){
            console.log('quitar producto', index);
            this.listaItemsDeCompra.splice(index, 1);
            break;
        }
        index++;
      }
    }
    //this.calcularTotalaPagar();
  }
    
    
  

}
