// eslint-disable-next-line @nx/enforce-module-boundaries
import { testIds as archivingButtonTestIds } from '../../frontend/src/components/MeetingRoom/ArchivingButton/testIds';
// eslint-disable-next-line @nx/enforce-module-boundaries
import { testIds as chatButtonTestIds } from '../../frontend/src/components/MeetingRoom/ChatButton/testIds';
// eslint-disable-next-line @nx/enforce-module-boundaries
import { testIds as deviceControlButtonTestIds } from '../../frontend/src/components/MeetingRoom/DeviceControlButton/testIds';
// eslint-disable-next-line @nx/enforce-module-boundaries
import { testIds as emojiGridButtonTestIds } from '../../frontend/src/components/MeetingRoom/EmojiGridButton/testIds';
// eslint-disable-next-line @nx/enforce-module-boundaries
import { testIds as exitButtonTestIds } from '../../frontend/src/components/MeetingRoom/ExitButton/testIds';
// eslint-disable-next-line @nx/enforce-module-boundaries
import { testIds as layoutButtonTestIds } from '../../frontend/src/components/MeetingRoom/LayoutButton/testIds';
// eslint-disable-next-line @nx/enforce-module-boundaries
import { testIds as participantListButtonTestIds } from '../../frontend/src/components/MeetingRoom/ParticipantListButton/testIds';
// eslint-disable-next-line @nx/enforce-module-boundaries
import { testIds as screenSharingButtonTestIds } from '../../frontend/src/components/ScreenSharingButton/testIds';
// eslint-disable-next-line @nx/enforce-module-boundaries
import { testIds as videoContainerButtonTestIds } from '../../frontend/src/components/WaitingRoom/VideoContainerButton/testIds';
// eslint-disable-next-line @nx/enforce-module-boundaries
import { testIds as userNameInputTestIds } from '../../frontend/src/components/WaitingRoom/UserNameInput/testIds';
import { expect, type Locator, type Page } from '@playwright/test';
import { test, baseURL } from '../fixtures/testWithLogging';
import serveAppWithEnvironment, {
  type AppEnvironmentOverrides,
} from '../fixtures/serveAppWithEnvironment';
import {
  createRoomName,
  openMeetingWithTwoParticipants,
  openToolbarOverflowMenuIfShown,
  waitUntilReady,
} from './utils';

type ToolbarFlag = keyof Pick<
  AppEnvironmentOverrides,
  'ALLOW_CHAT' | 'ALLOW_EMOJIS' | 'ALLOW_ARCHIVING' | 'ALLOW_SCREEN_SHARE' | 'SHOW_PARTICIPANT_LIST'
>;

const TOOLBAR_CONTROLS: { flag: ToolbarFlag; name: string; testId: string }[] = [
  { flag: 'ALLOW_CHAT', name: 'chat', testId: chatButtonTestIds.button },
  { flag: 'ALLOW_EMOJIS', name: 'emoji', testId: emojiGridButtonTestIds.button },
  { flag: 'ALLOW_ARCHIVING', name: 'recording', testId: archivingButtonTestIds.button },
  { flag: 'ALLOW_SCREEN_SHARE', name: 'screen share', testId: screenSharingButtonTestIds.button },
  {
    flag: 'SHOW_PARTICIPANT_LIST',
    name: 'participant list',
    testId: participantListButtonTestIds.button,
  },
];

test.describe('toolbar feature flags', () => {
  test('should show every optional control with the default settings', async ({
    page,
    browserName,
    isMobile,
  }) => {
    await joinThroughWaitingRoom({ page, browserName });

    await openToolbarOverflowMenuIfShown(page);
    for (const control of getExpectedControls({ isMobile })) {
      await expect(visibleControl({ page, testId: control.testId })).toBeVisible();
    }
  });

  for (const hiddenControl of TOOLBAR_CONTROLS) {
    test(`should hide the ${hiddenControl.name} control when ${hiddenControl.flag} is false`, async ({
      page,
      context,
      browserName,
      isMobile,
    }) => {
      // shouldDisplayScreenShareButton() hides the screen share button on mobile whatever ALLOW_SCREEN_SHARE is.
      test.skip(
        isMobile && hiddenControl.flag === 'ALLOW_SCREEN_SHARE',
        'The screen share button is never shown on mobile'
      );

      const appEnvironment = await serveAppWithEnvironment({
        context,
        environment: { [hiddenControl.flag]: 'false' },
      });

      await joinThroughWaitingRoom({ page, browserName });
      expect(appEnvironment.countAppliedOverrides()).toBe(1);

      await openToolbarOverflowMenuIfShown(page);
      const remainingControls = getExpectedControls({ isMobile }).filter(
        (control) => control.flag !== hiddenControl.flag
      );
      for (const control of remainingControls) {
        await expect(visibleControl({ page, testId: control.testId })).toBeVisible();
      }
      await expect(page.getByTestId(hiddenControl.testId)).toHaveCount(0);
    });
  }
});

