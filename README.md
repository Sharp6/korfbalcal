# Korfbalcal

The games of our teams, filtered per team and period, and an Instagram story image of them.

**Where the games come from:** the [korfbal registry](../korfbal-registry/README.md), and nothing else. The app shows
the club teams marked "ours" there, under their registry names; a team is added or renamed in the registry, not here.
The registry fetches Twizzit every night. A friendly that is not in Twizzit is added to the registry by hand.

The browser asks `/api` on its own origin. The dev server (`proxy.conf.json`) and nginx (`nginx.conf`) pass that on to
https://korfbal-registry.apps.local.vitalnet.cc, so both need the LAN. The registry has no login, so nginx passes only
`GET /api/games` and `GET /api/team-seasons`.

It runs on the Pi at https://korfbalcal.apps.local.vitalnet.cc (LAN only). The old copy on GitHub Pages
(`npm run deploy`) can't reach the registry: don't deploy there any more.

# Angular readme
This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 19.2.4.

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
