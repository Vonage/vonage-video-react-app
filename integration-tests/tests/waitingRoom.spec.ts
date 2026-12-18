import { expect, type Page } from '@playwright/test';
import { test, baseURL } from '../fixtures/testWithLogging';
// eslint-disable-next-line @nx/enforce-module-boundaries
import backgroundEffectsButtonTestIds from '../../frontend/src/components/WaitingRoom/BackgroundEffects/BackgroundEffectsButton/testIds';

const NETWORK_TEST_SESSION_ERROR = 'Network test session unavailable';
const NETWORK_TEST_SESSION_URL = /\/v2\/createSessionAndJoin/;

test.beforeEach(async ({ page }) => {
  await page.goto(`${baseURL}waiting-room/test-room`);
  await page.waitForTimeout(1000);
});

test('should navigate back to the welcome page when clicking the Vonage logo', async ({ page }) => {
  await page.getByTestId('banner-logo-image').click();

  await page.waitForURL(`${baseURL}`);
  expect(page.url()).toBe(baseURL);
});

test('The buttons in the meeting room should match those in the waiting room with enabled buttons', async ({
  page,
  browserName,
}) => {
  // Check icons in the video preview area (first .video-container-button)
  await expect(
    page.getByTestId('video-container-button').first().getByTestId('vivid-icon-microphone-line')
  ).toBeVisible();

  await expect(
    page.getByTestId('video-container-button').nth(1).getByTestId('vivid-icon-video-line')
  ).toBeVisible();
  await expect(page.getByTestId('PersonIcon')).toHaveCount(0);

  // Background effects are hidden on WebKit, and on Playwright's Firefox 128 because it lacks VideoFrame
  const isBackgroundEffectsSupported = browserName === 'chromium';

  if (isBackgroundEffectsSupported) {
    await expect(page.getByTestId(backgroundEffectsButtonTestIds.container)).toBeVisible();
  }
  await page.getByLabel('Name').fill('some-user');
  await page.getByRole('button', { name: 'Join meeting' }).click({ force: true });

  expect(page.url()).toContain('room/test-room');
  await page.waitForSelector('.publisher', { state: 'visible' });

  await expect(page.getByTestId('MicNoneIcon')).toBeVisible();
  await expect(page.getByTestId('VideoCamIcon')).toBeVisible();
  await expect(page.locator('xpath=//div[contains(text(),"S")]')).toHaveCount(0);

  if (isBackgroundEffectsSupported) {
    await page.getByTestId('video-dropdown-button').click();

    await expect(page.getByTestId('background-effects-text')).toBeVisible();
  }
});

test('The buttons in the meeting room should match those in the waiting room with disabled buttons', async ({
  page,
  browserName,
}) => {
  // Click mic button in the video preview area
  await page.getByTestId('video-container-button').first().click();
  await expect(
    page.getByTestId('video-container-button').first().getByTestId('vivid-icon-mic-mute-line')
  ).toBeVisible();

  // Click video button in the video preview area
  await page.getByTestId('video-container-button').nth(1).click();
  await expect(
    page.getByTestId('video-container-button').nth(1).getByTestId('vivid-icon-video-off-line')
  ).toBeVisible();
  await expect(page.getByTestId('PersonIcon')).toBeVisible();

  // Background effects are hidden on WebKit, and on Playwright's Firefox 128 because it lacks VideoFrame
  const isBackgroundEffectsSupported = browserName === 'chromium';

  if (isBackgroundEffectsSupported) {
    await expect(page.getByTestId(backgroundEffectsButtonTestIds.container)).toBeVisible();
  }
  await page.getByLabel('Name').fill('some user');
  await page.getByRole('button', { name: 'Join meeting' }).click({ force: true });

  expect(page.url()).toContain('room/test-room');
  await page.waitForSelector('.publisher', { state: 'visible' });

  await expect(page.getByTestId('VideoCamOffIcon')).toBeVisible();
  await expect(page.getByTestId('MicOffToolbar')).toBeVisible();

  if (isBackgroundEffectsSupported) {
    await page.getByTestId('video-dropdown-button').click();

    await expect(page.getByTestId('background-effects-text')).toBeVisible();
  }
});

test('should not navigate and should show validation error for invalid usernames', async ({
  page,
}) => {
  // Attempt to join with empty name
  await page.getByRole('button', { name: 'Join meeting' }).click({ force: true });

  expect(page.url()).toContain('waiting-room/test-room');
  await expect(page.getByText('Name cannot be empty or contain special characters.')).toBeVisible();

  // Attempt to join with only special characters
  await page.getByLabel('Name').fill('!!!@@@');
  await page.getByRole('button', { name: 'Join meeting' }).click({ force: true });

  expect(page.url()).toContain('waiting-room/test-room');
  await expect(page.getByText('Name cannot be empty or contain special characters.')).toBeVisible();
});

