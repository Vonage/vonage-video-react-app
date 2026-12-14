// eslint-disable-next-line @nx/enforce-module-boundaries
import { testIds as screenSharingButtonTestIds } from '../../frontend/src/components/ScreenSharingButton/testIds';
import { expect, type Page } from '@playwright/test';
import * as crypto from 'crypto';
import { test as testWithLogging, baseURL, addLogger } from '../fixtures/testWithLogging';
import {
  closeAdvancedSettings,
  openMeetingRoomAdvancedSettings,
  openMeetingRoomWithSettings,
  openWaitingRoomAdvancedSettings,
  waitUntilReady,
} from './utils';

const PREVIEW_VIDEO_SELECTOR = '[data-video-container] video';
const PUBLISHER_VIDEO_SELECTOR = '.publisher video';
const SCREEN_PUBLISHER_VIDEO_SELECTOR = '[data-testid="screen-publisher-container"] video';

const test = testWithLogging.extend<{ pageWithPersistentStorage: Page }>({
  pageWithPersistentStorage: async ({ browser }, use) => {
    const persistentContext = await browser.newContext();
    const page = addLogger(await persistentContext.newPage(), persistentContext);
    await use(page);
    await persistentContext.close();
  },
});

test.describe('advanced settings applied to the camera', () => {
  test('should request the resolution and frame rate chosen in the waiting room', async ({
    page,
    browserName,
  }) => {
    await joinWithCameraResolutionAndFrameRate({ page, browserName });

    await expect
      .poll(() => readVideoTrack({ page, videoSelector: PUBLISHER_VIDEO_SELECTOR }), {
        timeout: 15_000,
      })
      .toMatchObject({ requestedWidth: 640, requestedHeight: 480, requestedFrameRate: 15 });
  });

  test('should capture at the resolution and frame rate chosen in the waiting room', async ({
    page,
    browserName,
  }) => {
    test.skip(
      browserName !== 'chromium',
      "Firefox's fake camera captures 1920x1080 at 30fps whatever the constraints, and WebKit is not run in CI"
    );

    await joinWithCameraResolutionAndFrameRate({ page, browserName });

    await expect
      .poll(() => readVideoTrack({ page, videoSelector: PUBLISHER_VIDEO_SELECTOR }), {
        timeout: 15_000,
      })
      .toMatchObject({ width: 640, height: 480, frameRate: 15 });
  });

  test('should apply the camera content hint chosen in the waiting room to the published track', async ({
    page,
    browserName,
  }) => {
    test.skip(browserName === 'firefox', 'Firefox does not implement MediaStreamTrack.contentHint');

    await openWaitingRoom({ page, browserName });

    await openWaitingRoomAdvancedSettings({ page, tab: 'video' });
    await page.getByTestId('advanced-settings-video-camera-content-hint').selectOption('motion');
    await closeAdvancedSettings(page);

    await expect
      .poll(() => readVideoTrack({ page, videoSelector: PREVIEW_VIDEO_SELECTOR }))
      .toMatchObject({ contentHint: 'motion' });

    await page.getByLabel('Name').fill('Content Hint User');
    await page.getByRole('button', { name: 'Join meeting' }).click();
    await expect(page.locator('.publisher')).toBeVisible();

    await expect
      .poll(() => readVideoTrack({ page, videoSelector: PUBLISHER_VIDEO_SELECTOR }), {
        timeout: 15_000,
      })
      .toMatchObject({ contentHint: 'motion' });
  });
});

test.describe('advanced settings applied to the screen share', () => {
  test.skip(
    ({ browserName, isMobile }) => browserName !== 'chromium' || isMobile,
    'Screen sharing is only supported on desktop Chromium'
  );

  test('should share the screen with the content hint and frame rate chosen in the waiting room', async ({
    page: pageOne,
    context,
    browserName,
  }) => {
    const roomName = createRoomName();
    await openWaitingRoom({ page: pageOne, browserName, roomName });

    await openWaitingRoomAdvancedSettings({ page: pageOne, tab: 'screenSharing' });
    await pageOne
      .getByTestId('advanced-settings-video-screen-share-surface')
      .selectOption('default');
    await pageOne
      .getByTestId('advanced-settings-video-screen-share-content-hint')
      .selectOption('text');
    await pageOne.getByTestId('advanced-settings-video-screen-share-frame-rate').selectOption('15');
    await closeAdvancedSettings(pageOne);

    await pageOne.getByLabel('Name').fill('User One');
    await pageOne.getByRole('button', { name: 'Join meeting' }).click();
    await expect(pageOne.locator('.publisher')).toBeVisible();

    const pageTwo = addLogger(await context.newPage(), context);
    await openMeetingRoomWithSettings({
      page: pageTwo,
      roomName,
      username: 'User Two',
      browserName,
    });
    await expect(pageOne.locator('.subscriber')).toBeVisible({ timeout: 20_000 });

    await pageOne.getByTestId(screenSharingButtonTestIds.button).click();
    await expect(pageOne.getByTestId('screen-publisher-container')).toBeVisible({
      timeout: 20_000,
    });

    await expect
      .poll(
        () => readVideoTrack({ page: pageOne, videoSelector: SCREEN_PUBLISHER_VIDEO_SELECTOR }),
        {
          timeout: 15_000,
        }
      )
      .toMatchObject({ contentHint: 'text', requestedFrameRate: 15 });
  });
});

