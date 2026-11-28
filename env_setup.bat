@echo off
call npm install -D @playwright/test
call npm install dotenv
call npm install @faker-js/faker
call npm install luxon
call npm install ajv csv-parse xlsx
call npm install @axe-core/playwright
call npm install allure-playwright
call npm install -D @types/node
call npm install mysql2
call npx playwright install
echo Setup complete.
pause