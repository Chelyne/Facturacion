import { Component, Input, OnInit } from '@angular/core';
import { ModalController } from '@ionic/angular';
import { GlobalService } from 'src/app/global/global.service';

@Component({
  selector: 'app-dos-formas-pago',
  templateUrl: './dos-formas-pago.page.html',
  styleUrls: ['./dos-formas-pago.page.scss'],
})
export class DosFormasPagoPage implements OnInit {
   @Input() montoTotal;
   metodo2: string = 'tarjeta';
  montoMetodo2: number
  montoEfectivo: number

  constructor(private modalCrl: ModalController,
              private globalSrv: GlobalService,

  ) { }

  ngOnInit() {
    console.log(this.montoTotal);
  }
  cerrarModal() {
    console.log('cerrado modal.....');
    this.modalCrl.dismiss();
  }
  calcularMotoMetodo2(){
    console.log('calculamos el motno de la segunda variable');
    if((this.montoEfectivo )> this.montoTotal){
      console.log('Ingrese un monto menor del monto total a pagar')
      this.montoEfectivo = this.montoTotal-1
    }else if(this.montoEfectivo< 0){
      console.log('monto menor de 0');
      this.montoEfectivo = 1
    }
    else{
      console.log('monto menor de 0');      
      this.montoMetodo2 = this.montoTotal-this.montoEfectivo;
    }
  }
  guardarMetodos(){
    console.log('GUARDAR METODOS DE PAGO');
    if((this.montoEfectivo + this.montoMetodo2 === this.montoTotal) && this.montoEfectivo !==0 && this.montoMetodo2 !==0 ){
      const dataMetodosPago ={
        montoEfectivo: this.montoEfectivo,
        tipoSegundoPago: this.metodo2,
        montoFaltante: this.montoMetodo2
      }
      this.cerrarModalConDato(dataMetodosPago);
    }else{
      this.globalSrv.presentToast('Ingrese bien los montos, NO SE ACEPTAN CEROS ',
        {color: 'danger', icon: 'alert-circle-outline', position: 'top'});
    }

    
  }
  
cerrarModalConDato(data) {
  this.modalCrl.dismiss(data);
}


}
