import { HttpClient, HttpParams } from '@angular/common/http';
import { DOCUMENT } from '@angular/common';
import { AfterViewInit, Component, computed, effect, inject, OnInit, Renderer2, signal } from '@angular/core';
import { RouterModule } from '@angular/router';
import { Footer } from '../footer/footer';
import { Header } from '../header/header';
import { MahasiswaSearch } from '../shared/mahasiswa-search';
import { Sidebar } from '../sidebar/sidebar';

const MAHASISWA_ENDPOINT = 'https://stmikpontianak.cloud/011100862/tampilMahasiswa.php';
const TAMBAH_MAHASISWA_ENDPOINT = 'https://stmikpontianak.cloud/011100862/tambahMahasiswa.php';

interface MahasiswaData {
  id: number;
  alamat: string;
  jenisKelamin: string;
  jp: string;
  nama: string;
  nim: string;
  statusNikah: string;
  tahunMasuk: string;
  tanggalLahir: string;
  tempatLahir: string;
  created: string;
}

@Component({
  imports: [RouterModule, Header, Sidebar, Footer],
  selector: 'app-mahasiswa',
  styleUrl: './mahasiswa.css',
  templateUrl: './mahasiswa.html',
})
export class Mahasiswa implements AfterViewInit, OnInit {
  private readonly http = inject(HttpClient);
  private readonly renderer = inject(Renderer2);
  private readonly document = inject(DOCUMENT);
  private readonly mahasiswaSearch = inject(MahasiswaSearch);

