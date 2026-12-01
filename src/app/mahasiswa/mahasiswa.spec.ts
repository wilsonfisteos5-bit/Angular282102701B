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

  it('should toggle the additional row details', () => {
    const expandButton = fixture.nativeElement.querySelector('.row-add') as HTMLButtonElement;
    expandButton.click();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.details-row')).toBeTruthy();

    expandButton.click();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.details-row')).toBeNull();
  });
});
