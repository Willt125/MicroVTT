import { expect, test } from '@playwright/test';
import { cueList, openSample, SAMPLE_CUES, status } from './support.ts';

/**
 * A dialog's close event is queued as a task, so it can arrive after the dialog has been
 * reopened (Ctrl+S right after saving on a slow machine); it must not close it again.
 */
test('the export dialog reopens right after closing', async ({ page }) => {
  await openSample(page);
  await page.keyboard.press('ControlOrMeta+s');
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByText('Checking…')).toBeHidden();
  // Close and reopen within one task, before the dialog's (asynchronous) close event fires.
  await page.evaluate(async () => {
    const cancel = [...document.querySelectorAll('dialog button')].find(
      (b) => b.textContent === 'Cancel',
    ) as HTMLButtonElement;
    cancel.click();
    // Let Svelte's effects run (microtasks), which closes the dialog; its close event is a task.
    for (let i = 0; i < 5; i++) await Promise.resolve();
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 's', ctrlKey: true }));
  });
  await page.waitForTimeout(300);
  await expect(page.getByRole('dialog')).toBeVisible();
});

/** Shortcuts are left to an open dialog, rather than editing the document behind it. */
test('shortcuts do not act behind an open dialog', async ({ page }) => {
  await openSample(page);
  // The status counts every cue; the list only draws the rows that fit.
  const cues = (n: number): string => `${n} cues`;
  await cueList(page).focus();
  await page.keyboard.press('n'); // An edit to undo.
  await expect(status(page)).toContainText(cues(SAMPLE_CUES + 1));
  await page.keyboard.press('?');
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button').first().focus();
  await page.keyboard.press('n');
  await page.keyboard.press('ControlOrMeta+z');
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(status(page)).toContainText(cues(SAMPLE_CUES + 1));
  // With the dialog closed, the same keys act again.
  await page.keyboard.press('ControlOrMeta+z');
  await expect(status(page)).toContainText(cues(SAMPLE_CUES));
});
