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
import { testIds as userNameInputTestIds } from '../../frontend/src/components/WaitingRoom/UserNameInput/testIds';
// eslint-disable-next-line @nx/enforce-module-boundaries
import { testIds as roomJoinContainerTestIds } from '../../frontend/src/components/RoomJoinContainer/testIds';
// eslint-disable-next-line @nx/enforce-module-boundaries
import { testIds as languageSelectorTestIds } from '../../frontend/src/components/LanguageSelector/testIds';
// eslint-disable-next-line @nx/enforce-module-boundaries
import { testIds as wizardDialogTestIds } from '../../frontend/src/components/CreateRoomWizard/components/CreateRoomWizardDialog/testIds';
// eslint-disable-next-line @nx/enforce-module-boundaries
import { testIds as wizardFooterTestIds } from '../../frontend/src/components/CreateRoomWizard/components/CreateRoomWizardFooterActions/testIds';
// eslint-disable-next-line @nx/enforce-module-boundaries
import { testIds as linkCopyTestIds } from '../../frontend/src/components/CreateRoomWizard/components/ShareStep/components/LinkCopyField/testIds';
// eslint-disable-next-line @nx/enforce-module-boundaries
import { testIds as exitButtonTestIds } from '../../frontend/src/components/MeetingRoom/ExitButton/testIds';
// eslint-disable-next-line @nx/enforce-module-boundaries
import { testIds as deviceControlButtonTestIds } from '../../frontend/src/components/MeetingRoom/DeviceControlButton/testIds';
import { expect, type Locator, type Page } from '@playwright/test';
import * as crypto from 'crypto';
// eslint-disable-next-line @nx/enforce-module-boundaries
import assertNotEmptyString from '../../libs/common/src/assertions/assertNotEmptyString';
import { test, baseURL } from '../fixtures/testWithLogging';
import { waitUntilReady } from './utils';

type LanguageCode = keyof typeof import('../../frontend/src/locales').default;

type LandingLanguageExpectation = {
  languageCode: LanguageCode;
  sectionHeading: string;
  joinHeading: string;
  roomNameLabel: string;
  joinWaitingRoomButton: string;
  emptyRoomNameErrorText: string;
};

test.beforeEach(async ({ page }) => {
  await page.goto(baseURL);
});

test('should navigate to waiting room then publish in room via room name textbox', async ({
  page,
}) => {
  await page.getByTestId(roomNameInputTestIds.input).fill('some-room');

  await page.getByTestId(joinWaitRoomButtonTestIds.button).click();

  await expect(page).toHaveURL(new RegExp(`${baseURL}waiting-room/.+`));

  await page.waitForSelector('.video__element', { state: 'visible' });

  await page.getByTestId(userNameInputTestIds.input).fill('some-user');
  await page.getByTestId(userNameInputTestIds.joinButton).click();

  await expect(page).toHaveURL(new RegExp(`${baseURL}room/.+`));

  await page.waitForSelector('.publisher', { state: 'visible' });
});

test('should create a meeting, copy its link, then join and publish via Create room button', async ({
  page,
  context,
  browserName,
}) => {
  await page.getByTestId(newRoomButtonTestIds.button).click();

  const wizard = page.getByTestId(wizardDialogTestIds.dialog);
  await expect(wizard).toContainText('the link never expires');
  await wizard.getByTestId(createMeetingButtonTestIds.button).click();
  const meetingLink = await wizard.getByTestId(linkCopyTestIds.link).textContent();
  assertNotEmptyString(meetingLink, 'Expected the created meeting link');

  await wizard.getByTestId(linkCopyTestIds.copyButton).click();
  await expect(wizard.getByTestId(linkCopyTestIds.copyButton)).toHaveAccessibleName('Link copied');
  if (browserName === 'chromium') {
    await context.grantPermissions(['clipboard-read']);
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(meetingLink);
  }

  await wizard.getByTestId(wizardFooterTestIds.joinButton).click();

  await expect(page).toHaveURL(meetingLink);

  await page.waitForSelector('.video__element', { state: 'visible' });

  await page.getByTestId(userNameInputTestIds.input).fill('some-user');
  await page.getByTestId(userNameInputTestIds.joinButton).click();

  await expect(page).toHaveURL(/\/room\/.+/);

  await page.waitForSelector('.publisher', { state: 'visible' });
});

