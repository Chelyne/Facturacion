import { Component, Input, OnInit } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { ModalController } from '@ionic/angular';
import { DECIMAL_REGEXP_PATTERN, DecimalOnlyValidation } from 'src/app/global/validadores';
import { ItemDeTraspasoInterface } from 'src/app/models/Compra';

@Component({
  selector: 'app-modal-editar-item-traspaso',
  templateUrl: './modal-editar-item-traspaso.page.html',
  styleUrls: ['./modal-editar-item-traspaso.page.scss'],
})
export class ModalEditarItemTraspasoPage implements OnInit {

  /** AFI */
    decimalOnlyValidation = DecimalOnlyValidation;
  
    @Input() dataModal: {
      itemCompra: ItemDeTraspasoInterface
    };
  
    formItemDeCompras: FormGroup;
  
    constructor(private modalCtlr: ModalController) {
      console.log('DATA MODAL CONSTRUCTOR', this.dataModal);
      this.formItemDeCompras = this.createFormCompras();
     }
  
    ngOnInit() {
      console.log('DATA MODAL ONINIT', this.dataModal);
  
    }
  
    ionViewWillEnter() {
      console.log('DATA MODAL', this.dataModal);
  
      this.formItemDeCompras = this.updateFormCompras();
  
    }
  
    createFormCompras(){
      return new FormGroup({
        nombre: new FormControl('', [Validators.required]),
        descripcion: new FormControl('', []),
        cantidad: new FormControl('', [Validators.required, Validators.pattern(DECIMAL_REGEXP_PATTERN)]),
      });
    }
  
    updateFormCompras(){
      return new FormGroup({
        nombre: new FormControl(this.dataModal.itemCompra.producto.nombre, [Validators.required]),
        descripcion: new FormControl('', []),
        cantidad: new FormControl(this.dataModal.itemCompra.cantidad, [Validators.required, Validators.pattern(DECIMAL_REGEXP_PATTERN)]),
      });
    }
  
    get nombre() { return this.formItemDeCompras.get('nombre'); }
    get descripcion() { return this.formItemDeCompras.get('descripcion'); }
    get cantidad() { return this.formItemDeCompras.get('cantidad'); }
  
  
  
    cerrarModal(){
      this.modalCtlr.dismiss();
    }
  
    modificarItemDeCompra(){
        this.modalCtlr.dismiss({
          itemCompraModicado: this.crearItemDeCompra()
        }).then(() => {
          this.formItemDeCompras.reset();
        });
    }
  
    crearItemDeCompra(): ItemDeTraspasoInterface{
  
  
      const cantidadEntrante = parseInt(this.formItemDeCompras.value.cantidad, 10);
  
       
      const itemDeCompra = {
        id: this.dataModal.itemCompra.id,
        producto: this.dataModal.itemCompra.producto,
        cantidad: cantidadEntrante,
      };
  
      return itemDeCompra;
    }
  

}
