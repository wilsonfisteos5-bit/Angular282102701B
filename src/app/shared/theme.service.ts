import { DOCUMENT } from '@angular/common';
import { computed, inject, Injectable, signal } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';

export type ThemeMode = 'light' | 'dark' | 'auto';
type ResolvedTheme = Exclude<ThemeMode, 'auto'>;

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly document = inject(DOCUMENT);
  private readonly router = inject(Router);
  private readonly window = this.document.defaultView;
  private readonly systemTheme = signal<ResolvedTheme>('light');

  readonly mode = signal<ThemeMode>('dark');
  readonly effectiveTheme = computed(() =>
    this.mode() === 'auto' ? this.systemTheme() : this.mode(),
  );

  constructor() {
    const savedMode = this.window?.localStorage.getItem('app-theme-mode');
    if (savedMode === 'light' || savedMode === 'dark' || savedMode === 'auto') {
      this.mode.set(savedMode);
    }

    const colorScheme =
      this.window && typeof this.window.matchMedia === 'function'
        ? this.window.matchMedia('(prefers-color-scheme: dark)')
        : null;
    this.systemTheme.set(colorScheme?.matches ? 'dark' : 'light');
    this.applyTheme();

    colorScheme?.addEventListener('change', (event) => {
      this.systemTheme.set(event.matches ? 'dark' : 'light');
      if (this.mode() === 'auto') {
        this.applyTheme();
      }
    });

    this.router.events
      .pipe(filter((event) => event instanceof NavigationEnd))
      .subscribe(() => this.applyTheme());
  }

  setMode(mode: ThemeMode): void {
    this.mode.set(mode);
    this.window?.localStorage.setItem('app-theme-mode', mode);
    this.applyTheme();
  }

  private applyTheme(): void {
    const theme = this.effectiveTheme();
    this.document.documentElement.setAttribute('data-bs-theme', theme);
    this.document.body.setAttribute('data-bs-theme', theme);
    this.document
      .querySelector<HTMLMetaElement>('meta[name="theme-color"]')
      ?.setAttribute('content', theme === 'dark' ? '#212529' : '#f8f9fa');

    this.document.querySelectorAll('.app-wrapper, .admin-shell').forEach((element) => {
      element.setAttribute('data-bs-theme', theme);
    });
  }
}
