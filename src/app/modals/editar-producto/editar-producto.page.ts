import { Component, OnInit, Input } from '@angular/core';
import { ModalController, LoadingController } from '@ionic/angular';
import { FormGroup, Validators, FormControl } from '@angular/forms';
import { AngularFireStorage } from '@angular/fire/storage';
import { DatePipe } from '@angular/common';
import { isNullOrUndefined } from 'util';

import { MEDIDAS } from 'src/app/configs/medidasConfig';
import { CategoriaInterface } from 'src/app/models/CategoriaInterface';
import { DataBaseService } from 'src/app/services/data-base.service';
import { StorageService } from '../../services/storage.service';
import { GlobalService } from '../../global/global.service';
import { ProductoInterface, VariantesInterface } from 'src/app/models/ProductoInterface';
import { DecimalOnlyValidation } from 'src/app/global/validadores';


@Component({
  selector: 'app-editar-producto',
  templateUrl: './editar-producto.page.html',
  styleUrls: ['./editar-producto.page.scss'],
  providers: [DatePipe]
})
export class EditarProductoPage implements OnInit {
  listaDeCategorias: CategoriaInterface[] = [{categoria: 'accesorios'}];
  obsCategoria: any;
  medidas = MEDIDAS;
  decimalOnlyValidation = DecimalOnlyValidation;
  listaDeVariantes: VariantesInterface[] = [];

  @Input()dataProducto;

  // ----------------
  processing: boolean;
  uploadImage: string | ArrayBuffer;

// ----------------
  sinFoto: string;
  updateForm: FormGroup;
  image: any;
  mensaje: string;
  progress = 0;

  /** ambos son la misma imagen */
  imagenBin64: string | ArrayBuffer;
  imagenTargetFile: any;
  imagenUrl: string;

  loading;
  sede = this.storage.datosAdmi.sede;
  constructor(
    private modalCtrl: ModalController,
    private datePipe: DatePipe,
    private firebaseStorage: AngularFireStorage,
    private loadingController: LoadingController,
    private dataApi: DataBaseService,
    private storage: StorageService,
    private globalservice: GlobalService,
  ) {
    this.ObtenerCategorias();
  }

  ngOnInit() {
    console.log(this.dataProducto)
    this.updateForm = this.createFormGroup();
    this.imagenUrl = this.dataProducto.img;

    this.listaDeCategorias.push({categoria: this.dataProducto.subCategoria});
    if (this.dataProducto.variantes && this.dataProducto.variantes.length) {
      this.listaDeVariantes = [...this.dataProducto.variantes];
    } else {
      this.listaDeVariantes = [];
    }
  }

  /** obtener lista de categorias */
  ObtenerCategorias(){
    this.obsCategoria = this.dataApi.obtenerListaCategorias(this.sede);
    this.obsCategoria.subscribe(data => {
      if (data.length) {
        this.listaDeCategorias = data;
      } else {
        this.globalservice.presentToast('Por favor agregue un categoria para agregar productos');
      }
    });
  }

    // --------------------------
  presentActionSheet(fileLoader) {
      fileLoader.click();
      const that = this;
      fileLoader.onchange = () => {
        const file = fileLoader.files[0];
        const reader = new FileReader();

        reader.addEventListener('load', () => {
          that.processing = true;
          that.uploadImage = reader.result;

          that.getOrientation(fileLoader.files[0], (orientation) => {
            if (orientation > 1) {
              that.resetOrientation(reader.result, orientation, (resetBase64Image) => {
                that.uploadImage = resetBase64Image;
              });
            } else {
              that.uploadImage = reader.result;
            }
          });
        }, false);

        if (file) {
          reader.readAsDataURL(file);
        }
      };
  }

  imageLoaded(){
    this.processing = false;
  }

  getOrientation(file, callback) {
    const reader = new FileReader();
    reader.onload = (e: any) => {

      const view = new DataView(e.target.result);
      if (view.getUint16(0, false) !== 0xFFD8) { return callback(-2); }
      const length = view.byteLength;
      let offset = 2;
      while (offset < length) {
        const marker = view.getUint16(offset, false);
        offset += 2;
        if (marker === 0xFFE1) {
          if (view.getUint32(offset += 2, false) !== 0x45786966) { return callback(-1); }
          const little = view.getUint16(offset += 6, false) === 0x4949;
          offset += view.getUint32(offset + 4, little);
          const tags = view.getUint16(offset, little);
          offset += 2;
          for (let i = 0; i < tags; i++) {
            if (view.getUint16(offset + (i * 12), little) === 0x0112) {
              return callback(view.getUint16(offset + (i * 12) + 8, little));
            }
          }
        }
        else if ((marker && 0xFF00) !== 0xFF00) { break; }
        else { offset += view.getUint16(offset, false); }
      }
      return callback(-1);
    };
    reader.readAsArrayBuffer(file);
    console.log('fotobase100', this.uploadImage);

    this.image = this.uploadImage;
  }

