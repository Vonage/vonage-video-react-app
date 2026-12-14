// tests/feedback_form.spec.ts
// eslint-disable-next-line @nx/enforce-module-boundaries
import { testIds as feedbackFormTestIds } from '../../frontend/src/components/MeetingRoom/ReportIssue/FeedbackForm/testIds';
// eslint-disable-next-line @nx/enforce-module-boundaries
import { testIds as filePickerTestIds } from '../../frontend/src/components/MeetingRoom/ReportIssue/FeedbackForm/FilePicker/testIds';
// eslint-disable-next-line @nx/enforce-module-boundaries
import { testIds as formSubmittedTestIds } from '../../frontend/src/components/MeetingRoom/ReportIssue/FormSubmitted/testIds';
// eslint-disable-next-line @nx/enforce-module-boundaries
import { testIds as reportIssueButtonTestIds } from '../../frontend/src/components/MeetingRoom/ReportIssueButton/testIds';
// eslint-disable-next-line @nx/enforce-module-boundaries
import { testIds as rightPanelTestIds } from '../../frontend/src/components/MeetingRoom/RightPanel/testIds';
// eslint-disable-next-line @nx/enforce-module-boundaries
import { testIds as toolbarOverflowButtonTestIds } from '../../frontend/src/components/MeetingRoom/ToolbarOverflowButton/testIds';
// eslint-disable-next-line @nx/enforce-module-boundaries
import { testIds as toolbarOverflowMenuTestIds } from '../../frontend/src/components/MeetingRoom/ToolbarOverflowMenu/testIds';
import { expect, type Page, type Request } from '@playwright/test';
import * as crypto from 'crypto';
import { test, baseURL } from '../fixtures/testWithLogging';
import { openMeetingRoomWithSettings } from './utils';

const FEEDBACK_REPORT_ROUTE = '**/feedback/report';
const REPORT = {
  title: 'Video froze after joining',
  name: 'Report User',
  issue: 'The remote video stopped updating about a minute after joining.',
} as const;

/**
 * Clicks on the "Report Issue" button in the application.
 * @param {import('@playwright/test').Page} page - The Playwright page object.
 * @param {boolean} isMobile - Whether the test is running on a mobile device.
 * @returns {Promise<void>}
 */
async function clickOnReportIssueButton(page, isMobile) {
  if (isMobile) {
    await page.getByTestId('MoreVertIcon').click();
    await page.mouse.move(0, 0); // Moves cursor to top-left corner to hide tooltip
  }
  // check for the report issue button
  const reportIssueButton = await page.getByTestId('report-issue-button');
  await expect(reportIssueButton).toBeVisible();
  await reportIssueButton.click();
}

test.describe('FeedbackForm Component', () => {
  const isReportIssueEnabled = !!process.env.ENABLE_REPORT_ISSUE;
  test.skip(!isReportIssueEnabled, 'Skipping tests if report issues are disabled');
  test.beforeEach(async ({ page }) => {
    const roomUrl = `${baseURL}room/test`;
    await page.goto(`${roomUrl}?bypass=true`);
  });

  test('renders the form fields correctly', async ({ page, isMobile }) => {
    await page.waitForSelector('.publisher', { state: 'visible' });

    await clickOnReportIssueButton(page, isMobile);
    // Check for the title input field
    const titleInput = await page.locator('input[name="title"]');
    await expect(titleInput).toBeVisible();

    // Check for the name input field
    const nameInput = await page.locator('input[name="name"]');
    await expect(nameInput).toBeVisible();

    // Check for the issue textarea field
    const issueTextarea = await page.locator('textarea[name="issue"]');
    await expect(issueTextarea).toBeVisible();

    // Check for the submit button
    const submitButton = await page.locator('button[type="submit"]');
    await expect(submitButton).toBeVisible();
  });

  test('shows validation error messages when fields are empty', async ({ page, isMobile }) => {
    await clickOnReportIssueButton(page, isMobile);
    // Attempt to submit the form with empty fields
    await page.locator('button[type="submit"]').click();

    // Check for error messages
    await expect(page.locator('text=Title is required')).toBeVisible();
    await expect(page.locator('text=Your name is required')).toBeVisible();
    await expect(page.locator('text=Description is required')).toBeVisible();
  });
});

