'use strict';

const gulp        = require('gulp');
const sass        = require('gulp-sass')(require('sass'));
const cleanCSS    = require('gulp-clean-css');
const concat      = require('gulp-concat');
const terser      = require('gulp-terser');
const imagemin    = require('gulp-imagemin');
const browserSync = require('browser-sync').create();
const fs          = require('fs');
const path        = require('path');

// ---------------------------------------------------------------------------
// Config
// ---------------------------------------------------------------------------
const SRC_DIR    = 'src';
const ASSETS_DIR = 'assets';

// Folders inside src/ that are NOT stores
const RESERVED = new Set(['shared', 'stores']);

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Returns all store names: every direct subdirectory of src/ that is not reserved */
function getStores() {
  if (!fs.existsSync(SRC_DIR)) return [];
  return fs.readdirSync(SRC_DIR).filter(name => {
    if (RESERVED.has(name)) return false;
    return fs.statSync(path.join(SRC_DIR, name)).isDirectory();
  });
}

/** Reads --name or -n from CLI arguments */
function getNameArg() {
  const idx = process.argv.findIndex(a => a.startsWith('--name=') || a.startsWith('-n='));
  if (idx !== -1) return process.argv[idx].split('=')[1];
  const flagIdx = process.argv.findIndex(a => a === '--name' || a === '-n');
  if (flagIdx !== -1) return process.argv[flagIdx + 1];
  return null;
}

// ---------------------------------------------------------------------------
// Per-store build tasks
// ---------------------------------------------------------------------------

function buildStyles(store) {
  const entry = path.join(SRC_DIR, store, 'scss', 'main.scss');
  if (!fs.existsSync(entry)) {
    console.warn(`[${store}] scss/main.scss not found — skipping CSS build.`);
    return Promise.resolve();
  }
  return gulp.src(entry)
    .pipe(sass({
      includePaths: [path.join(SRC_DIR, store, 'scss')],
    }).on('error', sass.logError))
    .pipe(cleanCSS())
    .pipe(concat(`${store}.min.css`))
    .pipe(gulp.dest(path.join(ASSETS_DIR, store)))
    .pipe(browserSync.stream());
}

function buildScripts(store) {
  // components first, then the main entry — order matters for globals
  const sources = [
    `${SRC_DIR}/${store}/components/**/*.js`,
    `${SRC_DIR}/${store}/js/**/*.js`,
  ];
  return gulp.src(sources, { allowEmpty: true })
    .pipe(concat(`${store}.min.js`))
    .pipe(terser())
    .pipe(gulp.dest(path.join(ASSETS_DIR, store)))
    .pipe(browserSync.stream());
}

function buildImages(store) {
  return gulp.src(`${SRC_DIR}/${store}/images/**/*`, { allowEmpty: true })
    .pipe(imagemin())
    .pipe(gulp.dest(path.join(ASSETS_DIR, store, 'images')));
}

// ---------------------------------------------------------------------------
// Aggregate tasks — build every detected store in parallel
// ---------------------------------------------------------------------------

function buildAllStyles(done) {
  const stores = getStores();
  if (!stores.length) { console.warn('No stores found in src/'); return done(); }
  return gulp.parallel(...stores.map(s => () => buildStyles(s)))(done);
}

function buildAllScripts(done) {
  const stores = getStores();
  if (!stores.length) return done();
  return gulp.parallel(...stores.map(s => () => buildScripts(s)))(done);
}

function buildAllImages(done) {
  const stores = getStores();
  if (!stores.length) return done();
  return gulp.parallel(...stores.map(s => () => buildImages(s)))(done);
}

// ---------------------------------------------------------------------------
// Watch — auto-detects all stores, single command
// ---------------------------------------------------------------------------

function watch() {
  browserSync.init({ server: { baseDir: './' }, open: false });

  const stores = getStores();
  if (!stores.length) { console.warn('No stores found in src/'); return; }

  stores.forEach(store => {
    gulp.watch(
      [`${SRC_DIR}/${store}/scss/**/*.scss`],
      () => buildStyles(store)
    );
    gulp.watch(
      [`${SRC_DIR}/${store}/js/**/*.js`, `${SRC_DIR}/${store}/components/**/*.js`],
      () => buildScripts(store)
    );
    gulp.watch(
      [`${SRC_DIR}/${store}/images/**/*`],
      () => buildImages(store)
    );
    console.log(`[watch] Watching: ${store}`);
  });
}

// ---------------------------------------------------------------------------
// cdn:create — scaffold a new client from CLI
//   Usage: gulp cdn:create --name=client
// ---------------------------------------------------------------------------

function storeCreate(done) {
  const name = getNameArg();

  if (!name || !/^[a-z0-9-_]+$/i.test(name)) {
    console.error('\nUsage: gulp cdn:create --name=<client>\n');
    return done();
  }

  if (RESERVED.has(name)) {
    console.error(`\n"${name}" is a reserved folder name. Choose a different name.\n`);
    return done();
  }

  const storeDir = path.join(SRC_DIR, name);

  if (fs.existsSync(storeDir)) {
    console.error(`\n"${name}" already exists at ${storeDir}\n`);
    return done();
  }

  // Create folder structure
  fs.mkdirSync(path.join(storeDir, 'scss'),        { recursive: true });
  fs.mkdirSync(path.join(storeDir, 'js'),          { recursive: true });
  fs.mkdirSync(path.join(storeDir, 'components'),  { recursive: true });
  fs.mkdirSync(path.join(storeDir, 'images'),      { recursive: true });

  // scss/main.scss
  fs.writeFileSync(path.join(storeDir, 'scss', 'main.scss'),
    `body {\n  background-color: red;\n}\n`
  );

  // components/component-test.js
  fs.writeFileSync(path.join(storeDir, 'components', 'component-test.js'),
    `console.log('[${name}] component-test loaded');\n`
  );

  // js/main.js
  fs.writeFileSync(path.join(storeDir, 'js', 'main.js'),
    `console.log('[${name}] main.js loaded');\n`
  );

  console.log(`
  "${name}" created at src/${name}/

    scss/main.scss   ← stylesheet entry
    js/main.js       ← script entry (components load before this)
    components/      ← JS components (bundled first)
    images/          ← store images

  Run "gulp build" to compile all stores.
  `);

  done();
}

// ---------------------------------------------------------------------------
// Exports
// ---------------------------------------------------------------------------

exports['cdn:create'] = storeCreate;
exports.styles          = buildAllStyles;
exports.scripts         = buildAllScripts;
exports.images          = buildAllImages;
exports.watch           = watch;
exports.build           = gulp.parallel(buildAllStyles, buildAllScripts, buildAllImages);
exports.default         = gulp.series(
  gulp.parallel(buildAllStyles, buildAllScripts, buildAllImages),
  watch
);
