import { chromium } from 'playwright';

const baseUrl = process.env.LAB_URL ?? 'http://127.0.0.1:4173';
const apkPath = process.env.APK_PATH;
const reportPath = process.env.REPORT_PATH ?? 'android-lab-report.json';

if (!apkPath) throw new Error('Set APK_PATH to an absolute path for a single-file .apk.');

const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage({ acceptDownloads: true });
  await page.goto(`${baseUrl}/lab`, { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: /Run preflight/ }).click();
  await page.locator('#apk-file').setInputFiles(apkPath);
  await page.locator('#apk-details').waitFor({ state: 'visible', timeout: 30_000 });
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: /Download JSON report/ }).click();
  const download = await downloadPromise;
  await download.saveAs(reportPath);
  console.log(`Website inspection report saved to ${reportPath}.`);
  console.log('Android installation, app launch and in-app navigation were not tested by this script.');
} finally {
  await browser.close();
}