test.describe('report issue submission', () => {
  test('should submit the report with the attached screenshot, show the thank-you message and close', async ({
    page,
    browserName,
  }) => {
    const reportRequests = await mockFeedbackReport({
      page,
      status: 200,
      body: {
        feedbackData: {
          message: 'Ticket VERA-123 created',
          ticketUrl: 'https://tickets.example.com/browse/VERA-123',
        },
      },
    });
    await joinMeetingRoom({ page, browserName });
    await openReportIssue(page);

    await fillReport(page);
    const { screenshotBase64 } = await attachScreenshot(page);
    await submitReport(page);

    await expect(page.getByTestId(formSubmittedTestIds.thankYouText)).toHaveText(
      'Thank you for your feedback!'
    );
    await expect(page.getByTestId(formSubmittedTestIds.submittedContentText)).toBeVisible();
    await expect(page.getByTestId(formSubmittedTestIds.messageText)).toHaveText(
      'Ticket VERA-123 created'
    );
    await expect(page.getByTestId(formSubmittedTestIds.trackProgressText)).toHaveAttribute(
      'href',
      'https://tickets.example.com/browse/VERA-123'
    );

    expect(reportRequests).toHaveLength(1);
    const submittedReport = reportRequests[0].postDataJSON() as Record<string, string>;
    expect(submittedReport).toMatchObject({
      title: REPORT.title,
      name: REPORT.name,
      attachment: screenshotBase64,
    });
    expect(submittedReport.issue.startsWith(`${REPORT.issue}\n\nAdditional information:\n`)).toBe(
      true
    );

    await page.getByTestId(formSubmittedTestIds.closeButton).click();
    await expect(page.getByTestId(rightPanelTestIds.panel)).toBeHidden();
    await expect(page.getByTestId(formSubmittedTestIds.thankYouText)).toHaveCount(0);

    await openReportIssue(page);
    await expect(page.getByTestId(feedbackFormTestIds.titleInput).getByRole('textbox')).toHaveValue(
      ''
    );
  });

  test('should show an error when the report cannot be submitted', async ({
    page,
    browserName,
  }) => {
    const reportRequests = await mockFeedbackReport({
      page,
      status: 500,
      body: { message: 'Error reporting issue: ticket service unavailable' },
    });
    await joinMeetingRoom({ page, browserName });
    await openReportIssue(page);

    await fillReport(page);
    await submitReport(page);

    await expect(page.getByTestId(formSubmittedTestIds.errorText)).toHaveText(
      'Something went wrong. Please try again.'
    );
    await expect(page.getByTestId(formSubmittedTestIds.thankYouText)).toHaveCount(0);

    expect(reportRequests).toHaveLength(1);
    expect(reportRequests[0].postDataJSON()).toMatchObject({
      title: REPORT.title,
      name: REPORT.name,
    });
  });

  test('should send an empty attachment after the screenshot is deleted', async ({
    page,
    browserName,
  }) => {
    const reportRequests = await mockFeedbackReport({
      page,
      status: 200,
      body: {
        feedbackData: { message: 'Ticket created', ticketUrl: 'https://tickets.example.com' },
      },
    });
    await joinMeetingRoom({ page, browserName });
    await openReportIssue(page);

    await fillReport(page);
    await attachScreenshot(page);

    await page.getByTestId(filePickerTestIds.deleteScreenshot).click();
    await expect(page.getByTestId(filePickerTestIds.screenshotPreview)).toHaveCount(0);
    await expect(page.getByText('Add screenshot', { exact: true })).toBeVisible();

    await submitReport(page);
    await expect(page.getByTestId(formSubmittedTestIds.thankYouText)).toBeVisible();

    expect(reportRequests).toHaveLength(1);
    expect(reportRequests[0].postDataJSON()).toMatchObject({ attachment: '' });
  });
});

async function mockFeedbackReport({
  page,
  status,
  body,
}: {
  page: Page;
  status: number;
  body: object;
}): Promise<Request[]> {
  const reportRequests: Request[] = [];

  await page.route(FEEDBACK_REPORT_ROUTE, async (route) => {
    reportRequests.push(route.request());
    await route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
  });

  return reportRequests;
}

async function joinMeetingRoom({
  page,
  browserName,
}: {
  page: Page;
  browserName: string;
}): Promise<void> {
  await openMeetingRoomWithSettings({
    page,
    username: 'Report User',
    roomName: crypto.randomBytes(5).toString('hex'),
    browserName,
  });
  await expect(page.locator('.publisher')).toBeVisible();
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

async function fillReport(page: Page): Promise<void> {
  await page.getByTestId(feedbackFormTestIds.titleInput).getByRole('textbox').fill(REPORT.title);
  await page.getByTestId(feedbackFormTestIds.nameInput).getByRole('textbox').fill(REPORT.name);
  await page.getByTestId(feedbackFormTestIds.issueInput).getByRole('textbox').fill(REPORT.issue);
}

async function attachScreenshot(page: Page): Promise<{ screenshotBase64: string }> {
  const screenshot = await page.screenshot();
  await page.getByLabel('Add screenshot', { exact: true }).setInputFiles({
    name: 'screenshot.png',
    mimeType: 'image/png',
    buffer: screenshot,
  });

  const screenshotBase64 = screenshot.toString('base64');
  const screenshotPreview = page.getByTestId(filePickerTestIds.screenshotPreview);
  await expect(screenshotPreview).toBeVisible();
  await expect(screenshotPreview).toHaveAttribute(
    'src',
    `data:image/png;base64,${screenshotBase64}`
  );

  return { screenshotBase64 };
}

async function submitReport(page: Page): Promise<void> {
  await page
    .getByTestId(rightPanelTestIds.panel)
    .getByRole('button', { name: 'Send', exact: true })
    .click();
}
