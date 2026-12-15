# Angular282102701

This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 22.1.8.

## Development server

To start a local development server, run:

```bash
ng serve
```

Once the server is running, open your browser and navigate to `http://localhost:4200/`. The application will automatically reload whenever you modify any of the source files.

### Forex API proxy

The Forex page calls the local `/api/exchange-rates` proxy. Keep the Open Exchange Rates app ID on the server; do not put it in Angular source code. Start the API proxy and Angular app in separate terminals:

Create a local `.env` file from the example and replace the placeholder with your app ID:

```powershell
Copy-Item .env.example .env
```

Then start the API proxy:

```bash
npm run start:api
```

In a second terminal, start Angular:

```powershell
npm start
```

The Angular development server forwards `/api` requests to the local proxy. For production, expose this endpoint through a same-origin backend/reverse proxy and set `OPEN_EXCHANGE_RATES_APP_ID` in the server's secret environment configuration.

## Code scaffolding

Angular CLI includes powerful code scaffolding tools. To generate a new component, run:

```bash
ng generate component component-name
```

For a complete list of available schematics (such as `components`, `directives`, or `pipes`), run:

```bash
ng generate --help
```

## Building

To build the project run:

```bash
ng build
```

This will compile your project and store the build artifacts in the `dist/` directory. By default, the production build optimizes your application for performance and speed.

## Running unit tests

To execute unit tests with the [Vitest](https://vitest.dev/) test runner, use the following command:

```bash
ng test
```

## Running end-to-end tests

For end-to-end (e2e) testing, run:

```bash
ng e2e
```

Angular CLI does not come with an end-to-end testing framework by default. You can choose one that suits your needs.

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.
