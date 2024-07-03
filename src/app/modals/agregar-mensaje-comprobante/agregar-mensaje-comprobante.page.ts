import { Component, OnInit } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { ModalController } from '@ionic/angular';
import { GlobalService } from 'src/app/global/global.service';
import { DataBaseService } from 'src/app/services/data-base.service';
import { StorageService } from 'src/app/services/storage.service';

@Component({
  selector: 'app-agregar-mensaje-comprobante',
  templateUrl: './agregar-mensaje-comprobante.page.html',
  styleUrls: ['./agregar-mensaje-comprobante.page.scss'],
})
export class AgregarMensajeComprobantePage implements OnInit {
  mensajeForm: FormGroup;
  dataMensajeComprobante;

 // sinDatos;

  constructor( private modalCtlr: ModalController,
               private dataApi: DataBaseService,
               private globalService: GlobalService,
               private storage: StorageService,
               
  ) {
    console.log(this.dataMensajeComprobante) 
    this. mensajeForm = this.createFormMensajeComprobante();
    
   }

  ngOnInit() {
    this.dataApi.obtenerMensajeComprobante(this.storage.datosAdmi.sede).then( data => {
      console.log(data);
      if (data.id) {
        this.dataMensajeComprobante = data;
        //this.sinDatos = false;
        this.setFormValues(data);
        console.log(this.dataMensajeComprobante);
      } else {
        //this.sinDatos = true;
      }
    });

  }
  createFormMensajeComprobante() {
        return new FormGroup({
      linea: new FormControl(this.dataMensajeComprobante? this.dataMensajeComprobante.mensaje:'', [Validators.minLength(5), Validators.maxLength(39) ]),
      linea1: new FormControl(this.dataMensajeComprobante? this.dataMensajeComprobante.mensaje1:'', [Validators.minLength(5), Validators.maxLength(39) ]),
      linea2: new FormControl(this.dataMensajeComprobante? this.dataMensajeComprobante.mensaje2:'', [Validators.minLength(5), Validators.maxLength(39) ]),
      linea3: new FormControl(this.dataMensajeComprobante? this.dataMensajeComprobante.mensaje3:'', [Validators.minLength(5), Validators.maxLength(39) ]),
      
    });
  }

  get linea() { return this.mensajeForm.get('linea'); }
  get linea1() { return this.mensajeForm.get('linea1'); }
  get linea2() { return this.mensajeForm.get('linea2'); }
  get linea3() { return this.mensajeForm.get('linea3'); }

  setFormValues(data: any) {
    this.mensajeForm.setValue({
      linea: data.mensaje,
      linea1: data.mensaje1,
      linea2: data.mensaje2,
      linea3: data.mensaje3,
    });
  }

  async GuardarMensaje(){
    console.log('guardando');
    const loadController = await this.globalService.presentLoading('Guardando Ingreso...');

    const mensaje = {
     mensaje: this.mensajeForm.value.linea,
     mensaje1: this.mensajeForm.value.linea1,
     mensaje2: this.mensajeForm.value.linea2,
     mensaje3: this.mensajeForm.value.linea3,    
  };
  console.log(this.mensajeForm.value);
  

  await this.dataApi.guardarMensajeComprobante(mensaje, this.storage.datosAdmi.sede).then(() => {
    this.cerrarModal()
  
    this.globalService.presentToast('Ingreso exitoso.', {color: 'success'});
  });

  loadController.dismiss();
  }
  cerrarModal(){
    this.modalCtlr.dismiss();
  }
  getDataMensajeComprobante() {
    this.dataMensajeComprobante = {};
    this.dataApi.obtenerMensajeComprobante(this.storage.datosAdmi.sede).then( data => {
      console.log(data);
      if (data.id) {
        this.dataMensajeComprobante = data;
        //this.sinDatos = false;
        console.log(this.dataMensajeComprobante);
      } else {
        //this.sinDatos = true;
      }
    });
  }
  
  


}
