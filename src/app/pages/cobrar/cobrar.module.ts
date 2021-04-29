import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { IonicModule } from '@ionic/angular';

<<<<<<< HEAD:src/app/pages/print/print.module.ts
import { PrintPageRoutingModule } from './print-routing.module';

import { PrintPage } from './print.page';
=======
import { CobrarPageRoutingModule } from './cobrar-routing.module';

import { CobrarPage } from './cobrar.page';
>>>>>>> 7afe793ff5357a93a081a4f62eb01c719dc4d164:src/app/pages/cobrar/cobrar.module.ts

@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    IonicModule,
<<<<<<< HEAD:src/app/pages/print/print.module.ts
    PrintPageRoutingModule
  ],
  declarations: [PrintPage]
})
export class PrintPageModule {}
=======
    CobrarPageRoutingModule
  ],
  declarations: [CobrarPage]
})
export class CobrarPageModule {}
>>>>>>> 7afe793ff5357a93a081a4f62eb01c719dc4d164:src/app/pages/cobrar/cobrar.module.ts
