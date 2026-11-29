# SQE Assignment 3 - Testing of TaskTrack

**Course:** SE3002 Software Quality Engineering
**Group Members:** Mehmood Khan (24P-3037), Muhammad Ali Sherazi (24P-3133) | **Section:** SE 5B

**Repository:** https://github.com/moodi-mrt/SQE-Assignment3-TaskTrack
**Report:** [report/SQE_Assignment3_Report_24P-3037.pdf](report/SQE_Assignment3_Report_24P-3037.pdf)

TaskTrack is a small task manager web app for students (Node.js + Express + SQLite).
We made it for this assignment and then tested it with black-box and white-box techniques,
Selenium (JavaScript), Postman and JMeter.

## Features
- Register (username / email / password rules)
- Login + logout, account gets locked after 3 wrong passwords
- Add, edit, mark done, delete tasks (title 3-50 chars, priority, estimated hours 1-40, due date)
- Search tasks by title
- REST API with token auth: `POST /api/login`, `GET/POST /api/tasks`, `GET/PUT/DELETE /api/tasks/:id`

## Folder structure
```
app/            Express app (server.js, db.js, validators.js, views/, public/)
app/test/       White-box unit tests (node:test) for summarizeTasks()
selenium/       Selenium WebDriver scripts (JavaScript), logs/ and screenshots/
postman/        Postman collection + environment, results/ (newman output)
jmeter/         JMeter test plan (.jmx), results/ (.jtl, HTML dashboards, summary)
report/         Final testing report (PDF) and images used in it
```

## Requirements
- Node.js 22.5 or newer (uses the built-in `node:sqlite` module), tested on Node 26
- Google Chrome (Selenium Manager downloads the matching ChromeDriver automatically)
- Apache JMeter 5.6.x with Java 17+ (only for the performance test)
- Postman app (optional, the collection can also run with Newman which is installed by npm)

## Setup
```bash
git clone <this repo>
cd SQE_Assignment3
npm install
npm run reset      # creates the SQLite database with demo data
npm start          # app runs on http://127.0.0.1:5000
```
Demo accounts (created by `npm run reset`):

| Username  | Password  | Used for |
|-----------|-----------|----------|
| demo_user | Demo@1234 | normal tests (has 6 sample tasks) |
| lock_test | Lock@1234 | account lock test (TC-11) |

> Run `npm run reset` again before each full test run, because tests add tasks,
> register users and lock the lock_test account. Stop the app with Ctrl+C first.

## Running the tests
Keep the app running in one terminal and use another terminal for these:

**1. White-box unit tests (Task 2)**
```bash
npm run test:unit
```

**2. Selenium tests (Task 3 + Task 4)**
```bash
node selenium/run_all.js              # TC-04..TC-10, TC-14, TC-15 (Task 4 scripts)
node selenium/task3_other_cases.js    # remaining Task 1 cases for the execution report
# single scripts: node selenium/login_test.js | add_task_bva_test.js | search_test.js
# to see the browser window: HEADED=1 node selenium/run_all.js
```
Results: `selenium/logs/selenium_run_log.txt`, `selenium/logs/selenium_results.csv`, screenshots in `selenium/screenshots/`.

**3. API tests (Task 5)**
```bash
npm run test:api
```
Or import `postman/TaskTrack_API.postman_collection.json` and `postman/TaskTrack_Local.postman_environment.json`
in Postman, select the "TaskTrack Local" environment and run the collection.

**4. JMeter load test (Task 6)**
```bash
jmeter -n -t jmeter/TaskTrack_GET_Tasks_Load_Test.jmx -Jusers=5  -l jmeter/results/run_5_users.jtl  -e -o jmeter/results/run_5_users_dashboard
jmeter -n -t jmeter/TaskTrack_GET_Tasks_Load_Test.jmx -Jusers=20 -l jmeter/results/run_20_users.jtl -e -o jmeter/results/run_20_users_dashboard
node jmeter/summarize_results.js      # prints comparison table
```
(The output folders must not exist before running, delete old ones first.)
The plan can also be opened in the JMeter GUI; change `users` with `-Jusers=` or edit the Thread Group.

## Results summary
| Part | Result |
|------|--------|
| Black-box test cases | 17 executed, 15 pass, 2 fail |
| White-box unit tests | 6 / 6 pass, V(G) = 5 |
| Selenium | 9 automated, 7 pass, 2 fail (real defects) |
| Postman | 10 requests, 26 assertions, 0 failed |
| JMeter | 5 users: 1.10 ms avg, 932.8 req/s / 20 users: 2.33 ms avg, 3065.1 req/s, 0% errors |

## Known defects (found during testing, left open)
- **BUG-01:** Estimated hours = 40 is rejected (`hours >= 40` should be `hours > 40` in `validateTask`).
- **BUG-02:** `%` and `_` in search act as SQL LIKE wildcards and return all tasks.

Full details are in `report/SQE_Assignment3_Report_24P-3037.pdf`.