  readonly mahasiswa = signal<MahasiswaData[]>([]);
  readonly expandedRow = signal<number | null>(null);
  readonly loading = signal(true);
  readonly loadError = signal<string | null>(null);
  readonly saving = signal(false);
  readonly saveError = signal<string | null>(null);
  readonly saveSuccess = signal<string | null>(null);
  readonly currentPage = signal(1);
  readonly pageSize = signal(10);
  readonly searchTerm = this.mahasiswaSearch.query;
  readonly filteredMahasiswa = computed(() => {
    const query = this.searchTerm().trim().toLocaleLowerCase();
    if (!query) {
      return this.mahasiswa();
    }

    return this.mahasiswa().filter((item) =>
      [
        item.nim,
        item.nama,
        item.jenisKelamin,
        item.tempatLahir,
        item.tanggalLahir,
        item.jp,
        item.alamat,
        item.statusNikah,
        item.tahunMasuk,
      ].some((value) => value.toLocaleLowerCase().includes(query)),
    );
  });
  readonly pageCount = computed(() => Math.max(1, Math.ceil(this.filteredMahasiswa().length / this.pageSize())));
  readonly visibleMahasiswa = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize();
    return this.filteredMahasiswa().slice(start, start + this.pageSize());
  });

  private readonly resetSearchView = effect(() => {
    this.searchTerm();
    this.currentPage.set(1);
    this.expandedRow.set(null);
  });

  ngOnInit(): void {
    this.bindMahasiswa();
  }

  private bindMahasiswa(): void {
    this.loading.set(true);
    this.loadError.set(null);
    this.http.get<unknown>(MAHASISWA_ENDPOINT).subscribe({
      next: (response) => {
        const data = this.parseMahasiswa(response);
        if (data === null) {
          this.loadError.set('Format data dari server tidak sesuai.');
        } else {
          this.mahasiswa.set(data);
        }
        this.loading.set(false);
      },
      error: () => {
        this.loadError.set('Data mahasiswa gagal dimuat. Periksa koneksi atau izin akses server.');
        this.loading.set(false);
      },
    });
  }

  ngAfterViewInit(): void {
    this.renderer.removeClass(this.document.body, 'sidebar-open');
    this.renderer.addClass(this.document.body, 'sidebar-collapse');
  }

  toggleDetails(id: number): void {
    this.expandedRow.update((expanded) => expanded === id ? null : id);
  }

  setPage(page: number): void {
    this.currentPage.set(Math.min(Math.max(1, page), this.pageCount()));
    this.expandedRow.set(null);
  }

  setPageSize(event: Event): void {
    const value = Number((event.target as HTMLSelectElement).value);
    if ([10, 25, 50, 100].includes(value)) {
      this.pageSize.set(value);
      this.currentPage.set(1);
      this.expandedRow.set(null);
    }
  }

  saveMahasiswa(event: SubmitEvent): void {
    event.preventDefault();
    const form = event.currentTarget;
    if (!(form instanceof HTMLFormElement) || this.saving()) {
      return;
    }

    const formData = new FormData(form);
    const value = (name: string) => String(formData.get(name) ?? '').trim();
    const mahasiswa = {
      NIM: value('nim'),
      Nama: value('nama'),
      JenisKelamin: value('jenisKelamin'),
      TempatLahir: value('tempatLahir'),
      TanggalLahir: value('tanggalLahir'),
      JP: value('jurusan'),
      Alamat: value('alamat'),
      StatusNikah: value('statusPernikahan'),
      TahunMasuk: value('tahunMasuk'),
    };

    this.saving.set(true);
    this.saveError.set(null);
    this.saveSuccess.set(null);

    const params = new HttpParams()
      .set('alamat', mahasiswa.Alamat)
      .set('jenisKelamin', mahasiswa.JenisKelamin)
      .set('jp', mahasiswa.JP)
      .set('nama', mahasiswa.Nama)
      .set('nim', mahasiswa.NIM)
      .set('statusPernikahan', mahasiswa.StatusNikah)
      .set('tahunMasuk', mahasiswa.TahunMasuk)
      .set('tanggalLahir', mahasiswa.TanggalLahir)
      .set('tempatLahir', mahasiswa.TempatLahir);

    this.http.get<unknown>(TAMBAH_MAHASISWA_ENDPOINT, { params }).subscribe({
      next: (response) => {
        const result = this.readSaveResponse(response);
        if (result === null) {
          this.saveError.set('Server tidak mengembalikan status penyimpanan yang valid.');
          this.saving.set(false);
          return;
        }

        if (result.status.toLowerCase() !== 'success') {
          this.saveError.set(`${result.status} --> ${result.message}`);
          this.saving.set(false);
          return;
        }

        this.saveSuccess.set(`${result.status} --> ${result.message}`);
        this.currentPage.set(1);
        this.expandedRow.set(null);
        form.reset();
        this.bindMahasiswa();
        this.document.getElementById('tambahModal')
          ?.querySelector<HTMLButtonElement>('[data-bs-dismiss="modal"]')
          ?.click();
        this.saving.set(false);
      },
      error: () => {
        this.saveError.set('Data mahasiswa gagal disimpan ke server. Periksa koneksi atau endpoint penyimpanan.');
        this.saving.set(false);
      },
    });
  }

  private readSaveResponse(response: unknown): { status: string; message: string } | null {
    if (typeof response !== 'object' || response === null || Array.isArray(response)) {
      return null;
    }

    const result = response as Record<string, unknown>;
    if (typeof result['status'] !== 'string' || typeof result['message'] !== 'string') {
      return null;
    }

    return { status: result['status'], message: result['message'] };
  }

  private parseMahasiswa(response: unknown): MahasiswaData[] | null {
    if (!Array.isArray(response)) {
      return null;
    }

    const fields = [
      'Alamat',
      'JenisKelamin',
      'JP',
      'Nama',
      'NIM',
      'StatusNikah',
      'TahunMasuk',
      'TanggalLahir',
      'TempatLahir',
      'Created',
    ] as const;
    const data: MahasiswaData[] = [];

    for (const [id, value] of response.entries()) {
      if (typeof value !== 'object' || value === null || Array.isArray(value)) {
        return null;
      }

      const record = value as Record<string, unknown>;
      if (!fields.every((field) => typeof record[field] === 'string')) {
        return null;
      }

      data.push({
        id,
        alamat: record['Alamat'] as string,
        jenisKelamin: record['JenisKelamin'] as string,
        jp: record['JP'] as string,
        nama: record['Nama'] as string,
        nim: record['NIM'] as string,
        statusNikah: record['StatusNikah'] as string,
        tahunMasuk: record['TahunMasuk'] as string,
        tanggalLahir: record['TanggalLahir'] as string,
        tempatLahir: record['TempatLahir'] as string,
        created: record['Created'] as string,
      });
    }

    return data;
  }
}
