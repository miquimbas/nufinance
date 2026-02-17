
import { Component, inject, signal } from '@angular/core';
import { FinanceService } from '../services/finance.service';

@Component({
  selector: 'app-file-upload',
  template: `
    <div class="flex flex-col gap-4">
      <div
        class="border-2 border-dashed border-slate-300 rounded-lg p-8 text-center hover:bg-slate-50 transition-colors cursor-pointer"
        (dragover)="onDragOver($event)"
        (drop)="onDrop($event)"
        (click)="fileInput.click()"
      >
        <input
          #fileInput
          type="file"
          class="hidden"
          accept=".csv"
          (change)="onFileSelected($event)"
        >
        <div class="flex flex-col items-center gap-2">
          <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="text-slate-400"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" x2="12" y1="3" y2="15"/></svg>
          <p class="text-lg font-medium text-slate-700">Drop your Nubank CSV here</p>
          <p class="text-sm text-slate-500">or click to browse</p>
        </div>

        @if (financeService.isProcessing()) {
          <div class="mt-4 text-blue-600 font-medium animate-pulse">
            Processing and Analyzing...
          </div>
        }
      </div>

      @if (financeService.transactions().length > 0) {
        <div class="flex justify-end">
          <button
            (click)="financeService.saveTransactionsToBackend()"
            class="bg-indigo-600 text-white px-6 py-2 rounded-lg font-medium hover:bg-indigo-700 transition-colors shadow-sm flex items-center gap-2"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>
            Save Transactions to Database
          </button>
        </div>
      }
    </div>
  `
})
export class FileUploadComponent {
  financeService = inject(FinanceService);

  onDragOver(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
  }

  onDrop(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    const files = event.dataTransfer?.files;
    if (files && files.length > 0) {
      this.readFile(files[0]);
    }
  }

  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      this.readFile(input.files[0]);
    }
  }

  private readFile(file: File) {
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      this.financeService.processCsv(text);
    };
    reader.readAsText(file);
  }
}
