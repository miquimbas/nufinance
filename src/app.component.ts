
import { Component } from '@angular/core';
import { FileUploadComponent } from './components/file-upload.component';
import { DashboardComponent } from './components/dashboard.component';
import { TransactionListComponent } from './components/transaction-list.component';

@Component({
  selector: 'app-root',
  imports: [FileUploadComponent, DashboardComponent, TransactionListComponent],
  templateUrl: './app.component.html'
})
export class AppComponent {}
