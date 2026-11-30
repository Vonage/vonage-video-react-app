---
name: record-snapshots
description: Update, check and review the Playwright screenshot tests (toHaveScreenshot) in the Vonage Video React reference app (VERA web). Use when a UI or theme change makes a screenshot test fail locally or in CI, someone asks to update or regenerate screenshots / baseline images, adds a new screenshot check, or sees *-snapshots/*.png files in a diff.
inclusion: fileMatch
fileMatchPattern: ['integration-tests/tests/**']
---

# Screenshot tests in VERA Web

In kiro this loads by itself for files in `integration-tests/tests/`; otherwise use `#vera-snapshot-tests`. For other tests see `/run-tests` (`#vera-testing`).

The steps live in `docs/TESTING.md` › Screenshot tests:

| Task | Section |
|---|---|
| Where the images are, and why only Mac images | Where they are |
| Run the check and read the report | Check |
| Regenerate images after a deliberate change | Update |
| Add a new screenshot check | Add a new screenshot check |

Rules that always apply:

- Create images on a Mac. Never commit `-linux` or `-win32` images.
- Decide whether the change is on purpose before updating anything.
- Don't raise the 5% limit to make a test pass.
