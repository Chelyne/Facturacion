import { Component, OnInit, Input } from '@angular/core';
import { ModalController, AlertController } from '@ionic/angular';
import { GENERAL_CONFIG } from 'src/config/generalConfig';
import { ModalProductosPage } from '../modal-productos/modal-productos.page';
import { formatearDateTime } from 'src/app/global/funciones-globales';
import { StorageService } from '../../services/storage.service';
import { GlobalService } from 'src/app/global/global.service';
import { DataBaseService } from 'src/app/services/data-base.service';

@Component({
  selector: 'app-agregar-historial',
  templateUrl: './agregar-historial.page.html',
  styleUrls: ['./agregar-historial.page.scss'],
})
export class AgregarHistorialPage implements OnInit {
  @Input() dataModal: {
    nombreCliente: any;
    dniCliente: any;
  };
  @Input() historial;

  tipo = 'monofocal';
  nombreMontura: string;

  // datosCaja: CajaChicaInterface;

  esfNegativo: any[];
  esfPositivo: any[];
  esfericoGeneral: any [];
  cilNegativo: any[];

  // Datos medida de vista
  luna;
  listaLuna;
  dataLunaSelect: any;

  esferaOD = '0.00';
  cilindroOD = '0.00';
  ejeOD: string;
  dipOD: string;

  esferaOI = '0.00';
  cilindroOI = '0.00';
  ejeOI: string;
  dipOI: string;

  add = '0.00';
  listaAdd: any[];
  fechaAtencion: string;
  fechaAtencionMaximo = formatearDateTime('YYYY-MM-DD');
  sede = this.storage.datosAdmi.sede.toLocaleLowerCase();
  dniVendedor = this.storage.datosAdmi.dni;
  nombreVendedor = this.storage.datosAdmi.nombre;
  modoEdicion = false;
  lunaCargada = false;
  habilitarLunas = false;
  constructor(private modalCtlr: ModalController,
              private storage: StorageService,
              private globalSrv: GlobalService,
              private dataApi: DataBaseService,
              private alertController: AlertController) {
    this.esfNegativo = this.generarIntervaloNegativo(0, -24, 0.25).reverse();
    this.esfPositivo = this.generarIntervaloPositivo(0.25, 8, 0.25);
    this.esfericoGeneral = this.esfPositivo.reverse().concat(this.esfNegativo.reverse());
    this.cilNegativo = this.generarIntervaloNegativo(0, -8, 0.25);
    this.listaAdd = this.generarIntervaloPositivo(0, 6, 0.25);
  }

  ngOnInit() {
    console.log('cliente', this.dataModal);
    console.log('historial', this.historial);
    if (this.historial) {
      this.cargarDataHistorialEditar();
      this.modoEdicion = true;
    }
    this.ObtenerListaLunaTipo('monofocal');
  }

  salirDeModal(){
    this.modalCtlr.dismiss();
  }

  habilitarCambiarLuna() {
    this.habilitarLunas = true;
  }

  cargarDataHistorialEditar() {
    this.tipo = this.historial.dataConsulta.tipo;
    this.luna = this.historial.dataConsulta.luna;
    this.nombreMontura = this.historial.dataConsulta.montura;
    // medida
    this.esferaOD = this.historial.dataConsulta.medida.esferaOD;
    this.cilindroOD = this.historial.dataConsulta.medida.cilindroOD;
    this.ejeOD = this.historial.dataConsulta.medida.ejeOD;
    this.dipOD = this.historial.dataConsulta.medida.dipOD;
    this.esferaOI = this.historial.dataConsulta.medida.esferaOI;
    this.cilindroOI = this.historial.dataConsulta.medida.cilindroOI;
    this.ejeOI = this.historial.dataConsulta.medida.ejeOI;
    this.dipOI = this.historial.dataConsulta.medida.dipOI;
    this.add = this.historial.dataConsulta.medida.add;
    this.fechaAtencion = this.historial.fechaAtencion;
  }

  generarIntervaloPositivo(desde: number, hasta: number, intervalo: number) {
    const newArray = [];
    let contador = 0;
    for (let index = desde; index <= hasta; index = index + intervalo) {
      const element = index;
      newArray[contador] =   ((index > 0) ? '+' : '') + element.toFixed(2);
      contador++;
    }
    return newArray;
  }
  generarIntervaloNegativo(desde: number, hasta: number, intervalo: number) {
    const newArray = [];
    let contador = 0;
    for (let index = desde; index >= hasta; index = index - intervalo) {
      const element = index;
      newArray[contador] = element.toFixed(2);
      contador++;
    }
    return newArray;
  }
  // changeTipo(newTipo: string) {
  //   this.tipo = newTipo;
  //   this.luna = null;
  //   this.listaLuna = GENERAL_CONFIG.lunas[newTipo];
  //   console.log(this.listaLuna);
  // }

  cambiarLunaCargada() {
    this.lunaCargada = false;
  }

  changeTipo(newTipo: string) {
    this.cambiarLunaCargada();
    this.tipo = newTipo;
    this.luna = null;
    // // this.listaLuna = GENERAL_CONFIG.lunas[newTipo];
    this.ObtenerListaLunaTipo(newTipo);
    console.log(this.listaLuna);
  }

  ObtenerListaLunaTipo(newTipo: string){
    console.log('consultando...');
    this.dataApi.obtenerListaTipoLuna(this.sede, newTipo).then(res => {
      this.listaLuna = res;
    }).catch(err => console.log(err));
  }

