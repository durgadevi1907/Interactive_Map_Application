import { Injectable } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';

@Injectable({
  providedIn: 'root',
})
export class Notification {
  constructor(private snackBar: MatSnackBar) {}
  show(message: string, action: string = 'OK') {
    this.snackBar.open(message, action, {
      duration: 3000,
      horizontalPosition: 'center',
      verticalPosition: 'bottom',
    });
  }
  error(message: string) {
    console.error(message); 
    this.snackBar.open(message, 'Close', {
      duration: 5000,
      panelClass: ['error-snackbar'] 
    });
  }
  
}
