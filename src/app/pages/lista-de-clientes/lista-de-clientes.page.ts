import { Component, OnInit } from '@angular/core';
import { ModalController, MenuController } from '@ionic/angular';
import { AgregarEditarClientePage } from 'src/app/modals/agregar-editar-cliente/agregar-editar-cliente.page';
import { ClienteInterface } from 'src/app/models/cliente-interface';
import { DataBaseService } from '../../services/data-base.service';
import { isNullOrUndefined } from 'util';
import { GlobalService } from '../../global/global.service';

@Component({
  selector: 'app-lista-de-clientes',
  templateUrl: './lista-de-clientes.page.html',
  styleUrls: ['./lista-de-clientes.page.scss'],
})
export class ListaDeClientesPage implements OnInit {

  listaDeclientes: ClienteInterface[];
  clientesStock: ClienteInterface[];
  obsClientes: any;
  clienteItem: ClienteInterface;
  sinDatos: boolean;

  dataModal = {
    evento: '',
    cliente: {}
  };

  textoBuscar = '';
  cargando: boolean;

  constructor(
    private dataApi: DataBaseService,
    private modalCtlr: ModalController,
    private menuCtrl: MenuController,
    private servGlobal: GlobalService
  ) {
    // this.usuarioForm = this.createFormGroupUsuario();
    this.ObtenerClientes();
  }

  ngOnInit() {
    this.menuCtrl.enable(true);
  }
  // SE USABA PARA BSUCAR CON PIPE
  // buscarCliente(event) {
  //   const texto = event.target.value;
    // this.textoBuscar = texto;

  // }

  buscarCliente(event) {
    // console.log(event);
    const texto = event.target.value;
    // this.textoBuscar = texto;
    if (texto.length === 8 || texto.length === 11) {
      this.cargando = true;
      let obs = this.dataApi.obtenerClientesDNI(texto).subscribe(res => {
        obs.unsubscribe();
        if (res.length) {
          this.listaDeclientes = res;
        } else {
          this.listaDeclientes = [];
          this.servGlobal.presentToast('Cliente no encontrado', {color: 'danger', position: 'top'})
        }
        this.cargando = false
      })
    } else {
      this.listaDeclientes = this.clientesStock;
    }
  }

  ObtenerClientes(){
    this.obsClientes = this.dataApi.obtenerListaDeClientes();
    this.obsClientes.subscribe(data => {
      if (data.length) {
        this.sinDatos = false;
        this.listaDeclientes = data;
        this.clientesStock = this.listaDeclientes;
      } else {
        this.sinDatos = true;
      }
    });

  }

  AgregarNuevoCliente(){
    this.dataModal.evento = 'agregar';
    this.abrirModal();
  }

  ActualizarDataCliente(cliente: ClienteInterface){
    this.dataModal.evento = 'actualizar';
    this.dataModal.cliente = cliente;
    setTimeout(() => {
      this.abrirModal();
    }, 10);
  }


  async abrirModal(){
    const modal =  await this.modalCtlr.create({
      component: AgregarEditarClientePage,
      componentProps: {
        dataModal: this.dataModal
      }
    });
    await modal.present();
  }


  // agregar(cliente: ClienteInterface){
  //   this.dataApi.guardarCliente(cliente).then(() => {
  //     this.servGlobal.presentToast('Cliente guardado correctamente', {color: 'success'});
  //   }).catch(err => {
  //     this.servGlobal.presentToast('No se pudo guardar el cliente', {color: 'danger'});
  //   });
  // }

  // actualizar(id: string, cliente: ClienteInterface){
  //   this.dataApi.actualizarCliente(id, cliente).then(() => {
  //     this.servGlobal.presentToast('Cliente actualizado correctamente', {color: 'success'});
  //   }).catch(err => {
  //     this.servGlobal.presentToast('No se pudo actualizar los datos', {color: 'danger'});
  //   });
  // }


}
