import { platformBrowserDynamic } from '@angular/platform-browser-dynamic';

import { AppModule } from './app/app.module';

// The components in this app are declared by AppModule rather than being
// standalone, so bootstrap the module instead of a single root component.
platformBrowserDynamic()
  .bootstrapModule(AppModule)
  .catch(err => console.error(err));
