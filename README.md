# Fashion Inventory Dashboard
This project is the frontend component of the Fashion Inventory application, built using the Angular CLI.

**🚀 Quick Start (Development)**
These steps will help you set up and run the application in a local development environment.

**Prerequisites**
You must have Node.js and npm installed on your machine.

1. Install Dependencies
Navigate to the project root and install the necessary libraries:
npm install

or simply
npm i

2. Start the Development Server
Run the following command to compile the application and launch the local server:

Bash

ng serve
The application will automatically open in your browser at http://localhost:4200/. The app will automatically reload if you change any of the source files.

📦 Build and Deployment
Build for Production
To create a production-ready build, run the following command. The output artifacts will be stored in the dist/ directory.

Bash

ng build
# Alternatively, using the defined script:
npm run build:prod
Serve the Application
Once built, the contents of the /dist/inventory-dashboard folder must be hosted by a static file server (such as Nginx, Apache, or a dedicated Node server).

A common way to test the production build locally is using a tool like http-server:

Bash

npm run serve:prod
🧪 Testing
Running Unit Tests
Execute unit tests using the Karma test runner:

Bash

ng test
Running End-to-End Tests
For end-to-end (e2e) testing, use the following command (you must configure a framework like Cypress or Protractor yourself):

Bash

ng e2e
⚙️ Additional Resources
Code Scaffolding
Use the Angular CLI to generate new components, services, pipes, and more:

Bash

ng generate component component-name
# Example: ng generate component products/list
For a complete list of available options, use the help command:

Bash

ng generate --help
Angular CLI Documentation
For more detailed command references and an overview of the tools:

Angular CLI Overview and Command Reference

