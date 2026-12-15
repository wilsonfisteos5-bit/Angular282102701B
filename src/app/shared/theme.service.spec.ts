import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ThemeService } from './theme.service';

describe('ThemeService', () => {
  let wrapper: HTMLDivElement;

  beforeEach(() => {
    localStorage.removeItem('app-theme-mode');
    wrapper = document.createElement('div');
    wrapper.className = 'app-wrapper';
    document.body.append(wrapper);
  });

  afterEach(() => {
    wrapper.remove();
    localStorage.removeItem('app-theme-mode');
  });

  it('applies and persists the selected theme across the document', () => {
    TestBed.configureTestingModule({
      providers: [provideRouter([])],
    });

    const theme = TestBed.inject(ThemeService);
    theme.setMode('light');

    expect(document.documentElement.getAttribute('data-bs-theme')).toBe('light');
    expect(document.body.getAttribute('data-bs-theme')).toBe('light');
    expect(wrapper.getAttribute('data-bs-theme')).toBe('light');
    expect(localStorage.getItem('app-theme-mode')).toBe('light');
  });

  it('keeps auto selected while applying the resolved system theme', () => {
    TestBed.configureTestingModule({
      providers: [provideRouter([])],
    });

    const theme = TestBed.inject(ThemeService);
    theme.setMode('auto');

    expect(theme.mode()).toBe('auto');
    expect(document.documentElement.getAttribute('data-bs-theme')).toBe(theme.effectiveTheme());
    expect(localStorage.getItem('app-theme-mode')).toBe('auto');
  });
});