test.describe('waiting room bypass feature flag', () => {
  test('should open the meeting room without the waiting room when BYPASS_WAITING_ROOM is true', async ({
    page,
    context,
    browserName,
  }) => {
    const appEnvironment = await serveAppWithEnvironment({
      context,
      environment: { BYPASS_WAITING_ROOM: 'true' },
    });
    await page.goto(`${baseURL}room/${createRoomName()}`);
    await waitUntilReady(page, browserName);

    await expect(page.locator('.publisher')).toBeVisible();
    await expect(page).toHaveURL(/\/room\/.+/);
    await expect(page.getByTestId(userNameInputTestIds.input)).toHaveCount(0);
    await expectMeetingRoomDevicesOn(page);
    expect(appEnvironment.countAppliedOverrides()).toBe(1);
  });
});

test.describe('default layout mode feature flag', () => {
  test('should start the meeting in the grid layout when DEFAULT_LAYOUT_MODE is grid', async ({
    page: pageOne,
    context,
    browserName,
  }) => {
    const appEnvironment = await serveAppWithEnvironment({
      context,
      environment: { DEFAULT_LAYOUT_MODE: 'grid' },
    });

    await openMeetingWithTwoParticipants({ pageOne, context, browserName });
    expect(appEnvironment.countAppliedOverrides()).toBe(2);

    expect(await readSettledPublisherToSubscriberAreaRatio(pageOne)).toBeGreaterThan(0.8);
    await expectLayoutButtonShown(pageOne);
  });

  test('should keep the own tile smaller than the subscriber in the default active-speaker layout', async ({
    page: pageOne,
    context,
    browserName,
  }) => {
    await openMeetingWithTwoParticipants({ pageOne, context, browserName });

    expect(await readSettledPublisherToSubscriberAreaRatio(pageOne)).toBeLessThan(0.8);
    await expectLayoutButtonShown(pageOne);
  });
});

async function expectLayoutButtonShown(page: Page): Promise<void> {
  await openToolbarOverflowMenuIfShown(page);
  await expect(visibleControl({ page, testId: layoutButtonTestIds.button })).toBeVisible();
}

async function readSettledPublisherToSubscriberAreaRatio(page: Page): Promise<number> {
  let previousRatio = Number.NaN;
  await expect
    .poll(
      async () => {
        const ratio = await readPublisherToSubscriberAreaRatio(page);
        const isSettled = Math.abs(ratio - previousRatio) < 0.01;
        previousRatio = ratio;
        return isSettled;
      },
      { intervals: [500], timeout: 15_000 }
    )
    .toBe(true);

  return previousRatio;
}

function getExpectedControls({ isMobile }: { isMobile: boolean }) {
  return TOOLBAR_CONTROLS.filter((control) => !(isMobile && control.flag === 'ALLOW_SCREEN_SHARE'));
}

function visibleControl({ page, testId }: { page: Page; testId: string }): Locator {
  return page.locator(`[data-testid="${testId}"]:visible`).first();
}

async function joinThroughWaitingRoom({
  page,
  browserName,
  username = 'User One',
  roomName = createRoomName(),
}: {
  page: Page;
  browserName: string;
  username?: string;
  roomName?: string;
}): Promise<void> {
  await page.goto(`${baseURL}waiting-room/${roomName}`);
  await waitUntilReady(page, browserName);

  const [microphoneButton, cameraButton] = [0, 1].map((index) =>
    page.getByTestId(videoContainerButtonTestIds.button).nth(index)
  );
  await expect(microphoneButton.getByTestId('vivid-icon-microphone-line')).toBeVisible();
  await expect(cameraButton.getByTestId('vivid-icon-video-line')).toBeVisible();

  await page.getByTestId(userNameInputTestIds.input).fill(username);
  await page.getByTestId(userNameInputTestIds.joinButton).click();
  await expect(page).toHaveURL(/\/room\/.+/);
  await expect(page.locator('.publisher')).toBeVisible();
  await expectMeetingRoomDevicesOn(page);
}

async function expectMeetingRoomDevicesOn(page: Page): Promise<void> {
  await expect(page.getByTestId(deviceControlButtonTestIds.microphoneOnIcon)).toBeVisible();
  await expect(page.getByTestId(deviceControlButtonTestIds.cameraOnIcon)).toBeVisible();
  await expect(page.getByTestId(exitButtonTestIds.icon)).toBeVisible();
}

async function readPublisherToSubscriberAreaRatio(page: Page): Promise<number> {
  const [publisherBox, subscriberBox] = await Promise.all([
    page.locator('.publisher').first().boundingBox(),
    page.locator('.subscriber').first().boundingBox(),
  ]);
  if (!publisherBox || !subscriberBox)
    throw new Error('Publisher or subscriber tile is not rendered');

  return (publisherBox.width * publisherBox.height) / (subscriberBox.width * subscriberBox.height);
}
