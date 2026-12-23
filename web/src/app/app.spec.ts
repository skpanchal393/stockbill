import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';
import { errorMessage } from './core/errors';
import { HttpErrorResponse } from '@angular/common/http';

describe('App', () => {
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([]), provideHttpClient()],
    }).compileComponents();
  });

  it('shows the GST report link only to admins', () => {
    localStorage.setItem('stockbill.user', JSON.stringify({ id: 1, name: 'S', email: 's@x.dev', role: 'staff' }));
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).querySelector('nav')?.textContent ?? '';
    expect(text).toContain('Invoices');
    expect(text).not.toContain('GST report');
  });
});

describe('errorMessage', () => {
  it('joins Laravel validation errors', () => {
    const err = new HttpErrorResponse({ status: 422, error: { errors: { stock: ['Not enough stock.'], items: ['Bad item.'] } } });
    expect(errorMessage(err)).toBe('Not enough stock. Bad item.');
  });
});
