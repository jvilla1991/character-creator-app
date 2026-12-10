import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from './auth.service';
import { DEMO_MODE_KEY, environment } from '../../../environments/environment';

describe('AuthService register', () => {
  let service: AuthService;
  let http: HttpTestingController;
  const url = `${environment.authApiUrl}/api/v1/auth/register`;
  const KEYS = ['token', 'username', DEMO_MODE_KEY];
  let saved: (string | null)[];

  beforeEach(() => {
    saved = KEYS.map(k => localStorage.getItem(k));
    KEYS.forEach(k => localStorage.removeItem(k));
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    KEYS.forEach((k, i) => {
      const value = saved[i];
      if (value === null) localStorage.removeItem(k); else localStorage.setItem(k, value);
    });
  });

  it('sends the four things the form asks for, and no last name', () => {
    service.register('Sera', 'sera@example.com', 'seraphina', 'secret88').subscribe();

    const req = http.expectOne(url);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({
      firstName: 'Sera', email: 'sera@example.com', userName: 'seraphina', password: 'secret88',
    });
    req.flush({ success: true, token: 't' });
  });

  it('keeps the token and username once the account is created', () => {
    service.register('Sera', 'sera@example.com', 'seraphina', 'secret88').subscribe();
    http.expectOne(url).flush({ success: true, token: 'fresh-token' });

    expect(localStorage.getItem('token')).toBe('fresh-token');
    expect(localStorage.getItem('username')).toBe('seraphina');
  });

  it('reports a refusal as success: false instead of throwing', () => {
    let result: { success: boolean } | undefined;
    service.register('Sera', 'sera@example.com', 'seraphina', 'secret88').subscribe(r => (result = r));
    http.expectOne(url).flush('User Already Exists', { status: 400, statusText: 'Bad Request' });

    expect(result?.success).toBeFalse();
    expect(localStorage.getItem('token')).toBeNull();
  });
});
