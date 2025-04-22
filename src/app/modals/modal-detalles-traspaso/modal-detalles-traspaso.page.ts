import { Component, Input, OnInit } from '@angular/core';
import { LoadingController, ModalController } from '@ionic/angular';
import { GlobalService } from 'src/app/global/global.service';
import { TraspasoInterface } from 'src/app/models/Compra';
import { DataBaseService } from 'src/app/services/data-base.service';
import { StorageService } from 'src/app/services/storage.service';

@Component({
  selector: 'app-modal-detalles-traspaso',
  templateUrl: './modal-detalles-traspaso.page.html',
  styleUrls: ['./modal-detalles-traspaso.page.scss'],
})
export class ModalDetallesTraspasoPage implements OnInit {
  @Input() dataModal: {
    itemTraspaso:TraspasoInterface,
    seEdita: boolean
      };
    dataTraspaso: TraspasoInterface;
    seEdita;
    datosAdmi = this.storage.datosAdmi;
    loading;
    ListaProductosExiste = [];
    ListaProductosNoExiste = [];

  constructor(private modalCtlr:ModalController,
                private loadingController: LoadingController,
                private servGlobal: GlobalService,
                private storage: StorageService,
                private dataApi: DataBaseService) {
    console.log('DATA MODAL CONSTRUCTOR', this.dataModal);
   }

   ngOnInit() {
    console.log('DATA MODAL ONINIT', this.dataModal);
    this.dataTraspaso = this.dataModal.itemTraspaso;
    if(this.dataTraspaso.fechaAceptacion === null){
      this.dataTraspaso.fechaAceptacion = ' ';

    }
    if(this.dataTraspaso.responsableAcepta === null){
      this.dataTraspaso.responsableAcepta = {
        nombre:' '
      }

    }
    this.seEdita = this.dataModal.seEdita;
    console.log('SEEDITA', this.seEdita,this.dataTraspaso);
    this.validarProducto(this.dataTraspaso.listaItemTraspaso);

  }

  cerrarModal(){
    this.modalCtlr.dismiss();
  }
  async generarTraspaso(){
    console.log('aqui se enviara a la base de datos');
    if(this.ListaProductosNoExiste.length){
      this.servGlobal.crearAlertController('Algunos productos <b>No Existen</b> al aceptar, se crearán productos nuevos. ¿Estas seguro de Aceptar el traspaso?', 'Aceptar',() =>{    
        this.ActualizarStock(); 
      })
    } else {
      this.servGlobal.crearAlertController('¿Estas seguro de Aceptar el traspaso?', 'Aceptar',() =>{    
        this.ActualizarStock();  
      })
    }
  }
  async updateAceptarTraslado(item: TraspasoInterface){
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
      estado: 'aceptado'      
    };
    this.dataApi.actualizarDatosTraslado(itemDeTraspaso).then(() => {
      this.servGlobal.presentToast('Traslado Aceptado', {color: 'success', duracion: 2000, position: 'top'});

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

  async ActualizarStock(){
    // AUMENTA PRODUTOS ENVIADOS
    if(this.ListaProductosNoExiste.length){ //EXISTE PRODUCTO?
      //agrega producto nuevo
      for (const element of this.ListaProductosNoExiste) { //AGREGA UN NUEVO EN SEDE DESTINO
        element.producto.cantStock = element.cantidad;

        console.log('producto Agregado', element.id,element.producto, this.dataTraspaso.sedeDestino);
        await this.dataApi.guardarProductoId(element.id,element.producto, this.dataTraspaso.sedeDestino);
        
      }
    }
     if(this.ListaProductosExiste.length){
      // actualiza stock de produtos existente
      for (const itemCompra of this.ListaProductosExiste) {
        console.log('producto actualizado', itemCompra);
        await this.dataApi.incrementarStockProducto(itemCompra.id, this.dataTraspaso.sedeDestino, itemCompra.cantidad);
      }
    }
    
    // REDUCE STOCK DE ALMACEN
    for (const itemCompra of this.dataTraspaso.listaItemTraspaso) {
      console.log('reduce stock de almacen', itemCompra);
      console.log('sede origen',this.dataTraspaso.sedeOrigen)      
      await this.dataApi.decrementarStockProducto(itemCompra.id, this.dataTraspaso.sedeOrigen, itemCompra.cantidad);
    }
    this.updateAceptarTraslado(this.dataTraspaso);
    this.cerrarModal();
  }

  async validarProducto(ListaProdTraspasar){
    for (const element of ListaProdTraspasar) {
      console.log(element);
      if(!element.producto.codigo){
        element.producto.codigo = null
      }
      await this.dataApi.validarProducto(element.producto.codigo, this.dataTraspaso.sedeDestino).then(snapshot => {
        if (snapshot.length) {
          console.log('producto encontrado',snapshot[0] );
          element.existe = 'SI';
          const prod ={
            id: snapshot[0].id,
            cantidad: element.cantidad,
            producto: snapshot[0]

          }
          console.log('datoFormateado',prod )
          this.ListaProductosExiste.push(prod)
  
        } else {
          element.existe = 'NO';
          console.log('producto NO encontrado', snapshot);
          this.ListaProductosNoExiste.push(element)
        }
      });
      
    }
    console.log(this.dataTraspaso.listaItemTraspaso)
    console.log('lista Existe', this.ListaProductosExiste);
    console.log('lista No Existe', this.ListaProductosNoExiste);
    
  }
 

}
