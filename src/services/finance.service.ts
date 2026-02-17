
import { Injectable, computed, signal, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { GoogleGenAI, Type } from "@google/genai";
import { lastValueFrom } from 'rxjs';

export interface Transaction {
  id: string;
  date: Date;
  amount: number;
  description: string;
  category: string;
  isRecurring: boolean;
  type: 'expense' | 'income';
  source?: string;
}

export interface SpendingInsight {
  totalIncome: number;
  totalExpenses: number;
  balance: number;
  topCategories: { category: string; amount: number }[];
  monthlyTrend: { month: string; amount: number }[];
  recurringExpenses: number;
}

@Injectable({
  providedIn: 'root'
})
export class FinanceService {
  private http = inject(HttpClient);
  private transactionsSignal = signal<Transaction[]>([]);
  private isProcessingSignal = signal<boolean>(false);
  private apiUrl = 'http://localhost:8080/transactions';

  readonly transactions = this.transactionsSignal.asReadonly();
  readonly isProcessing = this.isProcessingSignal.asReadonly();

  // Derived state for dashboard
  readonly insights = computed<SpendingInsight>(() => {
    const txs = this.transactionsSignal();
    const income = txs.filter(t => t.type === 'income').reduce((acc, t) => acc + t.amount, 0);
    const expenses = txs.filter(t => t.type === 'expense').reduce((acc, t) => acc + Math.abs(t.amount), 0);

    // Top Categories
    const catMap = new Map<string, number>();
    txs.filter(t => t.type === 'expense').forEach(t => {
      catMap.set(t.category, (catMap.get(t.category) || 0) + Math.abs(t.amount));
    });
    const topCategories = Array.from(catMap.entries())
      .map(([category, amount]) => ({ category, amount }))
      .sort((a, b) => b.amount - a.amount);

    // Monthly Trend (Last 6 months)
    const trendMap = new Map<string, number>();
    txs.filter(t => t.type === 'expense').forEach(t => {
      const monthKey = t.date.toLocaleString('default', { month: 'short', year: '2-digit' });
      trendMap.set(monthKey, (trendMap.get(monthKey) || 0) + Math.abs(t.amount));
    });
    const monthlyTrend = Array.from(trendMap.entries())
      .map(([month, amount]) => ({ month, amount }));

    const recurringExpenses = txs
      .filter(t => t.isRecurring && t.type === 'expense')
      .reduce((acc, t) => acc + Math.abs(t.amount), 0);

    return {
      totalIncome: income,
      totalExpenses: expenses,
      balance: income - expenses,
      topCategories,
      monthlyTrend,
      recurringExpenses
    };
  });

  private ai: GoogleGenAI;

  constructor() {
    this.ai = new GoogleGenAI({ apiKey: "AIzaSyCN0KBVDnkBG3fDM10obN7ZQqJZlmxxlrE" });
    this.fetchTransactionsFromBackend();
  }

  async fetchTransactionsFromBackend() {
    try {
      const data = await lastValueFrom(this.http.get<any[]>(this.apiUrl));
      const mapped = data.map(t => ({
        id: t.id,
        date: new Date(t.date),
        amount: t.type === 'OUTPUT' ? -t.amount : t.amount,
        description: t.description,
        category: t.category,
        isRecurring: false, // Backend doesn't store this yet
        type: t.type === 'INPUT' ? 'income' : 'expense' as any,
        source: t.source
      }));
      this.transactionsSignal.set(mapped);
    } catch (e) {
      console.error('Failed to fetch transactions', e);
    }
  }

  async saveTransactionsToBackend() {
    this.isProcessingSignal.set(true);
    try {
      const txs = this.transactionsSignal();
      const payload = txs.map(t => ({
        date: t.date.toISOString().split('T')[0],
        description: t.description,
        amount: Math.abs(t.amount),
        category: t.category,
        type: t.type === 'income' ? 'INPUT' : 'OUTPUT',
        source: t.source || 'Nubank'
      }));

      await lastValueFrom(this.http.post(this.apiUrl, payload));
      alert('Transactions saved successfully!');
    } catch (e) {
      console.error('Failed to save transactions', e);
      alert('Error saving transactions to backend.');
    } finally {
      this.isProcessingSignal.set(false);
    }
  }

  async processCsv(fileContent: string) {
    this.isProcessingSignal.set(true);
    try {
      const lines = fileContent.split('\n');
      const newTransactions: Transaction[] = [];
      const currentIds = new Set(this.transactionsSignal().map(t => t.id));

      for (let i = 1; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;
        const parts = line.split(',');
        if (parts.length < 4) continue;

        const dateStr = parts[0];
        const valStr = parts[1];
        const id = parts[2];
        const desc = parts.slice(3).join(',');

        if (currentIds.has(id)) continue;

        const dateParts = dateStr.split('/');
        const date = new Date(
          parseInt(dateParts[2]),
          parseInt(dateParts[1]) - 1,
          parseInt(dateParts[0])
        );

        const amount = parseFloat(valStr);
        const type = amount >= 0 ? 'income' : 'expense';

        let category = 'Uncategorized';
        let isRecurring = false;

        const lowerDesc = desc.toLowerCase();
        if (lowerDesc.includes('ifood') || lowerDesc.includes('restaurante')) category = 'Food';
        else if (lowerDesc.includes('uber') || lowerDesc.includes('posto')) category = 'Transport';
        else if (lowerDesc.includes('netflix') || lowerDesc.includes('spotify')) {
          category = 'Subscriptions';
          isRecurring = true;
        }
        else if (type === 'income') category = 'Income';

        newTransactions.push({
          id,
          date,
          amount,
          description: desc,
          category,
          isRecurring,
          type,
          source: 'Nubank'
        });
      }

      this.transactionsSignal.update(curr => [...curr, ...newTransactions]);
      await this.enrichTransactionsWithAI(newTransactions.filter(t => t.category === 'Uncategorized' && t.type === 'expense'));

    } catch (e) {
      console.error('Error parsing CSV', e);
      alert('Failed to parse CSV. Check format.');
    } finally {
      this.isProcessingSignal.set(false);
    }
  }

  private async enrichTransactionsWithAI(transactions: Transaction[]) {
    if (transactions.length === 0) return;
    const batch = transactions.slice(0, 15);

    const prompt = `
      Categorize these transactions based on description. 
      Return a JSON array where each object has 'id', 'category', and 'isRecurring' (boolean).
      Categories: Food, Transport, Utilities, Health, Leisure, Groceries, Shopping, Education.
      Mark isRecurring=true for subscriptions or regular bills.
      
      Transactions:
      ${JSON.stringify(batch.map(t => ({ id: t.id, desc: t.description, amount: t.amount })))}
    `;

    try {
      const response = await this.ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                category: { type: Type.STRING },
                isRecurring: { type: Type.BOOLEAN }
              }
            }
          }
        }
      });

      const enrichedData = JSON.parse(response.text || '[]') as any[];

      this.transactionsSignal.update(current => {
        return current.map(t => {
          const enrichment = enrichedData.find((e: any) => e.id === t.id);
          if (enrichment) {
            return {
              ...t,
              category: enrichment.category,
              isRecurring: enrichment.isRecurring
            };
          }
          return t;
        });
      });

    } catch (err) {
      console.error('AI Enrichment failed', err);
    }
  }
}