test('should create a named meeting scheduled for two hours and open its waiting room', async ({
  page,
}) => {
  await page.getByTestId(newRoomButtonTestIds.button).click();

  const wizard = page.getByTestId(wizardDialogTestIds.dialog);
  await wizard.getByTestId(meetingNameFieldTestIds.input).fill('weekly-sync');
  await wizard.getByTestId(detailsStepTestIds.scheduleSwitch).check();
  await expect(wizard.getByTestId(scheduleFieldsTestIds.duration(60))).toHaveAttribute(
    'aria-pressed',
    'true'
  );
  await wizard.getByTestId(scheduleFieldsTestIds.duration(120)).click();
  await wizard.getByTestId(createMeetingButtonTestIds.button).click();

  await expect(wizard).toContainText('weekly-sync');
  await expect(wizard).toContainText(' · 2 hours');
  const meetingLink = await wizard.getByTestId(linkCopyTestIds.link).textContent();
  assertNotEmptyString(meetingLink, 'Expected the created meeting link');

  await wizard.getByTestId(wizardFooterTestIds.joinButton).click();

  await expect(page).toHaveURL(meetingLink);
});

test('GitHub Logo Redirect to Vonage GitHub URL in New Tab', async ({ page, context }) => {
  const [newPage] = await Promise.all([
    context.waitForEvent('page'),
    page.getByRole('link', { name: 'Visit our GitHub Repo' }).click(), // Opens a new tab
  ]);
  await newPage.waitForLoadState();
  await expect(newPage).toHaveURL('https://github.com/Vonage/vonage-video-react-app/');
});

test('User should be able to navigate to the next page using enter key', async ({ page }) => {
  await page.getByTestId(roomNameInputTestIds.input).fill('some-room');

  await page.keyboard.press('Enter');

  await expect(page).toHaveURL(new RegExp(`${baseURL}waiting-room/.+`));
  await page.waitForLoadState('domcontentloaded');

  // This is needed for the DeviceAccessAlert to hide
  await page.waitForSelector('[role="dialog"]', { state: 'hidden', timeout: 10000 });

  const nameInput = page.getByTestId(userNameInputTestIds.input);
  await nameInput.waitFor({ state: 'visible' });
  await nameInput.fill('some-user');

  await page.keyboard.press('Enter');

  await expect(page).toHaveURL(new RegExp(`${baseURL}room/.+`));
  await page.waitForLoadState('networkidle');

  await page.waitForSelector('.publisher', { state: 'visible', timeout: 10000 });
});

test('should keep landing content equivalent across languages', async ({ page }) => {
  const localizedLandingExpectations: LandingLanguageExpectation[] = [
    {
      languageCode: 'en',
      sectionHeading: 'Start a new video meeting',
      joinHeading: 'Join room',
      roomNameLabel: 'Room ID',
      joinWaitingRoomButton: 'Join waiting room',
      emptyRoomNameErrorText: 'Enter a valid room ID',
    },
    {
      languageCode: 'en-US',
      sectionHeading: 'Start a new video meeting',
      joinHeading: 'Join room',
      roomNameLabel: 'Room ID',
      joinWaitingRoomButton: 'Join waiting room',
      emptyRoomNameErrorText: 'Enter a valid room ID',
    },
    {
      languageCode: 'de',
      sectionHeading: 'Neues Videomeeting starten',
      joinHeading: 'Raum beitreten',
      roomNameLabel: 'Raum-ID',
      joinWaitingRoomButton: 'Warteraum betreten',
      emptyRoomNameErrorText: 'Geben Sie eine gültige Raum-ID',
    },
    {
      languageCode: 'it',
      sectionHeading: 'Inizia una nuova',
      joinHeading: 'Unisciti a una stanza',
      roomNameLabel: 'ID della stanza',
      joinWaitingRoomButton: "Unisciti alla sala d'attesa",
      emptyRoomNameErrorText: 'Inserisci un ID della stanza',
    },
    {
      languageCode: 'es-MX',
      sectionHeading: 'Iniciar una nueva',
      joinHeading: 'Unirse a una sala',
      roomNameLabel: 'ID de sala',
      joinWaitingRoomButton: 'Unirse a la sala de espera',
      emptyRoomNameErrorText: 'Escribe un ID de sala',
    },
    {
      languageCode: 'es',
      sectionHeading: 'Iniciar una nueva videoconferencia',
      joinHeading: 'Unirse a una sala',
      roomNameLabel: 'ID de sala',
      joinWaitingRoomButton: 'Unirse a la sala de espera',
      emptyRoomNameErrorText: 'Ingresa un ID de sala válido',
    },
    {
      languageCode: 'ja',
      sectionHeading: '新しいビデオ会議を開始',
      joinHeading: 'ルームに参加',
      roomNameLabel: 'ルームID',
      joinWaitingRoomButton: '待機ルームに参加',
      emptyRoomNameErrorText: '有効なルームIDを入力してください',
    },
    {
      languageCode: 'fr',
      sectionHeading: 'Démarrer une nouvelle réunion vidéo',
      joinHeading: 'Rejoindre la salle',
      roomNameLabel: 'Nom de la salle',
      joinWaitingRoomButton: "Rejoindre la salle d'attente",
      emptyRoomNameErrorText: "Ne peut pas être vide ni contenir d'espaces",
    },
  ];

  for (const expectation of localizedLandingExpectations) {
    await selectLanguage({ page, languageCode: expectation.languageCode });

    await expect(page.getByTestId(roomJoinContainerTestIds.createHeading)).toContainText(
      expectation.sectionHeading
    );
    await expect(page.getByTestId(roomJoinContainerTestIds.joinHeading)).toHaveText(
      expectation.joinHeading
    );

    await expect(page.getByTestId(joinWaitRoomButtonTestIds.button)).toHaveAccessibleName(
      expectation.joinWaitingRoomButton
    );
    await page.getByTestId(joinWaitRoomButtonTestIds.button).click();
    await expect(page.getByTestId(roomNameInputTestIds.input)).toHaveAccessibleName(
      expectation.roomNameLabel
    );
    await expect(page.getByTestId(roomNameInputTestIds.error)).toContainText(
      expectation.emptyRoomNameErrorText
    );
  }
});

