// eslint-disable-next-line @nx/enforce-module-boundaries
import { testIds as chatButtonTestIds } from '../../frontend/src/components/MeetingRoom/ChatButton/testIds';
// eslint-disable-next-line @nx/enforce-module-boundaries
import { testIds as chatInputTestIds } from '../../frontend/src/components/MeetingRoom/ChatInput/testIds';
// eslint-disable-next-line @nx/enforce-module-boundaries
import { testIds as chatMessageTestIds } from '../../frontend/src/components/MeetingRoom/ChatMessage/testIds';
// eslint-disable-next-line @nx/enforce-module-boundaries
import { testIds as participantListButtonTestIds } from '../../frontend/src/components/MeetingRoom/ParticipantListButton/testIds';
// eslint-disable-next-line @nx/enforce-module-boundaries
import { testIds as rightPanelTestIds } from '../../frontend/src/components/MeetingRoom/RightPanel/testIds';
// eslint-disable-next-line @nx/enforce-module-boundaries
import { testIds as toolbarOverflowButtonTestIds } from '../../frontend/src/components/MeetingRoom/ToolbarOverflowButton/testIds';
// eslint-disable-next-line @nx/enforce-module-boundaries
import { testIds as toolbarOverflowMenuTestIds } from '../../frontend/src/components/MeetingRoom/ToolbarOverflowMenu/testIds';
import { expect, type BrowserContext, type Locator, type Page } from '@playwright/test';
import * as crypto from 'crypto';
import { test, addLogger, baseURL } from '../fixtures/testWithLogging';
import { openMeetingRoomWithSettings, waitUntilReady } from './utils';

