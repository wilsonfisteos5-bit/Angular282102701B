import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { Mahasiswa } from './mahasiswa';

describe('Mahasiswa', () => {
  let component: Mahasiswa;
  let fixture: ComponentFixture<Mahasiswa>;
  let httpTestingController: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Mahasiswa],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();

    httpTestingController = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(Mahasiswa);
    component = fixture.componentInstance;
    fixture.detectChanges();
    httpTestingController.expectOne('https://stmikpontianak.cloud/011100862/tampilMahasiswa.php').flush(
      Array.from({ length: 12 }, (_, index) => ({
        Alamat: 'Alamat contoh',
        JenisKelamin: 'Laki-laki',
        JP: 'TI/TI',
        Nama: `Mahasiswa ${index + 1}`,
        NIM: `${String(index + 1).padStart(10, '0')}`,
        StatusNikah: 'Belum Menikah',
        TahunMasuk: '2025',
        TanggalLahir: '2000-01-01',
        TempatLahir: 'Pontianak',
        Created: '2025-01-01 10:00:00',
      })),
    );
    await fixture.whenStable();
    fixture.detectChanges();
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should show ten rows per page and paginate the endpoint results', () => {
    expect(fixture.nativeElement.querySelectorAll('tbody > tr:not(.details-row)')).toHaveLength(10);
    expect(component.pageCount()).toBe(2);

    component.setPage(2);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelectorAll('tbody > tr:not(.details-row)')).toHaveLength(2);
  });

  it('should search across student fields and reset pagination', () => {
    component.setPage(2);
    const searchButton = fixture.nativeElement.querySelector('.navbar-search-control button') as HTMLButtonElement;
    searchButton.click();
    fixture.detectChanges();

    const search = fixture.nativeElement.querySelector('#navbar-search-input') as HTMLInputElement;
    search.value = '  mahasiswa 1 ';
    search.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();

    expect(component.currentPage()).toBe(1);
    expect(fixture.nativeElement.querySelectorAll('tbody > tr:not(.details-row)')).toHaveLength(4);
    expect(fixture.nativeElement.querySelector('.mahasiswa-table tbody tr td:nth-child(3)')?.textContent.trim()).toBe('Mahasiswa 1');
    expect(component.filteredMahasiswa().every((item) => item.nama.toLowerCase().includes('mahasiswa 1'))).toBe(true);

    search.value = 'no matching student';
    search.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('tbody .table-message')?.textContent).toContain('Tidak ada data mahasiswa yang cocok');
  });

  it('should toggle the additional row details', () => {
    const expandButton = fixture.nativeElement.querySelector('.row-add') as HTMLButtonElement;
    expandButton.click();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.details-row')).toBeTruthy();

    expandButton.click();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.details-row')).toBeNull();
  });

  it('should add a student through the add endpoint and reload the table', () => {
    const form = fixture.nativeElement.querySelector('.tambah-mahasiswa-form') as HTMLFormElement;
    const fields: Record<string, string> = {
      nim: '1234567890',
      nama: 'Mahasiswa Baru',
      jenisKelamin: 'Laki-laki',
      tempatLahir: 'Pontianak',
      tanggalLahir: '2002-05-10',
      jurusan: 'TI/TI',
      alamat: 'Alamat baru',
      statusPernikahan: 'Belum Menikah',
      tahunMasuk: '2026',
    };

    for (const [name, value] of Object.entries(fields)) {
      (form.elements.namedItem(name) as HTMLInputElement | HTMLSelectElement).value = value;
    }

    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();

    const request = httpTestingController.expectOne((req) =>
      req.method === 'GET'
      && req.url === 'https://stmikpontianak.cloud/011100862/tambahMahasiswa.php'
      && req.params.get('nim') === '1234567890'
      && req.params.get('nama') === 'Mahasiswa Baru'
      && req.params.get('jenisKelamin') === 'Laki-laki'
      && req.params.get('jp') === 'TI/TI'
      && req.params.get('statusPernikahan') === 'Belum Menikah',
    );
    request.flush({ status: 'success', message: 'Data berhasil ditambahkan' });
    const refreshRequest = httpTestingController.expectOne('https://stmikpontianak.cloud/011100862/tampilMahasiswa.php');
    refreshRequest.flush([
      {
        Alamat: 'Alamat baru',
        JenisKelamin: 'Laki-laki',
        JP: 'TI/TI',
        Nama: 'Mahasiswa Baru',
        NIM: '1234567890',
        StatusNikah: 'Belum Menikah',
        TahunMasuk: '2026',
        TanggalLahir: '2002-05-10',
        TempatLahir: 'Pontianak',
        Created: '2026-12-08',
      },
    ]);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.mahasiswa-table tbody tr td:nth-child(2)')?.textContent.trim()).toBe('1234567890');
    expect(fixture.nativeElement.querySelector('.text-success[role="status"]')?.textContent).toContain('success --> Data berhasil ditambahkan');
  });

  it('should show server validation errors without treating them as successful saves', () => {
    const form = fixture.nativeElement.querySelector('.tambah-mahasiswa-form') as HTMLFormElement;
    (form.elements.namedItem('nim') as HTMLInputElement).value = '07842313';
    (form.elements.namedItem('nama') as HTMLInputElement).value = 'Mahasiswa';

    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();

    const request = httpTestingController.expectOne((req) =>
      req.method === 'GET'
      && req.url === 'https://stmikpontianak.cloud/011100862/tambahMahasiswa.php',
    );
    request.flush({ status: 'error', message: 'Record dengan NIM: 07842313 sudah ada di sistem' });
    fixture.detectChanges();

    expect(component.saveError()).toBe('error --> Record dengan NIM: 07842313 sudah ada di sistem');
    expect(component.saveSuccess()).toBeNull();
    expect((form.elements.namedItem('nim') as HTMLInputElement).value).toBe('07842313');
    expect(fixture.nativeElement.querySelector('.tambah-mahasiswa-form [role="alert"]')?.textContent)
      .toContain('Record dengan NIM: 07842313 sudah ada di sistem');
    httpTestingController.expectNone('https://stmikpontianak.cloud/011100862/tampilMahasiswa.php');
  });
});