test('should open device selection menus and show device items', async ({
  page,
  isMobile,
  browserName,
}) => {
  const controlPanel = page.getByTestId('ControlPanel');

  await controlPanel.getByLabel('toggle audio').click();
  const audioInputMenu = page.getByTestId('audioinput-menu');
  await expect(audioInputMenu).toBeVisible();
  await expect(audioInputMenu.getByRole('menuitem').first()).toBeVisible();
  await page.keyboard.press('Escape');

  await controlPanel.getByLabel('toggle video').click();
  const videoInputMenu = page.getByTestId('videoinput-menu');
  await expect(videoInputMenu).toBeVisible();
  await expect(videoInputMenu.getByRole('menuitem').first()).toBeVisible();
  await page.keyboard.press('Escape');

  await controlPanel.getByLabel('Speakers').click();
  const audioOutputMenu = page.getByTestId('audiooutput-menu');
  await expect(audioOutputMenu).toBeVisible();

  // Firefox on Linux CI does not enumerate audio output devices.
  if (browserName !== 'firefox') {
    await expect(audioOutputMenu.getByTestId('soundTest')).toBeVisible();
    if (!isMobile) {
      await expect(audioOutputMenu.getByRole('menuitem').first()).toBeVisible();
    }
  }
});

test('should show all items in the More Options menu', async ({ page }) => {
  const moreOptionsButton = page
    .locator('button')
    .filter({ has: page.getByTestId('vivid-icon-more-vertical-solid') });
  await moreOptionsButton.click();

  await expect(page.getByTestId('menu-more-options')).toBeVisible();

  // Advanced settings is conditionally rendered based on env config
  const advancedSettingsOption = page.getByTestId('advanced-settings-option');
  if ((await advancedSettingsOption.count()) > 0) {
    await expect(advancedSettingsOption).toBeVisible();
  }

  await expect(page.getByText('Pre-call network test')).toBeVisible();
});

test('should display the correct room name in the waiting room', async ({ page }) => {
  await expect(page.getByText('test-room')).toBeVisible();
});

test('should render the video preview element after page load', async ({ page }) => {
  await expect(page.locator('[data-video-container]')).toBeVisible();

  await page.waitForSelector('.video__element', { state: 'attached', timeout: 10000 });
  await expect(page.locator('.video__element')).toBeAttached();
});

test('should run Pre-call Network Test end-to-end: progress, stop, retry, and results', async ({
  page,
  browserName,
}) => {
  test.setTimeout(120_000);

  // Pre-call network test requires media processor support (not supported in Firefox)
  if (browserName === 'firefox') {
    return;
  }

  const moreOptionsButton = page
    .locator('button')
    .filter({ has: page.getByTestId('vivid-icon-more-vertical-solid') });
  await moreOptionsButton.click();
  await expect(page.getByTestId('menu-more-options')).toBeVisible();

  await page.getByTestId('menu-more-options').getByText('Pre-call network test').click();

  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText('Pre-call network test')).toBeVisible();
  await expect(
    dialog.getByText(
      'Test your device access, network connectivity and call quality before joining'
    )
  ).toBeVisible();

  await expect(page.locator('[role="progressbar"]')).toBeVisible();

  await page.getByRole('button', { name: 'Stop test' }).click();
  await expect(dialog.getByText('Test stopped')).toBeVisible();
  await expect(
    dialog.getByText("You stopped the network test. You can retry when you're ready.")
  ).toBeVisible();

  await page.getByRole('button', { name: 'Retry test' }).click();
  await expect(page.locator('[role="progressbar"]')).toBeVisible();

  // Wait for the test to complete and show results (scores are displayed as X.XX/5)
  await expect(dialog.getByText(/\d+\.\d+\/5/).first()).toBeVisible({ timeout: 60000 });

  await expect(dialog.getByText('Audio')).toBeVisible();
  await expect(dialog.getByText('Video')).toBeVisible();

  await expect(dialog.getByText('Quality:').first()).toBeVisible();

  // Verify both scores are present (format: X.XX/5)
  const scoreElements = dialog.getByText(/^\d+\.\d+\/5$/);
  await expect(scoreElements).toHaveCount(2);

  await expect(page.getByRole('button', { name: 'Retry test' })).toBeVisible();
});