  resetOrientation(srcBase64, srcOrientation, callback) {
    const img = new Image();

    img.onload = () => {
      const width = img.width;
      const height = img.height;
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');

      // set proper canvas dimensions before transform & export
      if (4 < srcOrientation && srcOrientation < 9) {
        canvas.width = height;
        canvas.height = width;
      } else {
        canvas.width = width;
        canvas.height = height;
      }

      // transform context before drawing image
      switch (srcOrientation) {
        case 2: ctx.transform(-1, 0, 0, 1, width, 0); break;
        case 3: ctx.transform(-1, 0, 0, -1, width, height); break;
        case 4: ctx.transform(1, 0, 0, -1, 0, height); break;
        case 5: ctx.transform(0, 1, 1, 0, 0, 0); break;
        case 6: ctx.transform(0, 1, -1, 0, height, 0); break;
        case 7: ctx.transform(0, -1, -1, 0, height, width); break;
        case 8: ctx.transform(0, -1, 1, 0, 0, width); break;
        default: break;
      }

      // draw image
      ctx.drawImage(img, 0, 0);

      // export base64
      callback(canvas.toDataURL());
    };

    img.src = srcBase64;
  }

  async abrirFileExplorer(fileLoader) {
    console.log('Ejecutando file loader');
    /** Muestra el cuadro de dialogo para seleccionar archivo */
    fileLoader.click();

    fileLoader.onchange = () => {
      if (fileLoader.files && fileLoader.files[0]) {

        this.imagenTargetFile = fileLoader.files[0];

        const reader = new FileReader();

        /** se crea el evento */
        reader.onload = (async (image) => {
          this.imagenBin64 = image.target.result as string;
          this.verificarDimension(image.target.result);

          const dim = await this.ObtenerDimensionesDeImagen();
          console.log('Dimensiones de imagen', dim.ancho, dim.alto);
        });

        /** se ejecuta el evento */
        reader.readAsDataURL(fileLoader.files[0]);

      }
    };
  }


  fixBinary(bin) {
    const length = bin.length;
    const buf = new ArrayBuffer(length);
    const arr = new Uint8Array(buf);
    for (let i = 0; i < length; i++) {
      arr[i] = bin.charCodeAt(i);
    }
    return buf;
  }

  RedimensionarImagen(imagenBase64: any, width: number, height: number) {
    const img = new Image();
    /** se declara el evento onload imagen */
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      canvas.width = width;
      canvas.height = height;

      /** Poner la imagen redimensionada en el canvas */
      ctx.drawImage(img, 0, 0, width, height);

      /** exportar la imagen en base 64 */
      this.imagenBin64 = canvas.toDataURL();

      /** convertir la imagen canvas a blob */
      const imgb64 = canvas.toDataURL(); /** base64 de la imagen */
      const png = imgb64.split(',')[1];
      const binary = this.fixBinary(window.atob(png)); // <-- Usamos la fn "fixBinary"
      const thefile = new Blob([binary], { type: 'image/png' }); // <-- Sacamos el encode
      const imagen = new File([thefile], 'imagen_redimensionada.png', { type: 'image/png' });
      this.imagenTargetFile = imagen;

    };

