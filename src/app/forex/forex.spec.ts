import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { Forex } from './forex';

describe('Forex', () => {
  let fixture: ComponentFixture<Forex>;
  let httpTesting: HttpTestingController;

  function createRates(): Record<string, number> {
    const rates: Record<string, number> = { IDR: 16000 };
    let codeIndex = 0;

    while (Object.keys(rates).length < 172) {
      const code = String.fromCharCode(
        65 + Math.floor(codeIndex / 676),
        65 + Math.floor((codeIndex % 676) / 26),
        65 + (codeIndex % 26),
      );
      codeIndex += 1;
      if (code !== 'IDR') {
        rates[code] = 0.1 + codeIndex / 1000;
      }
    }

    return rates;
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Forex],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();

    httpTesting = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(Forex);
    fixture.detectChanges();
    httpTesting.expectOne((request) =>
      request.urlWithParams.startsWith(
        'https://openexchangerates.org/api/latest.json?app_id=',
      ),
    ).flush({
      base: 'USD',
      timestamp: 1797292800,
      rates: createRates(),
    });
    fixture.detectChanges();
  });

  afterEach(() => {
    httpTesting.verify();
  });

  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('should render exchange rates returned by the API', () => {
    const rows = fixture.nativeElement.querySelectorAll('tbody tr') as NodeListOf<HTMLTableRowElement>;

    expect(rows.length).toBe(172);
    const idrRow = Array.from(rows).find((row) => row.cells[1].textContent?.trim() === 'IDR');
    expect(idrRow).toBeDefined();
    expect(idrRow?.cells[3].textContent).toContain('16,000.00');
    expect(idrRow?.cells[3].textContent).not.toContain('1.00');
    expect(fixture.nativeElement.querySelector('.table-footer').textContent).toContain('Total kurs: 172');
    expect(fixture.nativeElement.querySelector('#forex-page-size').value).toBe('200');
  });
});
