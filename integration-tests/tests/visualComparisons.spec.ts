// eslint-disable-next-line @nx/enforce-module-boundaries
import { testIds as scheduleFieldsTestIds } from '../../frontend/src/components/CreateRoomWizard/components/DetailsStep/components/scheduleFieldsTestIds';
// eslint-disable-next-line @nx/enforce-module-boundaries
import { testIds as detailsStepTestIds } from '../../frontend/src/components/CreateRoomWizard/components/DetailsStep/testIds';
// eslint-disable-next-line @nx/enforce-module-boundaries
import { testIds as meetingNameFieldTestIds } from '../../frontend/src/components/CreateRoomWizard/components/DetailsStep/components/meetingNameFieldTestIds';
// eslint-disable-next-line @nx/enforce-module-boundaries
import { testIds as createMeetingButtonTestIds } from '../../frontend/src/components/CreateRoomWizard/components/CreateMeetingButton/testIds';
// eslint-disable-next-line @nx/enforce-module-boundaries
import { testIds as roomNameInputTestIds } from '../../frontend/src/components/RoomNameInput/testIds';
// eslint-disable-next-line @nx/enforce-module-boundaries
import { testIds as newRoomButtonTestIds } from '../../frontend/src/components/NewRoomButton/testIds';
// eslint-disable-next-line @nx/enforce-module-boundaries
import { testIds as joinWaitRoomButtonTestIds } from '../../frontend/src/components/JoinWaitRoomButton/testIds';
// eslint-disable-next-line @nx/enforce-module-boundaries
import { testIds as wizardDialogTestIds } from '../../frontend/src/components/CreateRoomWizard/components/CreateRoomWizardDialog/testIds';
// eslint-disable-next-line @nx/enforce-module-boundaries
import { testIds as linkCopyTestIds } from '../../frontend/src/components/CreateRoomWizard/components/ShareStep/components/LinkCopyField/testIds';
// eslint-disable-next-line @nx/enforce-module-boundaries
import { testIds as footerLinksTestIds } from '../../frontend/src/components/FooterLinks/testIds';
// eslint-disable-next-line @nx/enforce-module-boundaries
import { testIds as exitButtonTestIds } from '../../frontend/src/components/MeetingRoom/ExitButton/testIds';
// eslint-disable-next-line @nx/enforce-module-boundaries
import { testIds as reportIssueButtonTestIds } from '../../frontend/src/components/MeetingRoom/ReportIssueButton/testIds';
// eslint-disable-next-line @nx/enforce-module-boundaries
import { testIds as feedbackFormTestIds } from '../../frontend/src/components/MeetingRoom/ReportIssue/FeedbackForm/testIds';
// eslint-disable-next-line @nx/enforce-module-boundaries
import { testIds as rightPanelTestIds } from '../../frontend/src/components/MeetingRoom/RightPanel/testIds';
// eslint-disable-next-line @nx/enforce-module-boundaries
import { testIds as toolbarOverflowButtonTestIds } from '../../frontend/src/components/MeetingRoom/ToolbarOverflowButton/testIds';
// eslint-disable-next-line @nx/enforce-module-boundaries
import { testIds as toolbarOverflowMenuTestIds } from '../../frontend/src/components/MeetingRoom/ToolbarOverflowMenu/testIds';
// eslint-disable-next-line @nx/enforce-module-boundaries
import backgroundEffectsButtonTestIds from '../../frontend/src/components/WaitingRoom/BackgroundEffects/BackgroundEffectsButton/testIds';
import {
  devices,
  expect,
  type APIRequestContext,
  type BrowserContext,
  type Locator,
  type Page,
} from '@playwright/test';
import * as crypto from 'crypto';
import { test, baseURL, addLogger } from '../fixtures/testWithLogging';
import {
  TIMEOUTS,
  VIEWPORT,
  SCREENSHOT,
  openMeetingRoomWithSettings,
  openWaitingRoomAdvancedSettings,
  waitUntilReady,
} from './utils';

