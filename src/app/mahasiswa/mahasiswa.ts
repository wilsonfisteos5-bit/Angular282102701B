import { HttpClient } from '@angular/common/http';
import { DOCUMENT } from '@angular/common';
import { AfterViewInit, Component, computed, inject, OnInit, Renderer2, signal } from '@angular/core';
import { RouterModule } from '@angular/router';
import { Footer } from '../footer/footer';
import { Header } from '../header/header';
import { Sidebar } from '../sidebar/sidebar';

const MAHASISWA_ENDPOINT = 'https://stmikpontianak.cloud/011100862/tampilMahasiswa.php';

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

  readonly mahasiswa = signal<MahasiswaData[]>([]);
  readonly expandedRow = signal<number | null>(null);
  readonly loading = signal(true);
  readonly loadError = signal<string | null>(null);
  readonly currentPage = signal(1);
  readonly pageSize = signal(10);
  readonly pageCount = computed(() => Math.max(1, Math.ceil(this.mahasiswa().length / this.pageSize())));
  readonly visibleMahasiswa = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize();
    return this.mahasiswa().slice(start, start + this.pageSize());
  });

  ngOnInit(): void {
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
