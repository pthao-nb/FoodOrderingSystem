import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { throwError } from 'rxjs';

import { Login } from './login';
import { AuthService } from '../../../core/services/auth.service';

describe('Login', () => {
  let component: Login;
  let fixture: ComponentFixture<Login>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Login],
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: {
            login: () => throwError(() => ({ error: { message: 'Sai mật khẩu' } }))
          }
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(Login);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should render a failed login message immediately', () => {
    component.loginData = { taikhoan: 'customer', matkhau: 'incorrect' };
    component.onLogin();

    const errorMessage: HTMLElement | null =
      fixture.nativeElement.querySelector('.error-message');

    expect(errorMessage?.textContent).toContain('Sai mật khẩu');
  });
});
