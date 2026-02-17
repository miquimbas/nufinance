
import { Injectable, computed, signal, inject } from '@angular/core';
import { GoogleGenAI, Type } from "@google/genai";

export interface Transaction {
  id: string;
  date: Date;
  amount: number;
  description: string;
  category: string;
  isRecurring: boolean;
  type: 'expense' | 'income';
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
  private transactionsSignal = signal<Transaction[]>([]);
  private isProcessingSignal = signal<boolean>(false);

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
    // Sort logic requires real dates, simple sort here for demo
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
    // this.ai = new GoogleGenAI({ apiKey: process.env['GEMINI_API_KEY'] || '' });
    this.ai = new GoogleGenAI({ apiKey: "AIzaSyCN0KBVDnkBG3fDM10obN7ZQqJZlmxxlrE" });
  }

  async processCsv(fileContent: string) {
    this.isProcessingSignal.set(true);
    try {
      const lines = fileContent.split('\n');
      const newTransactions: Transaction[] = [];
      const currentIds = new Set(this.transactionsSignal().map(t => t.id));

      // Skip header (index 0)
      for (let i = 1; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;

        // Simple CSV split considering quotes logic is minimal for this demo
        // Format: Data,Valor,Identificador,Descrição
        const parts = line.split(',');

        if (parts.length < 4) continue;

        const dateStr = parts[0];
        const valStr = parts[1];
        const id = parts[2];
        // Description might contain commas, so we join the rest
        const desc = parts.slice(3).join(',');

        if (currentIds.has(id)) continue; // Deduplication

        const dateParts = dateStr.split('/'); // DD/MM/YYYY
        const date = new Date(
          parseInt(dateParts[2]),
          parseInt(dateParts[1]) - 1,
          parseInt(dateParts[0])
        );

        const amount = parseFloat(valStr);
        const type = amount >= 0 ? 'income' : 'expense';

        let category = 'Uncategorized';
        let isRecurring = false;

        // Basic Rules Engine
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
          type
        });
      }

      // Add to state immediately
      this.transactionsSignal.update(curr => [...curr, ...newTransactions]);

      // Trigger AI enrichment for uncategorized expenses
      this.enrichTransactionsWithAI(newTransactions.filter(t => t.category === 'Uncategorized' && t.type === 'expense'));

    } catch (e) {
      console.error('Error parsing CSV', e);
      alert('Failed to parse CSV. Check format.');
    } finally {
      this.isProcessingSignal.set(false);
    }
  }

  private async enrichTransactionsWithAI(transactions: Transaction[]) {
    if (transactions.length === 0) return;

    // Process in batches to be safe with tokens, let's do a small batch for demo
    const batch = transactions.slice(0, 15); // Limit for demo speed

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
