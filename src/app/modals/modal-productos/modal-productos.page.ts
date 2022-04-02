import { Component, Input, OnInit, ViewChild } from '@angular/core';
import { ProductoInterface } from 'src/app/models/ProductoInterface';
import { BuscadorService } from 'src/app/services/buscador.service';
import { GlobalService } from 'src/app/global/global.service';
import { DataBaseService } from 'src/app/services/data-base.service';
import { StorageService } from 'src/app/services/storage.service';
import { ModalController } from '@ionic/angular';

@Component({
  selector: 'app-modal-productos',
  templateUrl: './modal-productos.page.html',
  styleUrls: ['./modal-productos.page.scss'],
})
export class ModalProductosPage implements OnInit {
  @Input() categoriaSelect;
  sede = this.storage.datosAdmi.sede.toLocaleLowerCase();

  @ViewChild('search', {static: false}) search: any;
  productos: ProductoInterface[] = null;
  buscando: boolean;
  categorias;
  sinCategorias;
  sinDatos;
  listaProductos = [];
  categoria: string;
  categoriaObservador;
  sinResultados: string;
  otroProducto = false;
  constructor(
    private buscadorService: BuscadorService,
    private servGlobal: GlobalService,
    private dataApi: DataBaseService,
    public storage: StorageService,
    private modalCtlr: ModalController
  ) { }

  ngOnInit() {
    this.dataApi.obtenerListaCategoriasMonturas(this.sede).subscribe(categorias => {
      if (categorias.length > 0) {
        this.categorias = categorias;
        console.log('CATS: ', this.categorias);
        this.sinCategorias = false;
      } else {
        this.sinCategorias = true;
      }
    });
    this.sinDatos = false;
    if (this.categoriaSelect) {
      this.categoria = this.categoriaSelect;
      this.listaProductosCategoria(this.categoria);
    }
  }

   // limpia el buscador
   limpiarBuscador() {
    this.buscando = null;
  }

  focusLimpio() {
    this.limpiarBuscador();
    this.productos = null;
    this.search.value = null;
    this.search.setFocus();
  }

  async buscador(ev){
    this.buscando = true;
    console.log('buscamos ', this.buscando);
    const target = ev.detail.value;

    if (target.length) {
      this.buscadorService.BuscarMontura(target).then( data => {
        console.log(data);
        if (data.length){
          this.productos = data;

          /** si todo es buscado por codigo de barra agregar */
          // if (this.productos){
          //   if (this.productos.length === 1 && this.buscadorService.isFullStringoOrNamber(target) === 'allNumber' && target.length >= 5 ){
          //     console.log('sssssssssssssssssssssssssssssssssssssssssssssssssssssss');
          //     this.AgregarItemDeVenta(this.productos[0]); // AGREGA A LA LISTA DE VENTA CUANDO EL CODIGO BUSCADO COINCIDE
          //     this.focusLimpio();
          //   }
          // }
        } else {
          this.productos = null;
          this.servGlobal.presentToast('No se encontro el producto', {color: 'danger'});
        }
        this.buscando = false;
      });
    } else {
      this.productos = null;
      this.buscando = null;
    }
  }

  listaProductosCategoria(categoria: string) {
    this.sinDatos = null;
    if (this.categoria !== categoria) {
      console.log('de cero');
      this.listaProductos = [];
    }
    this.categoria = categoria;
    // const propietario = this.storage.datosNegocio.correo;
    if (document.getElementById(this.categoria)) {
      document.getElementById(this.categoria).scrollIntoView({
        behavior: 'smooth',
        block: 'center',
        inline: 'center'
      });

    }

    this.categoriaObservador = this.dataApi.ObtenerProductosCategoria(this.sede, categoria);
    this.categoriaObservador.subscribe(datos => {
      console.log(datos);
      if (datos.length > 0) {
        this.listaProductos =  datos;
        this.sinDatos = false;
      } else {
        this.sinDatos = true;
      }
    });
  }

  async AgregarItemDeVenta(productoSelect: ProductoInterface){
    console.log(productoSelect);
    this.modalCtlr.dismiss({
      data: productoSelect
    });
    // try {
    //   let varianteSelected: VariantesInterface;
    //   let idProdItem: string = productoSelect.id;

    //   if (productoSelect.variantes && productoSelect.variantes.length) {
    //     const data = await this.presentPopoverVariantes(productoSelect);
    //     if (data.variante){
    //       varianteSelected = data.variante;
    //       console.log('%c⧭', 'color: #bfffc8', varianteSelected);
    //       idProdItem = `${productoSelect.id}-${varianteSelected.medida}`;

    //       console.log('%c%s', 'color: #731d6d', idProdItem);
    //     } else {
    //       return;
    //     }
    //   } else {
    //     /** variante por defecto */
    //     varianteSelected = {
    //       medida: productoSelect.medida,
    //       factor: 1,
    //       precio: parseFloat(`${productoSelect.precio}`) || 0
    //     };
    //   }

    //   let producExist = false;

    //   if (this.listaItemsDeVenta.length) {
    //     console.log('%c⧭', 'color: #997326', this.listaItemsDeVenta);
    //     for (const item of this.listaItemsDeVenta) {

    //       console.log('%c%s', 'color: #1d3f73', idProdItem, item.idProducto, Boolean(idProdItem === item.idProducto));
    //       if (idProdItem === item.idProducto){
    //           producExist = true;
    //           item.cantidad += 1;
    //           item.totalxprod = item.cantidad * varianteSelected.precio;
    //           break;
    //       }
    //     }
    //   }

    //   if (!producExist){
    //     const productoCreado = this.CrearItemDeVenta(productoSelect, varianteSelected);
    //     if (productoCreado){
    //       this.listaItemsDeVenta.unshift(productoCreado);
    //     }
    //   }

    //   this.calcularTotalaPagar();
    //   this.servGlobal.presentToast('Agregado a lista de venta', {icon: 'cart-outline', duracion: 500, position: 'top'});


    // } catch (error) {
    //   console.log('%cOCURRIO UN ERROR', 'color:white;background-color:red' , error);
    //   this.servGlobal.presentToast(error, {color: 'danger'});
    // }
  }

  cerrarModal() {
    this.modalCtlr.dismiss();
  }

  activarOtroProducto() {
    this.otroProducto = true;
  }

  agregarOtroProducto(nombre1: any, precio1: any) {
    console.log(nombre1.value, precio1.value);
    const nombre = nombre1.value.toString();
    const precio = parseFloat(precio1.value);
    if ((nombre.length > 0) && (precio > 0)) {
      // agregar
      const producto = {
        nombre: nombre,
        precio: precio,
        cantidad: 1,
        medida: 'unidad',
        sede: this.sede
      };
      this.AgregarItemDeVenta(producto);
    } else {
      this.servGlobal.presentToast('Completa el nombre y el precio de manera correcta', {color: 'danger', position: 'top'});
    }
  }

}
