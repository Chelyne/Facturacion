import { Component, OnInit } from '@angular/core';
import { PopoverController } from '@ionic/angular';

@Component({
  selector: 'app-popover-metodos-pago',
  templateUrl: './popover-metodos-pago.component.html',
  styleUrls: ['./popover-metodos-pago.component.scss'],
})
export class PopoverMetodosPagoComponent implements OnInit {
  m_Pago = [
    {
    tipo: 'yape', 
    icon: 'logo-hackernews'
    
    },
    {
    tipo: 'tarjeta', 
    icon: 'card'
    },
    {
    tipo: 'efectivo', 
    icon: 'logo-usd'
    }
  ];


  constructor(private popoverController: PopoverController) { }

  ngOnInit() {}
  popAction(valor: string) {
    this.popoverController.dismiss({
      action: valor
    });
  }

}