  precioLunaBifocalMultifocal(item: any) {
    this.luna = item.detail.value;
    console.log(item);
    // const i = GENERAL_CONFIG.lunas[this.tipo].indexOf( this.luna );
    // console.log(item);
    // this.dataLunaSelect = GENERAL_CONFIG.lunas[this.tipo][i];
  }
  async presentModalProductos() {
    const modal = await this.modalCtlr.create({
      component: ModalProductosPage,
      cssClass: 'modal-fullscreen',
      mode: 'ios'
    });
    await modal.present();

    const { data } = await modal.onWillDismiss();
    if (data && data.data) {
      console.log('DATA: ', data);
      this.nombreMontura = data.data.nombre;
      // this.AgregarItemDeVenta(data.data);
    }
  }
  desbloquearReset() {
    // this.bloqueado = false;
    // resetear todas la variables

    // Datos medida de vista
    this.luna = null;
    this.esferaOD = '0.00';
    this.cilindroOD = '0.00';
    this.ejeOD = null;
    this.dipOD = null;
    this.esferaOI = '0.00';
    this.cilindroOI = '0.00';
    this.ejeOI = null;
    this.dipOI = null;
    this.add = '0.00';

    this.nombreMontura = '';

    // this.QuitarListaDeVenta();
    // this.aCuenta = 0;
    this.fechaAtencion = null;
    this.tipo = 'monofocal';
    // this.listaRegalo = [];
    // this.listaLuna = GENERAL_CONFIG.lunas[this.tipo];
    this.ObtenerListaLunaTipo(this.tipo);
  }

  CrearItemDeHistorial(): any{
    return {
      dniCliente: this.dataModal.dniCliente,
      nombreCliente: this.dataModal.nombreCliente,
      fechaAtencion: new Date(this.fechaAtencion),
      dniVendedor: this.storage.datosAdmi.dni,
      nombreVendedor: this.storage.datosAdmi.nombre,
      dataConsulta: {
        tipo: this.tipo,
        luna: this.luna,
        montura: this.nombreMontura || null,
        medida: {
          esferaOD: this.esferaOD,
          cilindroOD: this.cilindroOD,
          dipOD: this.dipOD || 0,
          ejeOD: this.ejeOD || 0,
          esferaOI: this.esferaOI,
          cilindroOI: this.cilindroOI,
          dipOI: this.dipOI || 0,
          ejeOI: this.ejeOI || 0,
          add: this.add,
        },
        // fechaAtencion: this.fechaAtencion,
      }
      // totalPagarVenta: this.importeTotalPagar // Descuento 0;
    };
  }
  validadAgregarHistorial(){
    console.log(this.luna);
    if (this.luna === undefined || this.luna === null){
      console.log(this.luna);
      this.globalSrv.presentToast('Complete el campo LUNA correctamente.',
                                  {color: 'danger', icon: 'alert-circle-outline', position: 'top'});

    }else if (this.fechaAtencion !== undefined && this.luna.nombre !== undefined){
      console.log('abre modal');
      this.presentAlertConfirm();
    }else {
      console.log('abre toast alerta');
      this.globalSrv.presentToast('Complete todos los campos correctamente.',
                                  {color: 'danger', icon: 'alert-circle-outline', position: 'top'});
    }

  }
  async presentAlertConfirm() {
    const alert = await this.alertController.create({
      cssClass: 'my-custom-class',
      header: 'Confirme',
      message:  'Esta seguro de agregar Historial del client@: <b>' + this.dataModal.nombreCliente.toUpperCase() + '</b>?',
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
          text: 'Aceptar',
          handler: () => {
            console.log('Confirm Okay');
            this.generarHistorial();
          }
        }
      ]
    });
    await alert.present();
  }
  generarHistorial(){
    const datosIngresar = this.CrearItemDeHistorial();
    console.log(this.CrearItemDeHistorial());
    if (this.dataModal.dniCliente){
      this.dataApi.guardarHistorialClinico(this.dataModal.dniCliente, datosIngresar).then(res => {
        console.log('guardado correctamente historial');
        this.salirDeModal();
        this.globalSrv.presentToast('Historial guardado correctamente', {color: 'success'});
      }).catch( () => {
      this.salirDeModal();
      this.globalSrv.presentToast('No se pudo guardar historialClinico', {color: 'danger'});
    });
    }else{
      this.salirDeModal();
      this.globalSrv.presentToast('No se pudo obtener datos del cliente', {color: 'danger'});
    }
  }

  async editarMedidaHistorial() {
    const  loading = await this.globalSrv.presentLoading('Actualizando...', {duracion: 5000});
    const medida = {
      add: this.add,
      cilindroOD: this.cilindroOD,
      cilindroOI: this.cilindroOI,
      esferaOD: this.esferaOD,
      esferaOI: this.esferaOI,
      dipOD: this.dipOD || '0',
      dipOI: this.dipOI || '0',
      ejeOD: this.ejeOD || '0',
      ejeOI: this.ejeOI || '0',
    };
    console.log('ACTULIZAR A', medida);
    if (this.habilitarLunas) {
      const dataLuna = {
        tipo: this.tipo,
        luna: this.luna,
      }
      console.log("LUNAS: ", dataLuna);
      this.dataApi.actualizarLunasHistorialClinico(this.historial.dniCliente, this.historial.id, dataLuna).then(res => {
        console.log('Actualizamos las lunas OK');
      })

    }
    this.dataApi.actualizarMedidaHistorialClinico(this.sede, this.historial.dniCliente, this.historial.id, medida).then(res => {
      if (res === 'exito') {
        this.globalSrv.presentToast('Actualizado correctamente', {color: 'success'});
      } else {
        this.globalSrv.presentToast('No se pudo actualizar los datos', {color: 'danger'});
      }
      loading.dismiss();
      this.salirDeModal();
    });
  }
}



