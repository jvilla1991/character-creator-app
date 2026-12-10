import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { NonNullableFormBuilder, Validators, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { requiredTrimmed } from '../../utils/auth-validators';

@Component({
    selector: 'app-register',
    templateUrl: './register.component.html',
    styleUrls: ['./register.component.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [FormsModule, ReactiveFormsModule, RouterLink]
})
export class RegisterComponent {
  /**
   * Typed reactive form. Four fields, each one something the app uses:
   *  - first name: character-manager-service copies it onto every character
   *    the account creates ("played by ...")
   *  - email and username: the auth service stores both as required, unique
   *    columns and refuses a second account with either
   *  - password: at least 8 characters, the same minimum the auth service
   *    enforces on reset and change-password (it checks nothing on register,
   *    so this form is the only guard)
   * First name, email and username must be non-blank after trimming.
   *
   * No last name (the auth service stores it as an optional column and nothing
   * reads it) and no "confirm password" (it was never sent, and the eye on the
   * password field shows what was typed).
   */
  readonly form = this.fb.group({
    firstName: ['', requiredTrimmed],
    email:     ['', requiredTrimmed],
    userName:  ['', requiredTrimmed],
    password:  ['', [Validators.required, Validators.minLength(8)]],
  });

  showPassword = false;
  // Signals: set from the register HTTP callback, which never marks an OnPush view.
  readonly errorMessage = signal('');
  readonly loading      = signal(false);

  constructor(
    private fb: NonNullableFormBuilder,
    private authService: AuthService,
    private router: Router,
  ) {}

  register(): void {
    if (this.form.invalid || this.loading()) return;

    this.errorMessage.set('');
    this.loading.set(true);

    const { firstName, email, userName, password } = this.form.getRawValue();

    this.authService.register(
      firstName.trim(),
      email.trim(),
      userName.trim(),
      password
    ).subscribe({
      next: response => {
        this.loading.set(false);
        if (response?.success) {
          this.router.navigate(['/charactermanager']);
        } else {
          this.errorMessage.set('Could not create your account. That username or email may already be in use.');
        }
      },
      error: () => {
        this.loading.set(false);
        this.errorMessage.set('Could not create your account. Check your connection and try again.');
      }
    });
  }
}
