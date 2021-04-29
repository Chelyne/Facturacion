import { NgModule } from '@angular/core';
import { Routes, RouterModule } from '@angular/router';

<<<<<<< HEAD:src/app/pages/print/print-routing.module.ts
import { PrintPage } from './print.page';
=======
import { CobrarPage } from './cobrar.page';
>>>>>>> 7afe793ff5357a93a081a4f62eb01c719dc4d164:src/app/pages/cobrar/cobrar-routing.module.ts

const routes: Routes = [
  {
    path: '',
<<<<<<< HEAD:src/app/pages/print/print-routing.module.ts
    component: PrintPage
=======
    component: CobrarPage
>>>>>>> 7afe793ff5357a93a081a4f62eb01c719dc4d164:src/app/pages/cobrar/cobrar-routing.module.ts
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
<<<<<<< HEAD:src/app/pages/print/print-routing.module.ts
export class PrintPageRoutingModule {}
=======
export class CobrarPageRoutingModule {}
>>>>>>> 7afe793ff5357a93a081a4f62eb01c719dc4d164:src/app/pages/cobrar/cobrar-routing.module.ts