const CHAT_INPUT_PLACEHOLDER = 'Send a message';
const CHAT_FLAG_IN_APP_ENVIRONMENT = /(ALLOW_CHAT["']?\s*:\s*)(["'])(?:true|false)\2/g;

/**
 * Toggles the chat button in the application.
 * - On mobile: opens the menu and clicks the chat button.
 * - On desktop: clicks the unread count and verifies the chat icon is highlighted.
 * @param {import('@playwright/test').Page} page - The Playwright page object.
 * @param {boolean} isMobile - Indicates whether the test is running on a mobile device.
 * @returns {Promise<void>} Resolves when the toggle action is completed.
 */
async function chatToggleButton(page, isMobile) {
  if (isMobile) {
    const chatToggleButtonOne = page.getByTestId('chat-button', { exact: true });
    await page.getByTestId('MoreVertIcon').click();
    await page.mouse.move(0, 0); // Moves cursor to top-left corner to hide tooltip
    chatToggleButtonOne.click();
  } else {
    const chatToggleButtonOne = await page.getByTestId('chat-button-unread-count');
    chatToggleButtonOne.click();
    // Check that chat open shows blue button
    await expect(page.getByTestId('ChatIcon')).toHaveCSS('color', 'rgb(0, 0, 0)');
  }
}

test.describe('chat', () => {
  test('should send chat messages and show unread number', async ({
    page: pageOne,
    context,
    browserName,
    isMobile,
  }) => {
    const roomName = crypto.randomBytes(5).toString('hex');

    await openMeetingRoomWithSettings({
      page: pageOne,
      username: 'User One',
      roomName,
      browserName,
    });
    await waitUntilReady(pageOne, browserName);

    // Wait for pageOne's publisher to be ready before opening pageTwo
    // This prevents both pages from competing for fake media devices simultaneously
    await pageOne.waitForSelector('.publisher', { state: 'visible' });

    const pageTwo = await context.newPage();
    await openMeetingRoomWithSettings({
      page: pageTwo,
      username: 'User Two',
      roomName,
      browserName,
    });
    await waitUntilReady(pageTwo, browserName);

    await pageTwo.waitForSelector('.publisher', { state: 'visible' });
    await pageTwo.waitForSelector('.subscriber', { state: 'visible' });

    await chatToggleButton(pageOne, isMobile);

    // Send button is greyed out when text box empty
    await expect(pageOne.getByTestId('SendIcon')).toHaveCSS('color', 'rgb(230, 230, 230)');

    const chatInputOne = pageOne.getByPlaceholder('Send a message');

    await chatInputOne.fill('Hi there, welcome to the meeting!');

    // Send button is blue when text in box
    await expect(pageOne.getByTestId('SendIcon')).toHaveCSS('color', 'rgb(153, 65, 255)');

    await chatInputOne.press('Enter');

    // check unread notification is present on page two
    if (isMobile) {
      const unreadBadge = pageTwo
        .getByTestId('chat-button-unread-count')
        .filter({ has: pageTwo.locator('[data-testid="MoreVertIcon"]') });
      await unreadBadge.waitFor({ state: 'visible', timeout: 5000 });
      await expect(unreadBadge).toHaveText('1');
      await chatToggleButton(pageTwo, isMobile);
    } else {
      const unreadBadge = pageTwo.getByTestId('chat-button-unread-count');
      await unreadBadge.waitFor({ state: 'visible', timeout: 5000 });
      await expect(unreadBadge).toHaveText('1');
      await pageTwo.getByTestId('chat-button-unread-count').click();
    }

    // Check badge is hidden:  MUI hides badge by setting dimensions to 0x0
    // eslint-disable-next-line @typescript-eslint/require-await
    await pageTwo.waitForFunction(async () => {
      const badge = document.querySelector<HTMLElement>('[data-testid="chat-button-unread-count"]');
      return badge.offsetHeight === 0 && badge.offsetWidth === 0;
    });

    await expect(pageTwo.getByTestId('chat-msg-content')).toHaveText(
      'Hi there, welcome to the meeting!'
    );
    await expect(pageTwo.getByTestId('chat-msg-participant-name')).toHaveText('User One');
    const chatInputTwo = pageTwo.getByPlaceholder('Send a message');

    await chatInputTwo.fill('Thanks!');
    await chatInputTwo.press('Enter');

    const messageTwo = await pageTwo.getByTestId('chat-message').nth(1);

    await expect(messageTwo.getByTestId('chat-msg-participant-name')).toHaveText('User Two');
    await expect(messageTwo.getByTestId('chat-msg-content')).toHaveText('Thanks!');
  });
});

test.describe('chat message details', () => {
  test.use({ locale: 'en-US' });

  test('should show the text, sender name and time of a message on both pages', async ({
    page: pageOne,
    context,
    browserName,
  }) => {
    const { pageTwo } = await openMeetingWithTwoParticipants({ pageOne, context, browserName });
    await openChat(pageOne);
    await openChat(pageTwo);

    const messageText = 'Hello from User One';
    const timeBeforeSending = await readCurrentTimeLabel(pageOne);
    await sendChatMessage({ page: pageOne, text: messageText });

    for (const page of [pageOne, pageTwo]) {
      const message = page.getByTestId(chatMessageTestIds.message);
      await expect(message).toHaveCount(1);
      await expect(message.getByTestId(chatMessageTestIds.content)).toHaveText(messageText);
      await expect(message.getByTestId(chatMessageTestIds.participantName)).toHaveText('User One');
    }
    const timeAfterReceiving = await readCurrentTimeLabel(pageTwo);

    for (const page of [pageOne, pageTwo]) {
      const timestampText = await page
        .getByTestId(chatMessageTestIds.message)
        .getByTestId(chatMessageTestIds.timestamp)
        .textContent();
      expect([timeBeforeSending, timeAfterReceiving]).toContain(timestampText);
    }
  });
});

test.describe('chat links and long messages', () => {
  test('should render a URL as a link that opens in a new tab with a safe rel', async ({
    page: pageOne,
    context,
    browserName,
  }) => {
    const linkUrl = 'https://developer.vonage.com/en/video/overview';
    await context.route(`${linkUrl}**`, (route) =>
      route.fulfill({ contentType: 'text/html', body: '<html><body>Docs</body></html>' })
    );

    const { pageTwo } = await openMeetingWithTwoParticipants({ pageOne, context, browserName });
    await openChat(pageOne);
    await openChat(pageTwo);

    await sendChatMessage({ page: pageOne, text: `Docs: ${linkUrl}` });

    const content = pageTwo
      .getByTestId(chatMessageTestIds.message)
      .getByTestId(chatMessageTestIds.content);
    await expect(content).toHaveText(`Docs: developer.vonage.com/en/video/overview`);

    const link = content.getByRole('link');
    await expect(link).toHaveCount(1);
    await expect(link).toHaveText('developer.vonage.com/en/video/overview');
    await expect(link).toHaveAttribute('href', linkUrl);
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(link).toHaveAttribute('rel', /\bnoopener\b/);

    const [linkPage] = await Promise.all([context.waitForEvent('page'), link.click()]);
    await linkPage.waitForLoadState();
    await expect(linkPage).toHaveURL(linkUrl);
    await linkPage.close();
  });

  test('should wrap a very long message inside the chat panel', async ({
    page: pageOne,
    context,
    browserName,
  }) => {
    const { pageTwo } = await openMeetingWithTwoParticipants({ pageOne, context, browserName });
    await openChat(pageOne);
    await openChat(pageTwo);

    const longMessage = `${'A long sentence that keeps going. '.repeat(15)}${'Unbroken'.repeat(60)}`;
    await sendChatMessage({ page: pageOne, text: longMessage });

    const content = pageTwo
      .getByTestId(chatMessageTestIds.message)
      .getByTestId(chatMessageTestIds.content);
    await expect(content).toHaveText(longMessage.trim());

    const layout = await readChatLayout(content);
    expect(layout.contentRight).toBeLessThanOrEqual(layout.panelRight + 1);
    expect(layout.contentLeft).toBeGreaterThanOrEqual(layout.panelLeft - 1);
    expect(layout.messageListScrollWidth).toBeLessThanOrEqual(layout.messageListClientWidth);
    expect(layout.contentHeight).toBeGreaterThan(layout.contentFontSize * 3);
    await expect(pageTwo.getByPlaceholder(CHAT_INPUT_PLACEHOLDER)).toBeInViewport();
  });
});

test.describe('empty chat message', () => {
  test('should not send an empty or whitespace-only message', async ({
    page: pageOne,
    context,
    browserName,
  }) => {
    const { pageTwo } = await openMeetingWithTwoParticipants({ pageOne, context, browserName });
    await openChat(pageOne);
    await openChat(pageTwo);

    const chatInput = pageOne.getByPlaceholder(CHAT_INPUT_PLACEHOLDER);
    const sendIcon = pageOne.getByTestId(chatInputTestIds.sendIcon);
    await expect(chatInput).toHaveValue('');
    await expect(sendIcon).toHaveAttribute('style', /var\(--vera-disabled\)/);

    await sendIcon.click();
    await chatInput.press('Enter');
    await chatInput.fill('   ');
    await sendIcon.click();
    await expect(chatInput).toHaveValue('   ');

    const messageText = 'First real message';
    await sendChatMessage({ page: pageOne, text: messageText });

    for (const page of [pageOne, pageTwo]) {
      const messages = page.getByTestId(chatMessageTestIds.message);
      await expect(messages.getByTestId(chatMessageTestIds.content)).toHaveText(messageText);
      await expect(messages).toHaveCount(1);
    }
  });
});

test.describe('chat feature flag', () => {
  test('should not render the chat button when chat is disabled', async ({ page, browserName }) => {
    const appEnvironment = await serveAppWithChatDisabled(page);

    await openMeetingRoomWithSettings({
      page,
      username: 'User One',
      roomName: crypto.randomBytes(5).toString('hex'),
      browserName,
    });
    await expect(page.locator('.publisher')).toBeVisible();
    expect(appEnvironment.rewrittenScriptCount()).toBe(1);

    const participantListButton = page.getByTestId(participantListButtonTestIds.button);
    const overflowButton = page.getByTestId(toolbarOverflowButtonTestIds.button);
    await expect(participantListButton.or(overflowButton).first()).toBeVisible();

    const hasOverflowMenu = await overflowButton.isVisible();
    if (hasOverflowMenu) await openToolbarOverflowMenu(page);
    await expect(participantListButton).toBeVisible();

    await expect(page.getByTestId(chatButtonTestIds.button)).toHaveCount(0);
  });
});

async function openMeetingWithTwoParticipants({
  pageOne,
  context,
  browserName,
}: {
  pageOne: Page;
  context: BrowserContext;
  browserName: string;
}): Promise<{ pageTwo: Page }> {
  const roomName = crypto.randomBytes(5).toString('hex');

  await openMeetingRoomWithSettings({ page: pageOne, username: 'User One', roomName, browserName });
  await expect(pageOne.locator('.publisher')).toBeVisible();

  const pageTwo = addLogger(await context.newPage(), context);
  await openMeetingRoomWithSettings({ page: pageTwo, username: 'User Two', roomName, browserName });
  await expect(pageTwo.locator('.subscriber')).toBeVisible({ timeout: 20_000 });
  await expect(pageOne.locator('.subscriber')).toBeVisible({ timeout: 20_000 });

  return { pageTwo };
}

async function revealToolbarButton({
  page,
  toolbarButton,
}: {
  page: Page;
  toolbarButton: Locator;
}): Promise<void> {
  const isButtonInToolbar = await toolbarButton.isVisible();
  if (isButtonInToolbar) return;

  await openToolbarOverflowMenu(page);
}

async function openToolbarOverflowMenu(page: Page): Promise<void> {
  await page.getByTestId(toolbarOverflowButtonTestIds.button).click();
  await expect(page.getByTestId(toolbarOverflowMenuTestIds.menu)).toBeVisible();
}

async function openChat(page: Page): Promise<void> {
  const chatButton = page.getByTestId(chatButtonTestIds.button);
  await revealToolbarButton({ page, toolbarButton: chatButton });
  await chatButton.click();
  await expect(page.getByPlaceholder(CHAT_INPUT_PLACEHOLDER)).toBeVisible();
}

async function sendChatMessage({ page, text }: { page: Page; text: string }): Promise<void> {
  const chatInput = page.getByPlaceholder(CHAT_INPUT_PLACEHOLDER);
  await chatInput.fill(text);
  await chatInput.press('Enter');
  await expect(chatInput).toHaveValue('');
}

async function readCurrentTimeLabel(page: Page): Promise<string> {
  return page.evaluate(() =>
    new Date().toLocaleTimeString(navigator.language, { hour: 'numeric', minute: 'numeric' })
  );
}

async function readChatLayout(content: Locator) {
  return content.evaluate((contentElement, rightPanelTestId) => {
    const panel = contentElement.closest(`[data-testid="${rightPanelTestId}"]`);
    const messageList = contentElement.closest('ul')?.parentElement;
    if (!panel || !messageList) throw new Error('Chat panel is not rendered');

    const contentRect = contentElement.getBoundingClientRect();
    const panelRect = panel.getBoundingClientRect();
    return {
      contentLeft: contentRect.left,
      contentRight: contentRect.right,
      contentHeight: contentRect.height,
      contentFontSize: parseFloat(getComputedStyle(contentElement).fontSize),
      panelLeft: panelRect.left,
      panelRight: panelRect.right,
      messageListScrollWidth: messageList.scrollWidth,
      messageListClientWidth: messageList.clientWidth,
    };
  }, rightPanelTestIds.panel);
}

async function serveAppWithChatDisabled(
  page: Page
): Promise<{ rewrittenScriptCount: () => number }> {
  const appOrigin = new URL(baseURL).origin;
  let rewrittenScriptCount = 0;

  await page.route('**/*', async (route) => {
    const request = route.request();
    const isAppScript =
      request.resourceType() === 'script' && new URL(request.url()).origin === appOrigin;
    if (!isAppScript) return route.fallback();

    const response = await route.fetch();
    const script = await response.text();
    const hasChatFlag = script.match(CHAT_FLAG_IN_APP_ENVIRONMENT) !== null;
    if (!hasChatFlag) return route.fulfill({ response, body: script });

    rewrittenScriptCount += 1;
    return route.fulfill({
      response,
      body: script.replace(CHAT_FLAG_IN_APP_ENVIRONMENT, '$1$2false$2'),
    });
  });

  return { rewrittenScriptCount: () => rewrittenScriptCount };
}
