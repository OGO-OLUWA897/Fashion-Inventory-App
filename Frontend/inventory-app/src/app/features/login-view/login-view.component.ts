import { Component, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-login-view',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="max-w-md mx-auto mt-10 p-8 bg-white rounded-xl shadow-lg">
      <h2 class="text-3xl font-bold text-indigo-600 mb-6 text-center">
        {{ isLoginMode() ? 'Login' : 'Register' }}
      </h2>
      
      <form (ngSubmit)="onSubmit()">
        <div class="space-y-4">
          
          <div class="flex flex-col">
            <label class="mb-1 text-sm font-medium text-gray-700">Username</label>
            <input type="text" [(ngModel)]="credentials.username" name="username" required
                   class="p-3 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500">
          </div>
          
          <div class="flex flex-col">
            <label class="mb-1 text-sm font-medium text-gray-700">Password</label>
            <input type="password" [(ngModel)]="credentials.password" name="password" required
                   class="p-3 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500">
          </div>
          
          @if (errorMessage()) {
            <div class="text-sm text-red-600 p-2 bg-red-50 rounded-lg border border-red-200">
              {{ errorMessage() }}
            </div>
          }

          <button type="submit" 
                  [disabled]="loading()"
                  class="w-full px-6 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors font-medium shadow-md disabled:opacity-50">
            {{ loading() ? 'Processing...' : (isLoginMode() ? 'Login' : 'Register') }}
          </button>
        </div>
      </form>
      
      <hr class="my-6">
      
      <div class="text-center">
        <button (click)="toggleMode()" class="text-indigo-500 hover:text-indigo-700 text-sm font-medium">
          {{ isLoginMode() ? 'Need an account? Register here.' : 'Already have an account? Login here.' }}
        </button>
      </div>
    </div>
  `,
})
export class LoginViewComponent {
  // Output signal fired upon successful login to notify the parent (app.component)
  loginSuccess = output<void>();

  isLoginMode = signal(true); // True for Login, False for Register
  loading = signal(false);
  errorMessage = signal('');

  credentials = {
    username: '',
    password: ''
  };

  constructor(private authService: AuthService) { }

  toggleMode(): void {
    this.isLoginMode.set(!this.isLoginMode());
    this.errorMessage.set('');
  }

  async onSubmit(): Promise<void> {
    this.loading.set(true);
    this.errorMessage.set('');
    
    try {
      if (this.isLoginMode()) {
        await this.authService.login(this.credentials);
        this.loginSuccess.emit(); // Notify parent on success
      } else {
        await this.authService.register(this.credentials);
        this.errorMessage.set('Registration successful! Please log in.');
        this.isLoginMode.set(true); // Switch to login mode
      }
    } catch (e: any) {
      // Catch specific API errors
      const errorMsg = e.message || 'An unknown error occurred.';
      
      if (errorMsg.includes('Bad username or password')) {
          this.errorMessage.set('Invalid credentials.');
      } else if (errorMsg.includes('User already exists')) {
          this.errorMessage.set('Username is already taken.');
      } else {
          this.errorMessage.set('API Error: ' + errorMsg);
      }
    } finally {
      this.loading.set(false);
    }
  }
}