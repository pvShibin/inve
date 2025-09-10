import { Component } from '@angular/core';

@Component({
  selector: 'app-item-details',
  template: `
    <div class="item-details">
      <h1>Item Details</h1>
      <p>Item details component will be implemented here.</p>
    </div>
  `,
  styles: [`
    .item-details {
      padding: 20px;
    }
  `]
})
export class ItemDetailsComponent {}