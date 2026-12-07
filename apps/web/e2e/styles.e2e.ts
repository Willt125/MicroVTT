import { expect, test, type Page } from '@playwright/test';
import { savedText, status, vttInput } from './support.ts';

const FILE = [
  'WEBVTT',
  '',
  '00:00:01.000 --> 00:00:02.000',
  '<v Bob>Hello</v> <c.loud>there</c>',
  '',
].join('\n');

async function open(page: Page, name = 'cues.vtt', text = FILE): Promise<void> {
  await page.goto('/');
  await vttInput(page).setInputFiles({ name, mimeType: 'text/plain', buffer: Buffer.from(text) });
  await expect(status(page)).toContainText('1 cue');
}

async function exportText(page: Page): Promise<string> {
  await page.keyboard.press('ControlOrMeta+s');
  return savedText(page);
}

test('adds and edits a style block, with problems, rules and a preview', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'Styles…' }).click();
  const dialog = page.getByRole('dialog', { name: 'Styles' });
  await expect(dialog).toContainText('No style blocks yet.');
  await dialog.getByRole('button', { name: 'Add style block' }).click();
  await expect(dialog.getByRole('list', { name: 'Style blocks in this file' })).toContainText(
    'Style 1 1 rule',
  );

  // The caret starts inside the ::cue rule.
  const css = dialog.getByLabel('CSS');
  await expect(css).toBeFocused();
  await page.keyboard.type('color: yellow;');
  await expect(css).toHaveValue('::cue {\n  color: yellow;\n}');
  const hello = dialog.getByTestId('cue-preview').getByText('Hello');
  await expect(hello).toHaveCSS('color', 'rgb(255, 255, 0)');

  // A rule for a voice the cues use, added after the rule the caret is in.
  await css.press('ControlOrMeta+Home');
  await css.press('ArrowDown');
  await dialog.getByLabel('Add a rule for').selectOption({ label: 'Voice Bob' });
  await expect(css).toHaveValue(
    '::cue {\n  color: yellow;\n}\n::cue(v[voice="Bob"]) {\n  color: cyan;\n}',
  );
  await expect(hello).toHaveCSS('color', 'rgb(0, 255, 255)');
  await expect(dialog.getByRole('option', { name: 'Class .loud' })).toBeAttached();

  // Problems as you type, with the line they are on.
  await css.press('ControlOrMeta+End');
  await page.keyboard.type('\np { color: red }');
  const problems = dialog.getByRole('list', { name: 'Problems in this style block' });
  await expect(problems).toContainText('Line 7');
  for (let i = 0; i < 17; i++) await page.keyboard.press('Backspace');
  await expect(dialog).toContainText('No problems.');
  await dialog.getByRole('button', { name: 'Done' }).click();

  const text = await exportText(page);
  expect(text).toContain(
    'STYLE\n::cue {\n  color: yellow;\n}\n::cue(v[voice="Bob"]) {\n  color: cyan;\n}\n\n',
  );
  await page.keyboard.press('Escape');

  // Deleting asks first.
  page.once('dialog', (d) => void d.accept());
  await page.getByRole('button', { name: 'Styles…' }).click();
  await dialog.getByRole('button', { name: 'Delete style block' }).click();
  await expect(dialog).toContainText('No style blocks yet.');
});

test('has no style sheets for SubRip', async ({ page }) => {
  await open(page, 'cues.srt', '1\n00:00:01,000 --> 00:00:02,000\nHi\n');
  await expect(page.getByRole('button', { name: 'Styles…' })).toBeDisabled();
});

const LEAKY_STYLE = [
  'STYLE',
  '::cue { background-image: image-set("https://example.com/a.png" 1x) }',
  '::cue(.loud) { background-image: url("https://example.com/b)c.png") }',
  '::cue(v) { background-image: \\75 rl(https://example.com/d.png) }',
  "::cue(c) { color: url(data:x'data:) ; background-image: url(https://example.com/e.png); color: url(data:y') }",
  '@keyframes k { from { background-image: /* " */ url(https://example.com/f.png) /* " */ } }',
  '::cue(b) { animation: k 1s infinite }',
  '::cue(i) { background-image: image-set(if(else: "https://example.com/g.png") 1x) }',
  '',
].join('\n');

/** Opens a file with STYLE blocks that try to load images, and lists what the page fetched. */
async function styleFetches(page: Page): Promise<string[]> {
  const fetched: string[] = [];
  page.on('request', (r) => {
    if (!r.url().startsWith('http://localhost')) fetched.push(r.url());
  });
  // The Content Security Policy reports anything that got past the app.
  page.on('console', (m) => {
    if (/Content Security Policy/i.test(m.text())) fetched.push(m.text());
  });
  // Every selector in LEAKY_STYLE matches something in the cue.
  const text = FILE.replace('WEBVTT\n', `WEBVTT\n\n${LEAKY_STYLE}`).replace(
    '</c>',
    '</c> <i>in</i> <b>bold</b>',
  );
  await open(page, 'cues.vtt', text);
  await page.getByRole('button', { name: 'Styles…' }).click();
  await expect(
    page.getByRole('dialog', { name: 'Styles' }).getByTestId('cue-preview').getByText('Hello'),
  ).toBeVisible();
  await page.waitForTimeout(500);
  return fetched;
}

test('never fetches URLs from a STYLE block', async ({ page }) => {
  expect(await styleFetches(page)).toEqual([]);
});

test.describe('without the Content Security Policy', () => {
  test.use({ bypassCSP: true });

  test('the app itself still drops URLs from a STYLE block', async ({ page }) => {
    expect(await styleFetches(page)).toEqual([]);
  });
});
