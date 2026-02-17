
import { Component, inject } from '@angular/core';
import { FinanceService } from '../services/finance.service';
import { CommonModule, DatePipe, CurrencyPipe } from '@angular/common';

@Component({
  selector: 'app-transaction-list',
  imports: [CommonModule, DatePipe, CurrencyPipe],
  template: `
    <div class="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden">
      <div class="p-6 border-b border-slate-100">
        <h3 class="text-lg font-semibold text-slate-800">Recent Transactions</h3>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full text-left text-sm">
          <thead class="bg-slate-50 text-slate-600 font-medium">
            <tr>
              <th class="px-6 py-3">Date</th>
              <th class="px-6 py-3">Description</th>
              <th class="px-6 py-3">Category</th>
              <th class="px-6 py-3">Type</th>
              <th class="px-6 py-3 text-right">Amount</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            @for (tx of financeService.transactions(); track tx.id) {
              <tr class="hover:bg-slate-50 transition-colors">
                <td class="px-6 py-4 text-slate-500">{{ tx.date | date:'dd MMM yyyy' }}</td>
                <td class="px-6 py-4 text-slate-900 font-medium truncate max-w-xs" [title]="tx.description">
                  {{ tx.description }}
                </td>
                <td class="px-6 py-4">
                  <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium"
                    [class.bg-blue-100]="tx.category === 'Food'"
                    [class.text-blue-800]="tx.category === 'Food'"
                    [class.bg-green-100]="tx.category === 'Income'"
                    [class.text-green-800]="tx.category === 'Income'"
                    [class.bg-purple-100]="tx.category === 'Subscriptions'"
                    [class.text-purple-800]="tx.category === 'Subscriptions'"
                    [class.bg-gray-100]="tx.category === 'Uncategorized'"
                    [class.text-gray-800]="tx.category === 'Uncategorized'"
                  >
                    {{ tx.category }}
                    @if (tx.isRecurring) { <span class="ml-1 text-[10px] opacity-75">(R)</span> }
                  </span>
                </td>
                <td class="px-6 py-4">
                  @if (tx.type === 'income') {
                    <span class="text-emerald-600">Income</span>
                  } @else {
                    <span class="text-rose-600">Expense</span>
                  }
                </td>
                <td class="px-6 py-4 text-right font-medium" 
                    [class.text-emerald-600]="tx.type === 'income'"
                    [class.text-rose-600]="tx.type === 'expense'">
                  {{ tx.amount | currency:'BRL':'symbol' }}
                </td>
              </tr>
            } @empty {
              <tr>
                <td colspan="5" class="px-6 py-8 text-center text-slate-400">
                  No transactions uploaded yet.
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </div>
  `
})
export class TransactionListComponent {
  financeService = inject(FinanceService);
}
