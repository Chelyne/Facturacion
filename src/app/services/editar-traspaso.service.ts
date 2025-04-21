import { Injectable } from '@angular/core';
import { TraspasoInterface } from '../models/Compra';

@Injectable({
  providedIn: 'root'
})
export class EditarTraspasoService {

  traspaso: TraspasoInterface = {};
  
    constructor() { }
  
    getTraspaso(){
      return this.traspaso;
    }
  
    setTraspaso(traspaso: TraspasoInterface){
      this.traspaso = traspaso;
    }
  
    cleanData(){
      this.traspaso = {};
    }
}
