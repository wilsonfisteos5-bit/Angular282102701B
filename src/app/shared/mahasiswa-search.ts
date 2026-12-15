import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class MahasiswaSearch {
  readonly query = signal('');
}
