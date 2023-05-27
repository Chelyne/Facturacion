import { Component, OnInit, Input, ViewChild, AfterViewInit } from '@angular/core';
import { DbDataService } from '../../services/db-data.service';
import { PopoverController } from '@ionic/angular';
import { timer } from 'rxjs';
import { StorageService } from '../../services/storage.service';
import { DataBaseService } from '../../services/data-base.service';
import { GlobalService } from 'src/app/global/global.service';

@Component({
  selector: 'app-poppover-clientes',
  templateUrl: './poppover-clientes.component.html',
  styleUrls: ['./poppover-clientes.component.scss'],
})
export class PoppoverClientesComponent implements OnInit, AfterViewInit {
  @ViewChild('search', {static: false}) search: any;

  @Input() listaClientes: any = [];
  @Input() seleccionado: any;
  // listaClientes = [];

  textoBuscar = '';
  cargando: boolean;
  clientesStock;
  constructor(private dataApi: DataBaseService,
              private popoverController: PopoverController,
              private storage: StorageService,
              private servGlobal: GlobalService
              ) { }

  ngOnInit() {
    console.log(this.seleccionado);
    this.cargando = true;
    this.dataApi.obtenerListaDeClientes().subscribe(datos =>  {
      console.log(datos);
      if (datos.length > 0) {
        this.listaClientes = datos;
        this.clientesStock = this.listaClientes;
      } else {
        this.listaClientes = ['No Hay Datos'];
      }
      this.cargando = false;
    });
  }

  ngAfterViewInit(): void {
    timer(500).subscribe(() => {
      this.search.setFocus();
      console.log('Set Focus');
    });
  }


  buscarCliente(event) {
    // console.log(event);
    const texto = event.target.value;
    this.textoBuscar = texto;
    if (texto.length === 8 || texto.length === 11) {
      this.cargando = true;
      let obs = this.dataApi.obtenerClientesDNI(texto).subscribe(res => {
        obs.unsubscribe();
        if (res.length) {
          this.listaClientes = res;
        } else {
          this.listaClientes = [];
          this.servGlobal.presentToast('Cliente no encontrado', {color: 'danger', position: 'top'})
        }
        this.cargando = false
      })
    } else {
      this.listaClientes = this.clientesStock;
    }
  }

  popAction(valor: string) {
    this.popoverController.dismiss({
      cliente: valor
    });
  }

}
