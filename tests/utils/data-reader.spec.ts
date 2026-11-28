import { test, expect } from '@playwright/test';
import { DataProvider } from '../../utils/DataReader';

test('resolves environment placeholders in JSON, CSV, and Excel login data @master', () => {
    const originalEmail = process.env.APP_EMAIL;
    const originalPassword = process.env.APP_PASSWORD;
    process.env.APP_EMAIL = 'configured-user@example.test';
    process.env.APP_PASSWORD = 'configured-test-password';

    try {
        const jsonData = DataProvider.readJson('testdata/opencart_logindata.json');
        const csvData = DataProvider.readCsv('testdata/opencart_logindata.csv');
        const excelData = DataProvider.readExcel('testdata/opencart_logindata.xlsx');

        expect(jsonData[0].email).toBe(process.env.APP_EMAIL);
        expect(jsonData[0].password).toBe(process.env.APP_PASSWORD);
        expect(csvData[0].email).toBe(process.env.APP_EMAIL);
        expect(csvData[0].password).toBe(process.env.APP_PASSWORD);
        expect(excelData[1][1]).toBe(process.env.APP_EMAIL);
        expect(excelData[1][2]).toBe(process.env.APP_PASSWORD);
    } finally {
        if (originalEmail === undefined) {
            delete process.env.APP_EMAIL;
        } else {
            process.env.APP_EMAIL = originalEmail;
        }

        if (originalPassword === undefined) {
            delete process.env.APP_PASSWORD;
        } else {
            process.env.APP_PASSWORD = originalPassword;
        }
    }
});
