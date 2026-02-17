
import { Component, ElementRef, ViewChild, effect, inject } from '@angular/core';
import { FinanceService } from '../services/finance.service';
import * as d3 from 'd3';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-dashboard',
  imports: [CommonModule],
  templateUrl: './dashboard.component.html'
})
export class DashboardComponent {
  financeService = inject(FinanceService);
  
  @ViewChild('trendChart') trendChartRef!: ElementRef;
  @ViewChild('catChart') catChartRef!: ElementRef;

  constructor() {
    effect(() => {
      const insights = this.financeService.insights();
      if (insights.monthlyTrend.length > 0) {
        // Use timeout to wait for view render
        setTimeout(() => {
          this.renderTrendChart(insights.monthlyTrend);
          this.renderCategoryChart(insights.topCategories);
        }, 0);
      }
    });
  }

  private renderTrendChart(data: { month: string; amount: number }[]) {
    if (!this.trendChartRef) return;
    const element = this.trendChartRef.nativeElement;
    d3.select(element).selectAll('*').remove();

    const margin = { top: 20, right: 20, bottom: 30, left: 40 };
    const width = element.clientWidth - margin.left - margin.right;
    const height = 250 - margin.top - margin.bottom;

    const svg = d3.select(element)
      .append('svg')
      .attr('width', width + margin.left + margin.right)
      .attr('height', height + margin.top + margin.bottom)
      .append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    const x = d3.scaleBand()
      .range([0, width])
      .padding(0.1);
    const y = d3.scaleLinear()
      .range([height, 0]);

    x.domain(data.map(d => d.month));
    y.domain([0, d3.max(data, d => d.amount) || 0]);

    svg.append('g')
      .attr('transform', `translate(0,${height})`)
      .call(d3.axisBottom(x));

    svg.append('g')
      .call(d3.axisLeft(y).ticks(5).tickFormat(d => `$${d}`));

    svg.selectAll('.bar')
      .data(data)
      .enter().append('rect')
      .attr('class', 'fill-blue-500 hover:fill-blue-600 transition-colors')
      .attr('x', d => x(d.month) || 0)
      .attr('width', x.bandwidth())
      .attr('y', d => y(d.amount))
      .attr('height', d => height - y(d.amount));
  }

  private renderCategoryChart(data: { category: string; amount: number }[]) {
    if (!this.catChartRef) return;
    const element = this.catChartRef.nativeElement;
    d3.select(element).selectAll('*').remove();

    // Take top 5 for pie chart, aggregate others
    let chartData = data;
    if (data.length > 5) {
      const top5 = data.slice(0, 5);
      const others = data.slice(5).reduce((acc, curr) => acc + curr.amount, 0);
      chartData = [...top5, { category: 'Others', amount: others }];
    }

    const width = 250;
    const height = 250;
    const radius = Math.min(width, height) / 2;

    const svg = d3.select(element)
      .append('svg')
      .attr('width', width)
      .attr('height', height)
      .append('g')
      .attr('transform', `translate(${width / 2},${height / 2})`);

    const color = d3.scaleOrdinal()
      .domain(chartData.map(d => d.category))
      .range(d3.schemeSet2);

    const pie = d3.pie<{ category: string; amount: number }>()
      .value(d => d.amount);

    const arc = d3.arc<d3.PieArcDatum<{ category: string; amount: number }>>()
      .innerRadius(60) // Donut
      .outerRadius(radius);

    svg.selectAll('path')
      .data(pie(chartData))
      .enter()
      .append('path')
      .attr('d', arc)
      .attr('fill', (d) => color(d.data.category) as string)
      .attr('stroke', 'white')
      .style('stroke-width', '2px')
      .style('opacity', 0.9);
      
    // Center Text
    svg.append("text")
       .attr("text-anchor", "middle")
       .attr("dy", "0.35em")
       .attr("class", "text-sm font-semibold fill-slate-500")
       .text("Expenses");
  }
}
