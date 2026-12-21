import { runSqlFiles } from './run-sql.mjs';

// Run after migrate.mjs.
await runSqlFiles({
  label: 'seed',
  folder: 'seeds',
  // --force re-runs seed files already recorded as applied.
  force: process.argv.includes('--force'),
  files: [
    'subjects_and_chapters.sql',
    'chapters_rows.sql',
    'mock_tests.sql',
    'profiles_rows.sql',
    'revision_sheets_rows.sql',
    'revision_pdf_links.sql',
    'pyq_pdf_links.sql',
    'papers_rows.sql',
  ],
});
