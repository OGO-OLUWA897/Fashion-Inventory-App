# InventoryDashboard

This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 20.3.9.

## Development server

To start a local development server, run:

```bash
ng serve
```

Once the server is running, open your browser and navigate to `http://localhost:4200/`. The application will automatically reload whenever you modify any of the source files.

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

To execute unit tests with the [Karma](https://karma-runner.github.io) test runner, use the following command:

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

Rebuild Instructions
To fully re-build the application from your Zip file, a grader would follow these standard steps, which are enabled by the commands in the scripts section:

1. Install Dependencies
   This step ensures all required libraries are downloaded.

Command: npm install (or npm i)

Purpose: Reads the dependencies and devDependencies lists and downloads them into the node_modules folder.

2. Build for Production
   This step compiles the TypeScript code, bundles assets, and optimizes the code for deployment.

Command: npm run build:prod

Purpose: Executes ng build --configuration production. This creates a fully optimized, production-ready version of the application in the /dist folder.

3. Serve the Application
   This final instruction explains how to run the compiled application. Since Angular outputs static files, a dedicated static server is required for the final deployment.

Command: npm run serve:prod

Purpose: This command serves as a clear instruction, confirming that the contents of the /dist/inventory-dashboard folder must be hosted by a static file server (like Nginx, Apache, or a similar service).
