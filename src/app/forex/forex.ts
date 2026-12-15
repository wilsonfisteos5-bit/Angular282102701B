import { formatCurrency } from '@angular/common';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { Footer } from '../footer/footer';
import { Header } from '../header/header';
import { Sidebar } from '../sidebar/sidebar';

type ForexRate = {
  number: number;
  symbol: string;
  name: string;
  rate: string;
};

type ExchangeRatesResponse = {
  base: string;
  timestamp: number;
  rates: Record<string, number>;
};

const EXCHANGE_RATES_URL = 'https://openexchangerates.org/api/latest.json?app_id=c15c7fdf9324437f9d79d600fd8aac26';

function isExchangeRatesResponse(value: unknown): value is ExchangeRatesResponse {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const response = value as Record<string, unknown>;
  const rates = response['rates'];

  return (
    response['base'] === 'USD' &&
    typeof response['timestamp'] === 'number' &&
    Number.isFinite(response['timestamp']) &&
    typeof rates === 'object' &&
    rates !== null &&
    typeof (rates as Record<string, unknown>)['IDR'] === 'number' &&
    (rates as Record<string, number>)['IDR'] > 0 &&
    Object.values(rates).every((rate) => typeof rate === 'number' && Number.isFinite(rate) && rate > 0)
  );
}

@Component({
  imports: [RouterLink, RouterLinkActive, Header, Sidebar, Footer],
  selector: 'app-forex',
  styleUrl: './forex.css',
  templateUrl: './forex.html',
})
export class Forex implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly searchTerm = signal('');
  private readonly forexRates = signal<ForexRate[]>([]);

  protected readonly today = signal(this.formatDateTime(new Date()));
  protected readonly loading = signal(true);
  protected readonly loadError = signal<string | null>(null);
  protected readonly pageSize = signal(200);
  protected readonly currentPage = signal(1);
  protected readonly totalRates = computed(() => this.forexRates().length);

  protected readonly filteredRates = computed(() => {
    const query = this.searchTerm().trim().toLocaleLowerCase();
    return this.forexRates().filter((rate) =>
      `${rate.number} ${rate.symbol} ${rate.name} ${rate.rate}`
        .toLocaleLowerCase()
        .includes(query),
    );
  });

  protected readonly pageCount = computed(() =>
    Math.max(1, Math.ceil(this.filteredRates().length / this.pageSize())),
  );

  protected readonly visibleRates = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize();
    return this.filteredRates().slice(start, start + this.pageSize());
  });

  ngOnInit(): void {
    this.loadRates();
  }

  protected searchForex(event: Event): void {
    this.searchTerm.set((event.target as HTMLInputElement).value);
    this.currentPage.set(1);
  }

  protected setPageSize(event: Event): void {
    const size = Number((event.target as HTMLSelectElement).value);
    if ([10, 25, 50, 100, 200].includes(size)) {
      this.pageSize.set(size);
      this.currentPage.set(1);
    }
  }

  protected setPage(page: number): void {
    this.currentPage.set(Math.min(Math.max(page, 1), this.pageCount()));
  }

  private loadRates(): void {
    this.loading.set(true);
    this.loadError.set(null);

    this.http.get<unknown>(EXCHANGE_RATES_URL).subscribe({
      next: (response) => {
        if (!isExchangeRatesResponse(response)) {
          this.loadError.set('Format data kurs dari server tidak valid.');
          this.loading.set(false);
          return;
        }

        const currencyNames = new Intl.DisplayNames(['id-ID'], { type: 'currency' });
        const rates = Object.entries(response.rates)
          .sort(([currencyA], [currencyB]) => currencyA.localeCompare(currencyB))
          .map(([currency, ratePerUsd], index) => ({
            number: index + 1,
            symbol: currency,
            name: currencyNames.of(currency) ?? currency,
            rate: formatCurrency(ratePerUsd, 'en-US', '', currency, '1.2-2'),
          }));

        this.forexRates.set(rates);
        this.today.set(this.formatDateTime(new Date(response.timestamp * 1000)));
        this.loading.set(false);
      },
      error: (error: unknown) => {
        const message =
          error instanceof HttpErrorResponse &&
          typeof error.error === 'object' &&
          error.error !== null &&
          typeof error.error.error === 'string'
            ? error.error.error
            : 'Gagal memuat data kurs forex. Silakan coba lagi nanti.';
        this.loadError.set(message);
        this.loading.set(false);
      },
    });
  }

  private formatDateTime(date: Date): string { return new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }).format(date); }
}
