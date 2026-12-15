import { Component, inject, signal } from '@angular/core';
import { MahasiswaSearch } from '../shared/mahasiswa-search';
import { ThemeService } from '../shared/theme.service';

@Component({
  imports: [],
  selector: 'app-header',
  styleUrl: './header.css',
  templateUrl: './header.html',
})
export class Header {
  readonly mahasiswaSearch = inject(MahasiswaSearch);
  readonly theme = inject(ThemeService);
  readonly searchOpen = signal(false);

  toggleSearch(): void {
    this.searchOpen.update((open) => !open);
  }

  updateSearch(event: Event): void {
    this.mahasiswaSearch.query.set((event.target as HTMLInputElement).value);
  }
}
