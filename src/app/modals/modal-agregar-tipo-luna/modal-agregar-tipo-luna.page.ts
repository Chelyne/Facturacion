import { Component, OnInit } from '@angular/core';
import { ModalController } from '@ionic/angular';
import { FormGroup, FormControl, Validators } from '@angular/forms';
import { DataBaseService } from 'src/app/services/data-base.service';
import { GlobalService } from 'src/app/global/global.service';
import { StorageService } from 'src/app/services/storage.service';

@Component({
  selector: 'app-modal-agregar-tipo-luna',
  templateUrl: './modal-agregar-tipo-luna.page.html',
  styleUrls: ['./modal-agregar-tipo-luna.page.scss'],
})
export class ModalAgregarTipoLunaPage implements OnInit {
   // Datos medida de vista
   tipo = 'monofocal';
   luna;
   lunaCargada = false;
   listaLuna ;
   mensaje: string;
   lunaForm: FormGroup;
   sede = this.storage.datosAdmi.sede;


  constructor(private modalController: ModalController, private dataApi: DataBaseService, private storage: StorageService,
              private globalservice: GlobalService) {
    this.lunaForm = this.createFormAgregarProducto();

  }

  ngOnInit() {
  }
  createFormAgregarProducto() {
    return new FormGroup({
      nombre: new FormControl('', [Validators.required, Validators.minLength(3), Validators.maxLength(220)]),
      tipoLuna: new FormControl(this.tipo, [Validators.required]),
      precioCompra: new FormControl(0, [Validators.required, Validators.min(0)]),
      precioVenta: new FormControl(0, [Validators.required, Validators.min(0)]),
    });
  }
  get nombre() { return this.lunaForm.get('nombre'); }
  get precioCompra() { return this.lunaForm.get('precioCompra'); }
  get precioVenta() { return this.lunaForm.get('precioVenta'); }

  cerrarModal() {
    this.modalController.dismiss();
  }
  changeTipo(newTipo: string) {
    this.cambiarLunaCargada();
    this.tipo = newTipo;
    this.luna = null;
    // // this.listaLuna = GENERAL_CONFIG.lunas[newTipo];
    // this.ObtenerListaLunaTipo(newTipo);
    console.log(this.tipo);
  }
  cambiarLunaCargada() {
    this.lunaCargada = false;
  }
  async GuardarLente() {
    console.log('guardar lente');
    if (this.lunaForm.valid) {

      const loadController = await this.globalservice.presentLoading('Agrando producto...', { duracion: 10000 });
      this.lunaForm.value.tipoLuna = this.tipo;
      console.log('datos..', this.lunaForm.value);

      /** guardar producto */
      this.dataApi.guardarProductoTipoLuna(this.sede, this.lunaForm.value).then(() => {
          console.log('%c%s', 'color: #069230', 'que paso aquí', 'se guardo el producto con exito');
          this.cerrarModal();
          this.globalservice.presentToast('Se agregó correctamente.', { color: 'success', position: 'top' });
          this.onResetForm();
          loadController.dismiss();
        })
        .catch(err => {

          console.log('%c%s', 'color: #b60d0d', 'hubo un error', err);
          if (err === 'fail') {
            this.globalservice.presentToast('No se pudo agregar el producto.', { color: 'danger', position: 'top' });
          }
          loadController.dismiss();
        });

    } else {
      this.mensaje = 'completa todos los campos correctamente';
    }
  }
  onResetForm() {
    this.lunaForm.reset();
  }

}
