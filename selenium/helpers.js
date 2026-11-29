// helpers.js - common functions used by all selenium scripts
const fs = require('fs');
const path = require('path');
const { Builder, By, until } = require('selenium-webdriver');
const chrome = require('selenium-webdriver/chrome');

const BASE_URL = process.env.BASE_URL || 'http://127.0.0.1:5000';
const WAIT = 5000; // explicit wait timeout in ms
const LOG_FILE = path.join(__dirname, 'logs', 'selenium_run_log.txt');
const CSV_FILE = path.join(__dirname, 'logs', 'selenium_results.csv');
const SHOT_DIR = path.join(__dirname, 'screenshots');

async function createDriver() {
  const options = new chrome.Options();
  if (process.env.HEADED !== '1') {
    options.addArguments('--headless=new');
  }
  options.addArguments('--window-size=1280,850');
  const driver = await new Builder().forBrowser('chrome').setChromeOptions(options).build();
  await driver.manage().setTimeouts({ implicit: 0, pageLoad: 10000 });
  return driver;
}

function log(message) {
  const line = `[${new Date().toLocaleString()}] ${message}`;
  console.log(line);
  fs.appendFileSync(LOG_FILE, line + '\n');
}

function saveResult(id, title, expected, actual, status) {
  if (!fs.existsSync(CSV_FILE)) {
    fs.writeFileSync(CSV_FILE, 'TestCaseID,Title,Expected,Actual,Status,Time\n');
  }
  const clean = (s) => '"' + String(s).replace(/"/g, "'") + '"';
  fs.appendFileSync(
    CSV_FILE,
    [id, clean(title), clean(expected), clean(actual), status, new Date().toLocaleTimeString()].join(',') + '\n'
  );
  log(`${id} => ${status} | expected: ${expected} | actual: ${actual}`);
}

async function screenshot(driver, name) {
  const data = await driver.takeScreenshot();
  const file = path.join(SHOT_DIR, name + '.png');
  fs.writeFileSync(file, data, 'base64');
  log(`Screenshot saved: screenshots/${name}.png`);
}

// waits until element is visible and returns it
async function waitFor(driver, locator) {
  const el = await driver.wait(until.elementLocated(locator), WAIT);
  await driver.wait(until.elementIsVisible(el), WAIT);
  return el;
}

async function type(driver, locator, text) {
  const el = await waitFor(driver, locator);
  await el.clear();
  await el.sendKeys(text);
}

async function login(driver, username, password) {
  await driver.get(BASE_URL + '/login');
  await type(driver, By.id('username'), username);
  await type(driver, By.id('password'), password);
  await driver.findElement(By.id('loginBtn')).click();
}

// date input in chrome needs the value set by JS (typing depends on locale)
async function setDate(driver, id, value) {
  const el = await waitFor(driver, By.id(id));
  await driver.executeScript('arguments[0].value = arguments[1];', el, value);
}

function futureDate(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

module.exports = { BASE_URL, By, until, WAIT, createDriver, log, saveResult, screenshot, waitFor, type, login, setDate, futureDate };