test('Landing page UI test', async ({ page, isMobile }) => {
  if (!isMobile) {
    await page.setViewportSize({ width: VIEWPORT.WIDTH, height: VIEWPORT.HEIGHT });
  }

  await page.clock.setFixedTime(new Date('2024-02-02T10:00:00'));
  await page.goto(baseURL, { waitUntil: 'networkidle' });
  await expect(page).toHaveScreenshot({
    mask: [page.getByTestId(footerLinksTestIds.version)],
    maxDiffPixelRatio: SCREENSHOT.MAX_DIFF_PIXEL_RATIO,
    timeout: TIMEOUTS.DEFAULT,
  });
});

test('Landing page dark UI test', async ({ page, isMobile }) => {
  if (!isMobile) {
    await page.setViewportSize({ width: VIEWPORT.WIDTH, height: VIEWPORT.HEIGHT });
  }

  await page.clock.setFixedTime(new Date('2024-02-02T10:00:00'));
  await page.goto(baseURL, { waitUntil: 'networkidle' });
  // Playwright 1.46 Firefox drops colorScheme emulation when it navigates to the app origin.
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.waitForFunction(() => document.documentElement.classList.contains('dark'));
  await expect(page).toHaveScreenshot({
    mask: [page.getByTestId(footerLinksTestIds.version)],
    maxDiffPixelRatio: SCREENSHOT.MAX_DIFF_PIXEL_RATIO,
    timeout: TIMEOUTS.DEFAULT,
  });
});

test('Waiting page UI test', async ({ page, isMobile }) => {
  if (!isMobile) {
    await page.setViewportSize({ width: VIEWPORT.WIDTH, height: VIEWPORT.HEIGHT });
  }

  await page.clock.setFixedTime(new Date('2024-02-02T10:00:00'));
  await page.goto(`${baseURL}waiting-room/test-room`);
  await page.waitForLoadState('networkidle');
  await page
    .waitForSelector('.video__element', { state: 'attached', timeout: TIMEOUTS.DEFAULT })
    .catch(() => {});
  await page.waitForTimeout(500); // Let page settle for screenshot
  await expect(page).toHaveScreenshot({
    mask: [page.locator('.video__element'), page.getByTestId(footerLinksTestIds.version)],
    maxDiffPixelRatio: SCREENSHOT.MAX_DIFF_PIXEL_RATIO,
    timeout: TIMEOUTS.DEFAULT,
  });
});

