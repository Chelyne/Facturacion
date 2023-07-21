import { Component, OnInit, Input } from '@angular/core';
import { ModalController} from '@ionic/angular';
import { BoletasFacturasService } from 'src/app/services/boletas-facturas.service';
import { StorageService } from 'src/app/services/storage.service';


@Component({
  selector: 'app-modal-ver-detalle-historial',
  templateUrl: './modal-ver-detalle-historial.page.html',
  styleUrls: ['./modal-ver-detalle-historial.page.scss'],
})
export class ModalVerDetalleHistorialPage implements OnInit {
  @Input() dataHistorial;
  @Input() listaHistorial;
  sede = this.storage.datosAdmi.sede.toLocaleLowerCase();

  constructor(private modalCtrl: ModalController,
    private comprobanteSrv: BoletasFacturasService,
    private storage: StorageService
    ) { 
      console.log(this.sede); 
    }


  ngOnInit() {
    console.log(this.listaHistorial);
    if (this.listaHistorial && this.listaHistorial.length) {
      this.dataHistorial = this.listaHistorial[0];
    }
    console.log(this.dataHistorial);
  }

  cambiarDataHistorial(item: any) {
    this.dataHistorial = item;
  }

  cargarHitorial() {
    this.modalCtrl.dismiss({
      data: this.dataHistorial
    });
  }

  cerrarModal(){
    this.modalCtrl.dismiss();
  }
  printHistorial(){
    var aux = this.dataHistorial;
    const fecha = ((this.dataHistorial.fechaAtencion.seconds) * 1000);
    var auxMontoNeto = 0;
    if(!this.dataHistorial.montoNeto){
      console.log('no existe monto neto');
      for (const item of this.dataHistorial.productos) {
        auxMontoNeto= auxMontoNeto +item.totalxprod;
      }
    }
    aux.fechaAtencion = new Date(fecha); 
    aux.listaRegalo = this.dataHistorial.listaRegalo? this.dataHistorial.listaRegalo:[];
    aux.montoNeto =this.dataHistorial.montoNeto ?this.dataHistorial.montoNeto:auxMontoNeto;
    aux.tipoPago =this.dataHistorial.tipoPago ?this.dataHistorial.tipoPago:'----';
    console.log('DATOS A IMPRIMIR', this.sede, aux)
    this.comprobanteSrv.TiketNotaPedido(aux,this.sede);

  }

}