test.describe('advanced settings storage', () => {
  test('should restore and apply the saved settings after reloading the meeting room', async ({
    pageWithPersistentStorage: page,
    browserName,
  }) => {
    await openWaitingRoom({ page, browserName });

    await openWaitingRoomAdvancedSettings({ page, tab: 'video' });
    await page.getByTestId('advanced-settings-video-camera-resolution').selectOption('640x480');
    await page.getByTestId('advanced-settings-video-camera-frame-rate').selectOption('15');
    await page.getByTestId('advanced-settings-video-camera-bitrate').selectOption('bw_saver');
    await page.getByTestId('advanced-settings-video-camera-codec').selectOption('manual');
    await page.getByTestId('advanced-settings-video-self-view-mirroring').uncheck();
    await page.getByTestId('advanced-settings-tab-screenSharing').click();
    await page
      .getByTestId('advanced-settings-video-screen-share-content-hint')
      .selectOption('motion');
    await closeAdvancedSettings(page);

    await page.getByLabel('Name').fill('Reload User');
    await page.getByRole('button', { name: 'Join meeting' }).click();
    await expect(page.locator('.publisher')).toBeVisible();
    await expect(page).toHaveURL(/\/room\//);

    // A reload loses the router's hasAccess state and RedirectToWaitingRoom sends the page back to the waiting room.
    const roomUrl = new URL(page.url());
    roomUrl.searchParams.set('bypass', 'true');
    await page.goto(roomUrl.toString());
    await waitUntilReady(page, browserName);
    await expect(page).toHaveURL(/\/room\//);
    await expect(page.locator('.publisher')).toBeVisible();

    await expect
      .poll(() => readVideoTrack({ page, videoSelector: PUBLISHER_VIDEO_SELECTOR }), {
        timeout: 15_000,
      })
      .toMatchObject({ requestedWidth: 640, requestedHeight: 480, requestedFrameRate: 15 });
    await expect(page.locator('.publisher .video__element')).toHaveCSS('transform', 'none');

    await openMeetingRoomAdvancedSettings({ page, tab: 'video' });
    await expect(page.getByTestId('advanced-settings-video-camera-resolution')).toHaveValue(
      '640x480'
    );
    await expect(page.getByTestId('advanced-settings-video-camera-frame-rate')).toHaveValue('15');
    await expect(page.getByTestId('advanced-settings-video-camera-bitrate')).toHaveValue(
      'bw_saver'
    );
    await expect(page.getByTestId('advanced-settings-video-camera-codec')).toHaveValue('manual');
    await expect(page.getByTestId('advanced-settings-video-self-view-mirroring')).not.toBeChecked();

    await page.getByTestId('advanced-settings-tab-screenSharing').click();
    await expect(page.getByTestId('advanced-settings-video-screen-share-content-hint')).toHaveValue(
      'motion'
    );
  });
});

function createRoomName(): string {
  return crypto.randomBytes(5).toString('hex');
}

async function openWaitingRoom({
  page,
  browserName,
  roomName = createRoomName(),
}: {
  page: Page;
  browserName: string;
  roomName?: string;
}): Promise<void> {
  await page.goto(`${baseURL}waiting-room/${roomName}`);
  await waitUntilReady(page, browserName);
  await expect(page.locator(PREVIEW_VIDEO_SELECTOR)).toBeVisible();
}

async function joinWithCameraResolutionAndFrameRate({
  page,
  browserName,
}: {
  page: Page;
  browserName: string;
}): Promise<void> {
  await openWaitingRoom({ page, browserName });

  await openWaitingRoomAdvancedSettings({ page, tab: 'video' });
  await page.getByTestId('advanced-settings-video-camera-resolution').selectOption('640x480');
  await page.getByTestId('advanced-settings-video-camera-frame-rate').selectOption('15');
  await closeAdvancedSettings(page);

  await page.getByLabel('Name').fill('Settings User');
  await page.getByRole('button', { name: 'Join meeting' }).click();
  await expect(page.locator('.publisher')).toBeVisible();
}

type VideoTrackState = {
  contentHint?: string;
  width?: number;
  height?: number;
  frameRate?: number;
  requestedWidth?: number;
  requestedHeight?: number;
  requestedFrameRate?: number;
};

async function readVideoTrack({
  page,
  videoSelector,
}: {
  page: Page;
  videoSelector: string;
}): Promise<VideoTrackState | null> {
  return page.evaluate((selector) => {
    const videoElement = document.querySelector<HTMLVideoElement>(selector);
    const videoTrack = (videoElement?.srcObject as MediaStream | null)?.getVideoTracks()[0];
    if (!videoTrack) return null;

    const toRequestedNumber = (constraint: ConstrainULong | ConstrainDouble | undefined) => {
      if (typeof constraint === 'number') return constraint;
      return constraint?.exact ?? constraint?.ideal;
    };

    const { width, height, frameRate } = videoTrack.getSettings();
    const constraints = videoTrack.getConstraints();
    return {
      contentHint: videoTrack.contentHint,
      width,
      height,
      frameRate: frameRate === undefined ? undefined : Math.round(frameRate),
      requestedWidth: toRequestedNumber(constraints.width),
      requestedHeight: toRequestedNumber(constraints.height),
      requestedFrameRate: toRequestedNumber(constraints.frameRate),
    };
  }, videoSelector);
}