test('Unsupported browser page UI test', async ({ page, isMobile }) => {
  if (!isMobile) {
    await page.setViewportSize({ width: VIEWPORT.WIDTH, height: VIEWPORT.HEIGHT });
  }

  await page.clock.setFixedTime(new Date('2024-02-02T10:00:00'));
  await page.goto(`${baseURL}unsupported-browser`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(500); // Let page settle for screenshot
  await expect(page).toHaveScreenshot({
    mask: [page.getByTestId(footerLinksTestIds.version)],
    maxDiffPixelRatio: SCREENSHOT.MAX_DIFF_PIXEL_RATIO,
    timeout: TIMEOUTS.DEFAULT,
  });
});

test.describe('Waiting page schedule UI test', () => {
  test.use({ timezoneId: 'UTC', locale: 'en-US' });

  const fixedNow = Date.UTC(2057, 1, 2, 10, 0, 0);
  const minuteInMilliseconds = 60_000;
  const hourInMilliseconds = 60 * minuteInMilliseconds;
  const dayInMilliseconds = 24 * hourInMilliseconds;

  const scheduleStates = [
    { state: 'unscheduled', schedule: undefined },
    {
      state: 'days away',
      schedule: { startsAt: fixedNow + 2 * dayInMilliseconds, durationMinutes: 30 },
    },
    {
      state: 'within a day',
      schedule: { startsAt: fixedNow + 2 * hourInMilliseconds, durationMinutes: 30 },
    },
    {
      state: 'within five minutes',
      schedule: { startsAt: fixedNow + 3 * minuteInMilliseconds, durationMinutes: 30 },
    },
    {
      state: 'started',
      schedule: { startsAt: fixedNow - 10 * minuteInMilliseconds, durationMinutes: 60 },
    },
    {
      state: 'ended',
      schedule: { startsAt: fixedNow - 2 * hourInMilliseconds, durationMinutes: 30 },
    },
  ];

  const colorSchemes = ['light', 'dark'] as const;

  const namedScheduleStates = scheduleStates.map((scheduleState) => ({
    ...scheduleState,
    nameCase: 'with name',
    roomName: scheduleState.schedule ? 'weekly-sync' : 'team-standup',
  }));

  const unnamedScheduleStates = scheduleStates
    .filter(({ state }) => state === 'unscheduled' || state === 'days away')
    .map((scheduleState) => ({ ...scheduleState, nameCase: 'without name', roomName: undefined }));

  const scheduleCases = [...namedScheduleStates, ...unnamedScheduleStates];
  const sessionKeys = new Map<string, string>();

  test.beforeAll(async ({ playwright }) => {
    const request = await playwright.request.newContext();
    for (const { state, schedule, nameCase, roomName } of scheduleCases) {
      const createSessionResponse = await request.post(`${baseURL}v2/createSession`, {
        data: { roomName, schedule },
      });
      expect(createSessionResponse.ok()).toBe(true);
      const {
        result: {
          data: { sessionKey },
        },
      } = (await createSessionResponse.json()) as { result: { data: { sessionKey: string } } };
      sessionKeys.set(`${state} ${nameCase}`, sessionKey);
    }
    await request.dispose();
  });

  for (const { state, schedule, nameCase } of scheduleCases) {
    for (const colorScheme of colorSchemes) {
      test(`${state} ${nameCase} ${colorScheme}`, async ({ page, isMobile }) => {
        if (!isMobile) {
          await page.setViewportSize({ width: VIEWPORT.WIDTH, height: VIEWPORT.HEIGHT });
        }
        await serveStaticFilesFromCache(page);

        await page.route(/\/v2\/getServerSettings/, async (route) => {
          const isBatchRequest = new URL(route.request().url()).searchParams.get('batch') === '1';
          const payload = { result: { data: { serverTime: fixedNow } } };
          await route.fulfill({ json: isBatchRequest ? [payload] : payload });
        });

        await page.clock.setFixedTime(fixedNow);
        await page.goto(`${baseURL}waiting-room/${sessionKeys.get(`${state} ${nameCase}`)}`);
        await page.waitForLoadState('networkidle');
        await expect(page.locator('.video__element')).toBeAttached();
        await expect(page.getByText('Prepare to join')).toBeVisible();
        await expect(page.getByText(/^to \d/)).toHaveCount(schedule ? 1 : 0);
        await page.emulateMedia({ colorScheme });
        await page.waitForFunction(
          (isDark) => document.documentElement.classList.contains('dark') === isDark,
          colorScheme === 'dark'
        );
        await expect(page).toHaveScreenshot({
          mask: [page.locator('.video__element'), page.getByTestId(footerLinksTestIds.version)],
          maxDiffPixelRatio: SCREENSHOT.MAX_DIFF_PIXEL_RATIO,
          timeout: TIMEOUTS.DEFAULT,
        });
      });
    }
  }
});
test.describe('Meeting room timer UI test', () => {
  const minuteInMilliseconds = 60_000;
  const colorSchemes = ['light', 'dark'] as const;
  test('before the last five minutes', async ({ page, request, isMobile, browserName }) => {
    await openScheduledMeetingRoom({
      page,
      request,
      isMobile,
      browserName,
      colorScheme: 'light',
      minutesLeft: 6,
    });
    await expect(page.getByRole('timer')).toBeHidden();
    await expect(page).toHaveScreenshot(getMeetingRoomScreenshotOptions({ page }));
  });
  for (const colorScheme of colorSchemes) {
    test(`about to finish ${colorScheme}`, async ({ page, request, isMobile, browserName }) => {
      const { endsAt } = await openScheduledMeetingRoom({
        page,
        request,
        isMobile,
        browserName,
        colorScheme,
        minutesLeft: 6,
      });
      await page.clock.setFixedTime(endsAt - 4 * minuteInMilliseconds);
      await expect(page.getByText('The meeting is about to finish')).toBeVisible();
      await expect(page.getByRole('timer')).toHaveText('4 min left');
      await expect(page).toHaveScreenshot(getMeetingRoomScreenshotOptions({ page }));
      await page.getByRole('button', { name: 'Dismiss notification' }).click();
      await expect(page.getByText('The meeting is about to finish')).toBeHidden();
      await page.mouse.move(0, 0);
      await expect(page.getByRole('tooltip')).toBeHidden();
      await expect(page).toHaveScreenshot(getMeetingRoomScreenshotOptions({ page }));
    });
  }
  test('ended', async ({ page, request, isMobile, browserName }) => {
    const { endsAt } = await openScheduledMeetingRoom({
      page,
      request,
      isMobile,
      browserName,
      colorScheme: 'light',
      minutesLeft: 6,
    });

    await page.clock.setFixedTime(endsAt - 4 * minuteInMilliseconds);
    await expect(page.getByText('The meeting is about to finish')).toBeVisible();
    await page.getByRole('button', { name: 'Dismiss notification' }).click();
    await expect(page.getByText('The meeting is about to finish')).toBeHidden();

    await page.clock.setFixedTime(endsAt);

    await expect(page).toHaveURL(/goodbye/);
    await expect(page.getByText('This meeting has ended')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Go back to meeting' })).toBeHidden();
    await expect(page.getByText('Download session content')).toBeVisible();
    await expect(page).toHaveScreenshot(getMeetingRoomScreenshotOptions({ page }));
  });

  async function openScheduledMeetingRoom({
    page,
    request,
    isMobile,
    browserName,
    colorScheme,
    minutesLeft,
  }: {
    page: Page;
    request: APIRequestContext;
    isMobile: boolean;
    browserName: string;
    colorScheme: (typeof colorSchemes)[number];
    minutesLeft: number;
  }) {
    if (!isMobile) {
      await page.setViewportSize({ width: VIEWPORT.WIDTH, height: VIEWPORT.HEIGHT });
    }
    await serveStaticFilesFromCache(page);
    const startsAt = Math.floor(Date.now() / 1000) * 1000;
    const durationMinutes = 60;
    const endsAt = startsAt + durationMinutes * minuteInMilliseconds;
    const clientNow = endsAt - minutesLeft * minuteInMilliseconds;
    const createSessionResponse = await request.post(`${baseURL}v2/createSession`, {
      data: { schedule: { startsAt, durationMinutes } },
    });
    expect(createSessionResponse.ok()).toBe(true);
    const { result } = await createSessionResponse.json();
    await page.route(/\/v2\/getServerSettings/, async (route) => {
      const isBatchRequest = new URL(route.request().url()).searchParams.get('batch') === '1';
      const payload = { result: { data: { serverTime: clientNow } } };
      await route.fulfill({ json: isBatchRequest ? [payload] : payload });
    });
    await page.clock.setFixedTime(clientNow);
    await openMeetingRoomWithSettings({
      page,
      roomName: result.data.sessionKey,
      username: 'User One',
      videoOff: true,
      browserName,
    });
    await page.clock.setSystemTime(clientNow);
    await waitUntilReady(page, browserName);
    await page.waitForSelector('.publisher', { state: 'visible' });
    await expect(page.getByTestId('progress-spinner')).toBeHidden();
    await expect(page.getByTestId('publisher-container').getByText('User One')).toBeVisible({
      timeout: TIMEOUTS.DEFAULT * 3,
    });
    await page.clock.setFixedTime(clientNow);
    await page.emulateMedia({ colorScheme });
    await page.waitForFunction(
      (isDark) => document.documentElement.classList.contains('dark') === isDark,
      colorScheme === 'dark'
    );
    await page.mouse.move(0, 0);
    await expect(page.getByRole('tooltip')).toBeHidden();
    return { endsAt };
  }
});

function getMeetingRoomScreenshotOptions({ page, roomName }: { page: Page; roomName?: string }) {
  const roomNameMask = roomName ? [page.getByText(roomName, { exact: true })] : [];
  return {
    mask: [
      page.locator('video'),
      page.locator('.video__element'),
      page.getByTestId(footerLinksTestIds.version),
      page.locator('[data-testid="time-room-name"]'),
      ...roomNameMask,
    ],
    maxDiffPixelRatio: SCREENSHOT.MAX_DIFF_PIXEL_RATIO,
    timeout: TIMEOUTS.DEFAULT,
  };
}

const staticFileCache = new Map<
  string,
  { status: number; headers: Record<string, string>; body: Buffer }
>();

// The backend rate limit counts the page and its static files, so each worker fetches them once.
async function serveStaticFilesFromCache(page: Page) {
  const isStaticFile = (url: URL) =>
    ['assets/', 'images/', 'waiting-room/'].some((folder) =>
      url.href.startsWith(`${baseURL}${folder}`)
    );

  await page.route(isStaticFile, async (route) => {
    const cacheKey = route.request().isNavigationRequest() ? 'index.html' : route.request().url();
    const cachedStaticFile = staticFileCache.get(cacheKey);
    if (cachedStaticFile) return route.fulfill(cachedStaticFile);

    const response = await route.fetch();
    const staticFile = {
      status: response.status(),
      headers: response.headers(),
      body: await response.body(),
    };
    staticFileCache.set(cacheKey, staticFile);
    await route.fulfill(staticFile);
  });
}

for (const colorScheme of ['light', 'dark'] as const) {
  test(`Landing page invalid room id ${colorScheme} UI test`, async ({ page, isMobile }) => {
    if (!isMobile) {
      await page.setViewportSize({ width: VIEWPORT.WIDTH, height: VIEWPORT.HEIGHT });
    }

    await page.clock.setFixedTime(new Date('2024-02-02T10:00:00'));
    await page.goto(baseURL, { waitUntil: 'networkidle' });
    await page.emulateMedia({ colorScheme });
    await page.waitForFunction(
      (isDark) => document.documentElement.classList.contains('dark') === isDark,
      colorScheme === 'dark'
    );
    await page.getByTestId(roomNameInputTestIds.input).fill('not a room!');
    await page.getByTestId(joinWaitRoomButtonTestIds.button).click();
    await expect(page.getByTestId(roomNameInputTestIds.error)).toBeVisible();
    await expect(page).toHaveScreenshot({
      mask: [page.getByTestId(footerLinksTestIds.version)],
      maxDiffPixelRatio: SCREENSHOT.MAX_DIFF_PIXEL_RATIO,
      timeout: TIMEOUTS.DEFAULT,
    });
  });

  test(`Create meeting dialog UI test (${colorScheme})`, async ({ page, isMobile }) => {
    if (!isMobile) {
      await page.setViewportSize({ width: VIEWPORT.WIDTH, height: VIEWPORT.HEIGHT });
    }

    await openCreateMeetingDialog({ page, colorScheme });

    await expect(page).toHaveScreenshot({
      mask: [page.getByTestId(footerLinksTestIds.version)],
      maxDiffPixelRatio: SCREENSHOT.MAX_DIFF_PIXEL_RATIO,
      timeout: TIMEOUTS.DEFAULT,
    });
  });

  test(`Create meeting dialog link copied UI test (${colorScheme})`, async ({ page, isMobile }) => {
    if (!isMobile) {
      await page.setViewportSize({ width: VIEWPORT.WIDTH, height: VIEWPORT.HEIGHT });
    }

    const dialog = await openCreateMeetingDialog({ page, colorScheme });
    await dialog.getByTestId(linkCopyTestIds.copyButton).click();
    await expect(dialog.getByTestId(linkCopyTestIds.copyButton)).toHaveAccessibleName(
      'Link copied'
    );
    await expect(page.getByTestId(linkCopyTestIds.tooltip)).toBeVisible();

    await expect(page).toHaveScreenshot({
      mask: [page.getByTestId(footerLinksTestIds.version)],
      maxDiffPixelRatio: SCREENSHOT.MAX_DIFF_PIXEL_RATIO,
      timeout: TIMEOUTS.DEFAULT,
    });
  });

  test(`Create meeting dialog phone layout UI test (${colorScheme})`, async ({ page }) => {
    const phoneViewport = devices['Pixel 5'].viewport;
    await page.setViewportSize(phoneViewport);

    await openCreateMeetingDialog({ page, colorScheme });

    await expect(page).toHaveScreenshot({
      mask: [page.getByTestId(footerLinksTestIds.version)],
      maxDiffPixelRatio: SCREENSHOT.MAX_DIFF_PIXEL_RATIO,
      timeout: TIMEOUTS.DEFAULT,
    });
  });
}

async function openCreateMeetingDialog({
  page,
  colorScheme,
}: {
  page: Page;
  colorScheme: 'light' | 'dark';
}): Promise<Locator> {
  await page.clock.setFixedTime(new Date('2024-02-02T10:00:00'));
  await page.goto(baseURL, { waitUntil: 'networkidle' });
  // Playwright 1.46 Firefox drops colorScheme emulation when it navigates to the app origin.
  await page.emulateMedia({ colorScheme });
  await page.waitForFunction(
    (isDark) => document.documentElement.classList.contains('dark') === isDark,
    colorScheme === 'dark'
  );

  await page.getByTestId(newRoomButtonTestIds.button).click();

  const dialog = page.getByTestId(wizardDialogTestIds.dialog);
  await dialog.getByTestId(createMeetingButtonTestIds.button).click();
  await expect(dialog.getByTestId(linkCopyTestIds.link)).toBeVisible();

  await page.addStyleTag({
    content: `[data-testid="${linkCopyTestIds.link}"] { visibility: hidden; }`,
  });

  return dialog;
}

test.describe('Create meeting dialog UI test', () => {
  test.use({ timezoneId: 'UTC', locale: 'en-US' });

  const dialogStates: { state: string; prepare: (wizard: Locator) => Promise<void> }[] = [
    { state: 'details unscheduled', prepare: async () => {} },
    {
      state: 'details scheduled',
      prepare: async (wizard) => {
        await wizard.getByTestId(meetingNameFieldTestIds.input).fill('weekly-sync');
        await wizard.getByTestId(detailsStepTestIds.scheduleSwitch).check();
      },
    },
    {
      state: 'details start in the past',
      prepare: async (wizard) => {
        await wizard.getByTestId(detailsStepTestIds.scheduleSwitch).check();
        await wizard.getByTestId(scheduleFieldsTestIds.startTime).fill('09:00');
        await wizard.getByTestId(scheduleFieldsTestIds.startTime).blur();
      },
    },
    {
      state: 'share scheduled',
      prepare: async (wizard) => {
        await wizard.getByTestId(meetingNameFieldTestIds.input).fill('weekly-sync');
        await wizard.getByTestId(detailsStepTestIds.scheduleSwitch).check();
        await wizard.getByTestId(scheduleFieldsTestIds.duration(120)).click();
        await wizard.getByTestId(createMeetingButtonTestIds.button).click();
        await wizard.getByTestId(linkCopyTestIds.copyButton).waitFor();
      },
    },
  ];

  const colorSchemes = ['light', 'dark'] as const;

  for (const colorScheme of colorSchemes) {
    test.describe(colorScheme, () => {
      test.use({ colorScheme });

      for (const { state, prepare } of dialogStates) {
        test(state, async ({ page, isMobile }) => {
          if (!isMobile) {
            await page.setViewportSize({ width: VIEWPORT.WIDTH, height: VIEWPORT.HEIGHT });
          }

          await page.clock.setFixedTime(new Date('2057-02-02T10:20:00Z'));
          await page.goto(baseURL, { waitUntil: 'networkidle' });
          // Playwright 1.46 Firefox drops colorScheme emulation when it navigates to the app origin.
          await page.emulateMedia({ colorScheme });
          await page.waitForFunction(
            (isDark) => document.documentElement.classList.contains('dark') === isDark,
            colorScheme === 'dark'
          );
          await page.getByTestId(newRoomButtonTestIds.button).click();
          const wizard = page.getByTestId(wizardDialogTestIds.dialog);
          await prepare(wizard);
          await page.addStyleTag({
            content: `[data-testid="${linkCopyTestIds.link}"] { visibility: hidden; }`,
          });

          await expect(page).toHaveScreenshot({
            mask: [page.getByTestId(footerLinksTestIds.version)],
            maxDiffPixelRatio: SCREENSHOT.MAX_DIFF_PIXEL_RATIO,
            timeout: TIMEOUTS.DEFAULT,
          });
        });
      }
    });
  }
});

test.describe('Meeting screens UI test', () => {
  test.beforeEach(async ({ page, isMobile }) => {
    if (!isMobile) {
      await page.setViewportSize({ width: VIEWPORT.WIDTH, height: VIEWPORT.HEIGHT });
    }
    await serveStaticFilesFromCache(page);
  });

  test('meeting room with two participants', async ({ page: pageOne, context, browserName }) => {
    const { roomName } = await openMeetingWithTwoParticipants({ pageOne, context, browserName });

    await expect(pageOne).toHaveScreenshot(
      getMeetingRoomScreenshotOptions({ page: pageOne, roomName })
    );
  });

  test('goodbye page', async ({ page, browserName }) => {
    await joinMeetingRoom({ page, browserName, username: 'User One' });

    await toolbarButtonWithIcon({ page, iconTestId: exitButtonTestIds.icon }).click();
    await expect(page).toHaveURL(/\/goodbye/);
    await expect(page.getByRole('button', { name: 'Go back to meeting' })).toBeVisible();
    await expect(page.getByText('This session has no content to download')).toBeVisible();
    await hideTooltips(page);

    await expect(page).toHaveScreenshot(getMeetingRoomScreenshotOptions({ page }));
  });

  test('advanced settings dialog', async ({ page, browserName }) => {
    await openWaitingRoom({ page, browserName });

    await openWaitingRoomAdvancedSettings({ page, tab: 'video' });
    const mirroringSwitch = page.getByTestId('advanced-settings-video-self-view-mirroring');
    await expect(mirroringSwitch).toBeChecked();
    await expect(mirroringSwitch).toBeInViewport();
    await hideTooltips(page);

    const dialog = page.getByTestId('advanced-settings-dialog').getByRole('dialog');
    await expect(dialog).toHaveScreenshot(getElementScreenshotOptions(dialog));
  });

  test('background effects dialog', async ({ page, browserName }) => {
    // hasMediaProcessorSupport() returns false on Firefox and WebKit, so the background effects button is not rendered.
    test.skip(browserName !== 'chromium', 'Background effects are only offered on Chromium');
    await openWaitingRoom({ page, browserName });

    await page.getByTestId(backgroundEffectsButtonTestIds.container).getByRole('button').click();
    const dialog = page.getByRole('dialog', { name: 'Video effects' });
    await expect(dialog).toBeVisible();
    await expect(dialog.locator('img').first()).toBeVisible();
    await expect
      .poll(() =>
        dialog
          .locator('img')
          .evaluateAll((images: HTMLImageElement[]) =>
            images.every((image) => image.complete && image.naturalWidth > 0)
          )
      )
      .toBe(true);
    await hideTooltips(page);

    await expect(dialog).toHaveScreenshot(getElementScreenshotOptions(dialog));
  });

  test('report issue dialog', async ({ page, browserName }) => {
    await joinMeetingRoom({ page, browserName, username: 'User One', isMicrophoneOn: true });

    await openReportIssue(page);
    await hideTooltips(page);

    const reportIssuePanel = page.getByTestId(rightPanelTestIds.panel);
    await expect(reportIssuePanel).toHaveScreenshot(getElementScreenshotOptions(reportIssuePanel));
  });

  async function openWaitingRoom({
    page,
    browserName,
  }: {
    page: Page;
    browserName: string;
  }): Promise<void> {
    await page.goto(`${baseURL}waiting-room/${crypto.randomBytes(5).toString('hex')}`);
    await waitUntilReady(page, browserName);
    await expect(page.locator('.video__element')).toBeAttached();
    await expect(page.getByText('Prepare to join')).toBeVisible();
  }

  async function joinMeetingRoom({
    page,
    browserName,
    username,
    roomName = crypto.randomBytes(5).toString('hex'),
    isMicrophoneOn = false,
  }: {
    page: Page;
    browserName: string;
    username: string;
    roomName?: string;
    isMicrophoneOn?: boolean;
  }): Promise<void> {
    await openMeetingRoomWithSettings({
      page,
      roomName,
      username,
      videoOff: true,
      audioOff: !isMicrophoneOn,
      browserName,
    });
    await expect(page.locator('.publisher')).toBeVisible();
    await expect(page.getByTestId('publisher-container').getByText(username)).toBeVisible({
      timeout: TIMEOUTS.DEFAULT * 3,
    });
    await hideTooltips(page);
  }

  async function openMeetingWithTwoParticipants({
    pageOne,
    context,
    browserName,
  }: {
    pageOne: Page;
    context: BrowserContext;
    browserName: string;
  }): Promise<{ roomName: string }> {
    const roomName = crypto.randomBytes(5).toString('hex');
    await joinMeetingRoom({ page: pageOne, browserName, username: 'User One', roomName });

    const pageTwo = addLogger(await context.newPage(), context);
    await serveStaticFilesFromCache(pageTwo);
    await joinMeetingRoom({ page: pageTwo, browserName, username: 'User Two', roomName });

    await expect(pageOne.locator('.subscriber').getByText('User Two')).toBeVisible({
      timeout: TIMEOUTS.DEFAULT * 4,
    });
    await hideTooltips(pageOne);

    return { roomName };
  }

  async function openReportIssue(page: Page): Promise<void> {
    const reportIssueButton = page.getByTestId(reportIssueButtonTestIds.button);
    const overflowButton = page.getByTestId(toolbarOverflowButtonTestIds.button);
    await expect(reportIssueButton.or(overflowButton).first()).toBeVisible();

    const isButtonInToolbar = await reportIssueButton.isVisible();
    if (!isButtonInToolbar) {
      await overflowButton.click();
      await expect(page.getByTestId(toolbarOverflowMenuTestIds.menu)).toBeVisible();
    }

    await reportIssueButton.click();
    await expect(page.getByTestId(feedbackFormTestIds.titleInput)).toBeVisible();
  }

  function toolbarButtonWithIcon({ page, iconTestId }: { page: Page; iconTestId: string }) {
    return page.getByRole('button').filter({ has: page.getByTestId(iconTestId) });
  }

  async function hideTooltips(page: Page): Promise<void> {
    await page.mouse.move(0, 0);
    await page.evaluate(() => {
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    });
    await expect(page.getByRole('tooltip')).toHaveCount(0);
  }

  function getElementScreenshotOptions(element: Locator) {
    return {
      mask: [element.locator('video')],
      maxDiffPixelRatio: SCREENSHOT.MAX_DIFF_PIXEL_RATIO,
      timeout: TIMEOUTS.DEFAULT,
    };
  }
});
