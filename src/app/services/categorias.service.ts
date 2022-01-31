import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';

@Injectable({
  providedIn: 'root'
})
export class CategoriasService {
  constructor(private http: HttpClient) { }
  getData() {
    return this.http.get('../../assets/data/tooby.json');
  }
  getDataCilindrosOpticaCusco() {
    return this.http.get('../../assets/data/cilindroOpticaCusco.json');
  }
  getDataBifocal() {
    return this.http.get('../../assets/data/bifocal.json');
  }
}
