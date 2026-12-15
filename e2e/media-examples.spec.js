import { expect, test } from '@playwright/test';

test('media examples enumerate devices and own each preview stream', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => {
    const state = globalThis.mediaDemo = { calls: [], tracks: [], denyScreen: true };
    function makeStream() {
      const canvas = document.createElement('canvas');
      const stream = canvas.captureStream();
      state.tracks.push(stream.getVideoTracks()[0]);
      return stream;
    }

    Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: {
      async enumerateDevices() {
        state.calls.push('enumerate');
        return [
          { kind: 'audioinput', label: '' },
          { kind: 'videoinput', label: 'Demo camera' },
        ];
      },
      async getUserMedia() {
        state.calls.push('camera');
        if (state.waitForCamera) await new Promise(resolve => { state.resolveCamera = resolve; });
        return makeStream();
      },
      async getDisplayMedia() {
        state.calls.push('screen');
        if (state.denyScreen) throw new DOMException('Screen sharing was cancelled.', 'NotAllowedError');
        return makeStream();
      },
    } });
    HTMLMediaElement.prototype.play = async () => {};
  });

  await page.goto('/examples/media/');
  expect(await page.evaluate(() => mediaDemo.calls)).toEqual([]);
  await page.getByRole('button', { name: 'List devices' }).click();
  await expect(page.locator('[data-kind="audioinput"]')).toHaveText('Unnamed device 1');
  await expect(page.locator('[data-kind="audiooutput"]')).toHaveText('None found');
  await expect(page.locator('[data-kind="videoinput"]')).toHaveText('Demo camera');

  const capture = page.getByRole('region', { name: 'Camera and screen preview' });
  const video = capture.locator('video');
  await capture.getByRole('button', { name: 'Share screen' }).click();
  await expect(capture.locator('output')).toHaveText('Screen sharing was cancelled.');
  await expect(video).toBeHidden();

  await page.evaluate(() => { mediaDemo.denyScreen = false; });
  await capture.getByRole('button', { name: 'Share screen' }).click();
  await expect(capture.locator('output')).toHaveText('Preview active.');
  await expect(video).toBeVisible();
  await video.evaluate(element => element.srcObject.getVideoTracks()[0].dispatchEvent(new Event('ended')));
  await expect(capture.locator('output')).toHaveText('Capture ended.');
  await expect.poll(() => page.evaluate(() => mediaDemo.tracks[0].readyState)).toBe('ended');
  await expect(video).toHaveJSProperty('srcObject', null);

  await page.evaluate(() => { mediaDemo.waitForCamera = true; });
  await capture.getByRole('button', { name: 'Start camera' }).click();
  await capture.getByRole('button', { name: 'Stop preview' }).click();
  await page.evaluate(() => {
    mediaDemo.waitForCamera = false;
    mediaDemo.resolveCamera();
  });
  await expect.poll(() => page.evaluate(() => mediaDemo.tracks[1]?.readyState)).toBe('ended');
  await expect(video).toHaveJSProperty('srcObject', null);

  const camera = page.getByRole('region', { name: 'Camera Web Component' });
  await camera.getByRole('button', { name: 'Start camera view' }).click();
  await expect(camera.locator('output')).toHaveText('Preview active.');
  await camera.getByRole('button', { name: 'Stop camera view' }).click();
  await expect(camera.locator('output')).toHaveText('Preview stopped.');
  await expect.poll(() => page.evaluate(() => mediaDemo.tracks[2].readyState)).toBe('ended');
  expect(errors).toEqual([]);
});