test('should keep the language chosen on the landing page in the waiting room and the meeting room', async ({
  page,
  browserName,
}) => {
  await selectLanguage({ page, languageCode: 'ja' });
  await expect(page.getByTestId(roomJoinContainerTestIds.createHeading)).toContainText(
    '新しいビデオ会議を開始'
  );

  await page.getByTestId(roomNameInputTestIds.input).fill(crypto.randomBytes(5).toString('hex'));
  await page.getByTestId(joinWaitRoomButtonTestIds.button).click();
  await expect(page).toHaveURL(/\/waiting-room\/.+/);
  await waitUntilReady(page, browserName);

  await expect(page.getByText('参加の準備', { exact: true })).toBeVisible();
  await expect(page.getByTestId(userNameInputTestIds.input)).toHaveAttribute(
    'placeholder',
    'お客様のお名前'
  );
  await expect(page.getByTestId(userNameInputTestIds.joinButton)).toHaveText('会議に参加');

  await page.getByTestId(userNameInputTestIds.input).fill('Language User');
  await page.getByTestId(userNameInputTestIds.joinButton).click();
  await expect(page).toHaveURL(/\/room\/.+/);
  await expect(page.locator('.publisher')).toBeVisible();

  await expectTooltip({
    page,
    trigger: toolbarButtonWithIcon({ page, iconTestId: exitButtonTestIds.icon }),
    text: '会議を退出',
  });
  await expectTooltip({
    page,
    trigger: toolbarButtonWithIcon({
      page,
      iconTestId: deviceControlButtonTestIds.microphoneOnIcon,
    }),
    text: 'マイクを無効にする',
  });
});

async function selectLanguage({
  page,
  languageCode,
}: {
  page: Page;
  languageCode: LanguageCode;
}): Promise<void> {
  await page.getByTestId(languageSelectorTestIds.selector).getByRole('combobox').click();
  await page.getByTestId(languageSelectorTestIds.option(languageCode)).click();
}

function toolbarButtonWithIcon({ page, iconTestId }: { page: Page; iconTestId: string }): Locator {
  return page.getByRole('button').filter({ has: page.getByTestId(iconTestId) });
}

async function expectTooltip({
  page,
  trigger,
  text,
}: {
  page: Page;
  trigger: Locator;
  text: string;
}): Promise<void> {
  await trigger.hover();
  await expect(page.getByRole('tooltip')).toHaveText(text);
  await page.mouse.move(0, 0);
  await expect(page.getByRole('tooltip')).toBeHidden();
}