    /** se ejecuta el evento onload */
    img.src = imagenBase64;
  }


  async ObtenerDimensionesDeImagen() {
    const img = new Image();
    const dimensiones = {
      ancho: 0,
      alto: 0
    };

    let imgIsLoad = false;

    img.onload = () => {
      console.log('la imagen se cargo');
      imgIsLoad = true;
      console.log('ancho de imagen', img.width, img.height);
      dimensiones.ancho = img.width;
      dimensiones.alto = img.height;

    };


    img.src = String(this.imagenBin64);


    return dimensiones;
  }

  verificarDimension(imageBase64: any) {
    const img = new Image();

    img.onload = () => {
      if (img.width > 500 || img.height > 500) {
        this.RedimensionarImagen(imageBase64, 500, 500);
      }
    };

    img.src = String(this.imagenBin64);
  }

  removePic() {
    // this.uploadImage   = '../../../assets/img/load_image.jpg';
    this.imagenBin64 = '';
    this.imagenTargetFile = '';
    this.imagenUrl =  this.dataProducto.img;
  }
    // -------------------------

  createFormGroup() {
    return new FormGroup({
      id: new FormControl(this.dataProducto.id),
      nombre: new FormControl(this.dataProducto.nombre, [Validators.required, Validators.minLength(2), Validators.maxLength(90)]),
      cantidad: new FormControl(this.dataProducto.cantidad, [Validators.required, Validators.min(1)]),
      medida: new FormControl(this.dataProducto.medida, [Validators.required]),
      marca: new FormControl(this.dataProducto.marca, [Validators.minLength(3), Validators.maxLength(65)]),
      codigo: new FormControl(this.dataProducto.codigo, [Validators.minLength(1), Validators.maxLength(20)]),
      codigoBarra: new FormControl(this.dataProducto.codigoBarra, [Validators.minLength(1), Validators.maxLength(25)]),
      precio: new FormControl(this.dataProducto.precio, [Validators.required]),
      precioCompra: new FormControl(this.dataProducto.precioCompra, [Validators.min(0)]),
      cantStock: new FormControl(this.dataProducto.cantStock, [ Validators.min(0)]),
      fechaDeVencimiento: new FormControl(this.dataProducto.fechaDeVencimiento),
      img: new FormControl(this.dataProducto.img),
      sede: new FormControl(this.dataProducto.sede),
      categoria: new FormControl(this.dataProducto.subCategoria, [Validators.required]),
      subCategoria: new FormControl(this.dataProducto.subCategoria, [Validators.required]),
      descripcionProducto: new FormControl(this.dataProducto.descripcionProducto),
    });
  }

  get nombre() {return this.updateForm.get('nombre'); }
  get cantidad() {return this.updateForm.get('cantidad'); }
  get medida() {return this.updateForm.get('medida'); }
  get marca() {return this.updateForm.get('marca'); }
  get codigo() {return this.updateForm.get('codigo'); }
  get codigoBarra() {return this.updateForm.get('codigoBarra'); }
  get precio() {return this.updateForm.get('precio'); }
  get precioCompra() {return this.updateForm.get('precioCompra'); }
  get cantStock() {return this.updateForm.get('cantStock'); }
  get fechaDeVencimiento() {return this.updateForm.get('fechaDeVencimiento'); }
  get subCategoria() {return this.updateForm.get('subCategoria'); }


  // actualizarProducto() {
  //   if (isNullOrUndefined(this.updateForm.value.img)) {
  //     this.updateForm.removeControl('img');
  //   }
  //   if (this.updateForm.valid) {
  //     this.updateForm.value.nombre = this.updateForm.value.nombre.toLowerCase();
  //     if (this.image) {
  //       this.presentLoading();
  //       this.uploadImages(this.image).then (url => {
  //         this.updateForm.value.img = url;
  //         this.modalCtrl.dismiss({
  //           producto: this.updateForm.value
  //         });
  //         this.loading.dismiss();
  //       });
  //     } else {
  //       this.modalCtrl.dismiss({
  //         producto: this.updateForm.value
  //       });
  //     }
  //   } else {
  //     this.mensaje = 'Por favor complete los campos correctamente';
  //   }
  // }

  onResetForm() {
    this.updateForm.reset();
    // this.progress = 0;
    this.removePic(); /** resetea datos de imagen */
  }

  async actualizarProductoV2(){
    console.log('aaaaaaaaaaaaaaaaaaaaaaaa');
    console.log(this.imagenBin64, this.imagenTargetFile, this.imagenUrl);
    if (this.updateForm.valid){

      // await this.presentLoading();
      const newLoading =  await this.globalservice.presentLoading('Actualizando producto...', {duracion: 10000});


      if (this.imagenBin64){

        /** debes preguntarte si hay una imagena anterior y eliminarlo */
        if (this.dataProducto.img){
          await this.globalservice.ElimarImagen(this.dataProducto.img);
        }

        console.log('%c%s', 'color: #00a3cc', 'new imagen');
        /** subir imagen */
        this.imagenUrl = await this.configurarYsubirImagen().catch(() => '');

        if (!this.imagenUrl){
          this.globalservice.presentToast('error al subir imagen.', {color: 'danger', position: 'top'});
          // this.loading.dismiss();
          newLoading.dismiss();
          return;
        }
      }

      if (!this.imagenBin64){

        console.log('%c%s', 'color: #00e600', 'misma imagen' );
      }

      console.log('bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb');

      /** formatear producto */
      const producto = this.formatearProducto();
      console.log('ccccccccccccccccccccccccccccc');

      /** guardar producto */
      this.dataApi.actualizarProducto(producto).then(() => {

        this.cerrarModal();
        this.globalservice.presentToast('Producto se actualizó correctamente', {color: 'success', position: 'top'});
        this.onResetForm();
        // this.loading.dismiss();
        newLoading.dismiss();

      }).catch(() => {
        this.globalservice.presentToast('Producto no se actualizó', {color: 'danger', position: 'top'});
        newLoading.dismiss();
      });

    } else {
      this.mensaje = 'completa todos los campos';
    }
    console.log('zzzzzzzzzzzzzzzzzzzzzzzzzzzzz');
  }

  formatearProducto(): ProductoInterface{

    const refProdForm = this.updateForm.value;
    console.log('subCategoria', refProdForm.subCategoria);

    const producto: ProductoInterface = {
      id: this.dataProducto.id,
      img: this.imagenUrl || this.imagenUrl,
      nombre: refProdForm.nombre.toLowerCase(),
      cantidad: parseFloat(refProdForm.cantidad),
      precio: parseFloat(refProdForm.precio),
      precioCompra: parseFloat(refProdForm.precioCompra) || 0,
      sede: this.dataProducto.sede,
      medida: refProdForm.medida.toLowerCase(),
      cantStock: parseFloat(refProdForm.cantStock) || 0,
      // categoria: 'petshop',
      subCategoria: refProdForm.subCategoria.toLowerCase(),
      descripcionProducto: refProdForm.descripcionProducto,
      marca:  refProdForm.marca ? refProdForm.marca.toLowerCase() : null,
      codigo: refProdForm.codigo,
      codigoBarra: refProdForm.codigoBarra,
      variantes: this.listaDeVariantes
    };

    console.log('producto a guardar', producto);

    return producto;
  }

  async configurarYsubirImagen(){
    /**
     * @objetivo : configurar imagen y subirlo a firestorage
     * @return: retorna la url de la imagen en firestorege
     */

    /** config */
    const path = 'productos';
    const name = this.dataProducto.sede + this.datePipe.transform(new Date(), 'medium');
    const file = this.imagenTargetFile; // imagenTargetFile
    console.log('fffffffffffffffffffffffffffff', file, path, name);
    const res = await this.globalservice.subirImagen(file, path, name).catch(() => '');

    console.log('RESSSSSSSSSSSSSSSSSSS', res);

    console.log('enlace de respuesta: ', res);
    return res;
  }

  uploadImages(image) {
    return new Promise<any>((resolve, reject) => {
      const storageRef = this.firebaseStorage.storage.ref();
      const id = this.dataProducto.sede + this.datePipe.transform(new Date(), 'medium');
      const imageRef = storageRef.child('productos/' + id);
      imageRef.putString(image, 'data_url')
      .then(snapshot => {
        this.progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
        // console.log(this.progress);
        // console.log('Upload is ' + this.progress + '% done');
        // console.log(snapshot);
        snapshot.ref.getDownloadURL().then((downloadURL) => {
          // console.log('File available at', downloadURL);
          resolve(downloadURL);
        });
      }, err => {
        reject(err);
      });
    });
  }

  cerrarModal() {
    this.modalCtrl.dismiss();
  }

  async presentLoading() {
    this.loading = await this.loadingController.create({
      cssClass: 'my-custom-class',
      message: 'Actualizando...',
      duration: 5000
    });
    await this.loading.present();
  }
  agregarVariante(medida, factor, precio) {
    console.log(medida);
    if (!medida.value || !factor.value || !precio.value) {
      this.globalservice.presentToast('Completa todos los campos', {position: 'middle'});
    } else {
      const item = {
        medida: medida.value,
        factor: factor.value,
        precio: precio.value
      };
      medida.value = '';
      factor.value = '';
      precio.value = '';
      medida.setFocus();
      console.log(item);
      this.listaDeVariantes.push(item);
      console.log(this.listaDeVariantes);
    }
  }

  quitarVariante(item) {
    const i = this.listaDeVariantes.indexOf( item );
    if ( i !== -1 ) {
      this.listaDeVariantes.splice( i, 1 );
    }
  }
}
