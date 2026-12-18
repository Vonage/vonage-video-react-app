// eslint-disable-next-line @nx/enforce-module-boundaries
import { testIds as toolbarOverflowButtonTestIds } from '../../frontend/src/components/MeetingRoom/ToolbarOverflowButton/testIds';
// eslint-disable-next-line @nx/enforce-module-boundaries
import { testIds as toolbarOverflowMenuTestIds } from '../../frontend/src/components/MeetingRoom/ToolbarOverflowMenu/testIds';
import { type BrowserContext, type Locator, type Page, expect } from '@playwright/test';
import * as crypto from 'node:crypto';
import { addLogger, baseURL } from '../fixtures/testWithLogging';

export const waitUntilReady = async (page, browserName) => {
  // Firefox needs delay and then click for publisher to initialize
  if (browserName === 'firefox') {
    await page.waitForTimeout(3000);
    await page.locator('#root').click();
  } else {
    await page.waitForTimeout(1000);
  }
};

// Standard timeout values used across integration tests
export const TIMEOUTS = {
  /** Default timeout for most async operations (5s) */
  DEFAULT: 5000,
} as const;

// Standard viewport dimensions for consistent screenshots and tests
export const VIEWPORT = {
  WIDTH: 1512,
  HEIGHT: 824,
} as const;

// Screenshot comparison settings
export const SCREENSHOT = {
  /** Maximum allowed pixel ratio differences for cross-platform screenshot comparisons (5% tolerance) */
  MAX_DIFF_PIXEL_RATIO: 0.05,
} as const;

export const openMeetingRoomWithSettings = async ({
  page,
  roomName,
  username,
  videoOff = false,
  audioOff = false,
  browserName,
}: {
  page: Page;
  roomName: string;
  username: string;
  videoOff?: boolean;
  audioOff?: boolean;
  browserName?: string;
}) => {
  await page.goto(`${baseURL}waiting-room/${roomName}`);

  await waitUntilReady(page, browserName);

  await page.getByLabel('Name').fill(username);

  if (videoOff) {
    await page.getByTestId('video-container-button').nth(1).click();
    await expect(page.getByTestId('vivid-icon-video-off-line')).toBeVisible();
  }
  if (audioOff) {
    await page.getByTestId('video-container-button').first().click();
    await expect(page.getByTestId('vivid-icon-mic-mute-line')).toBeVisible();
  }
  await page.getByRole('button', { name: 'Join meeting' }).click();
};

type AdvancedSettingsTab = 'video' | 'screenSharing';

export const openWaitingRoomAdvancedSettings = async ({
  page,
  tab,
}: {
  page: Page;
  tab: AdvancedSettingsTab;
}) => {
  await page
    .locator('button')
    .filter({ has: page.getByTestId('vivid-icon-more-vertical-solid') })
    .click();
  await expect(page.getByTestId('menu-more-options')).toBeVisible();

  const advancedSettingsOption = page.getByTestId('advanced-settings-option');
  await expect(advancedSettingsOption).toBeVisible();
  await advancedSettingsOption.click();

  await expect(page.getByTestId('advanced-settings-dialog')).toBeVisible();
  await page.getByTestId(`advanced-settings-tab-${tab}`).click();
};

export const openMeetingRoomAdvancedSettings = async ({
  page,
  tab,
}: {
  page: Page;
  tab: AdvancedSettingsTab;
}) => {
  const visibleAdvancedSettingsButton = page
    .locator('[data-testid="advanced-settings-button"]:visible')
    .first();

  const isButtonInToolbar = await visibleAdvancedSettingsButton.isVisible();
  if (!isButtonInToolbar) {
    await page.getByTestId('hidden-toolbar-items').click();
    await expect(page.getByTestId('toolbar-overflow-menu')).toBeVisible();
  }

  await expect(visibleAdvancedSettingsButton).toBeVisible();
  await visibleAdvancedSettingsButton.click();

  await expect(page.getByTestId('advanced-settings-dialog')).toBeVisible();
  await page.getByTestId(`advanced-settings-tab-${tab}`).click();
};

export const closeAdvancedSettings = async (page: Page) => {
  await page.getByTestId('advanced-settings-dialog').getByRole('button', { name: 'Close' }).click();
  await expect(page.getByTestId('advanced-settings-dialog')).toBeHidden();
};

export const createRoomName = (): string => crypto.randomBytes(5).toString('hex');

export const openMeetingWithTwoParticipants = async ({
  pageOne,
  context,
  browserName,
  audioOff = false,
}: {
  pageOne: Page;
  context: BrowserContext;
  browserName: string;
  audioOff?: boolean;
}): Promise<{ pageTwo: Page; roomName: string }> => {
  const roomName = createRoomName();

  await openMeetingRoomWithSettings({
    page: pageOne,
    username: 'User One',
    roomName,
    audioOff,
    browserName,
  });
  await expect(pageOne.locator('.publisher')).toBeVisible();

  const pageTwo = addLogger(await context.newPage(), context);
  await openMeetingRoomWithSettings({
    page: pageTwo,
    username: 'User Two',
    roomName,
    audioOff,
    browserName,
  });
  await expect(pageTwo.locator('.publisher')).toBeVisible();
  await expect(pageOne.locator('.subscriber').getByText('User Two')).toBeVisible({
    timeout: 20_000,
  });
  await expect(pageTwo.locator('.subscriber').getByText('User One')).toBeVisible({
    timeout: 20_000,
  });

  return { pageTwo, roomName };
};

export const openToolbarOverflowMenu = async (page: Page) => {
  await page.getByTestId(toolbarOverflowButtonTestIds.button).click();
  await expect(page.getByTestId(toolbarOverflowMenuTestIds.menu)).toBeVisible();
};

export const openToolbarOverflowMenuIfShown = async (page: Page) => {
  const hasOverflowMenu = await page.getByTestId(toolbarOverflowButtonTestIds.button).isVisible();
  if (!hasOverflowMenu) return;

  await openToolbarOverflowMenu(page);
};

export const revealToolbarButton = async ({
  page,
  toolbarButton,
}: {
  page: Page;
  toolbarButton: Locator;
}) => {
  const isButtonInToolbar = await toolbarButton.isVisible();
  if (isButtonInToolbar) return;

  await openToolbarOverflowMenu(page);
};