test('should show PersonIcon avatar with correct initials when video is disabled', async ({
  page,
}) => {
  await page.getByTestId('video-container-button').nth(1).click();
  await expect(
    page.getByTestId('video-container-button').nth(1).getByTestId('vivid-icon-video-off-line')
  ).toBeVisible();

  await expect(page.getByTestId('PersonIcon')).toBeVisible();

  await page.getByLabel('Name').fill('Alice');
  await expect(page.getByTestId('PersonIcon')).toHaveText('A');

  await page.getByLabel('Name').fill('John Doe');
  await expect(page.getByTestId('PersonIcon')).toHaveText('JD');
});

test('should carry username and initials to the meeting room publisher tile', async ({ page }) => {
  await page.getByTestId('video-container-button').nth(1).click();
  await expect(
    page.getByTestId('video-container-button').nth(1).getByTestId('vivid-icon-video-off-line')
  ).toBeVisible();

  await page.getByLabel('Name').fill('John Doe');
  await expect(page.getByTestId('PersonIcon')).toHaveText('JD');

  await page.getByRole('button', { name: 'Join meeting' }).click({ force: true });
  expect(page.url()).toContain('room/test-room');
  await page.waitForSelector('.publisher', { state: 'visible' });

  await expect(page.getByTestId('publisher-container').getByText('John Doe')).toBeVisible();

  await expect(page.getByTestId('publisher-container').getByText('JD')).toBeVisible();
});

test('should show the pre-call network test error with a retry button when the test session cannot be created', async ({
  page,
  browserName,
}) => {
  // MenuMoreOptions disables the pre-call network test option when isFirefox() is true.
  test.skip(browserName === 'firefox', 'The pre-call network test is not supported in Firefox');

  const sessionRequests = await mockNetworkTestSessionFailure(page);
  await openPrecallNetworkTest(page);

  const dialog = page.getByRole('dialog');
  const retryButton = dialog.getByRole('button', { name: 'Retry test' });
  await expect(dialog.getByText('Test failed')).toBeVisible({ timeout: 15_000 });
  await expect(dialog.getByText(NETWORK_TEST_SESSION_ERROR)).toBeVisible();
  await expect(retryButton).toBeVisible();
  expect(sessionRequests.count).toBe(1);

  await retryButton.click();

  await expect.poll(() => sessionRequests.count).toBe(2);
  await expect(dialog.getByText('Test failed')).toBeVisible();
  await expect(retryButton).toBeVisible();

  await page.unroute(NETWORK_TEST_SESSION_URL);
  await retryButton.click();

  await expect(dialog.getByRole('progressbar')).toBeVisible();
  await expect(dialog.getByText('Test failed')).toHaveCount(0);
});

test('should disable the pre-call network test in unsupported browsers', async ({
  page,
  browserName,
}) => {
  // The unsupported-feature state of the network test option only exists on Firefox.
  test.skip(
    browserName !== 'firefox',
    'Only Firefox is reported as unsupported for the pre-call network test'
  );

  const moreOptionsMenu = page.getByTestId('menu-more-options');
  await openMoreOptionsMenu(page);

  const networkTestOption = moreOptionsMenu.getByRole('menuitem', {
    name: 'Pre-call network test',
  });
  await expect(networkTestOption).toHaveAttribute('aria-disabled', 'true');

  await networkTestOption.hover();
  await expect(page.getByText('Your browser does not support this feature')).toBeVisible();
});

async function openMoreOptionsMenu(page: Page): Promise<void> {
  await page
    .locator('button')
    .filter({ has: page.getByTestId('vivid-icon-more-vertical-solid') })
    .click();
  await expect(page.getByTestId('menu-more-options')).toBeVisible();
}

async function openPrecallNetworkTest(page: Page): Promise<void> {
  await openMoreOptionsMenu(page);
  await page.getByTestId('menu-more-options').getByText('Pre-call network test').click();
  await expect(page.getByRole('dialog')).toBeVisible();
}

async function mockNetworkTestSessionFailure(page: Page): Promise<{ count: number }> {
  const requests = { count: 0 };

  await page.route(NETWORK_TEST_SESSION_URL, async (route) => {
    requests.count++;
    const errorPayload = {
      error: {
        message: NETWORK_TEST_SESSION_ERROR,
        code: -32603,
        data: { code: 'INTERNAL_SERVER_ERROR', httpStatus: 500, path: 'createSessionAndJoin' },
      },
    };
    const isBatchRequest = new URL(route.request().url()).searchParams.get('batch') === '1';

    await route.fulfill({
      status: 500,
      contentType: 'application/json',
      body: JSON.stringify(isBatchRequest ? [errorPayload] : errorPayload),
    });
  });

  return requests;
}
