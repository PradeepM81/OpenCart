import { test, expect } from '../../fixtures/pageFixtures';
import { Helper } from '../../utils/helper';
import { RandomDataUtil } from '../../utils/dataGenerator';

test('End-to-end shopping flow test @master @e2e @sanity @regression @web', async ({
    page,
    homePage,
    registerPage,
    loginPage,
    accountPage,
    logoutPage,
    searchResultsPage,
    productPage,
    cartPage,
}) => {
    const firstName = RandomDataUtil.getFirstName();
    const lastName = RandomDataUtil.getLastName();
    const email = RandomDataUtil.getEmail().replace('@', `+${Date.now()}@`);
    const telephone = RandomDataUtil.getPhoneNumber();
    const password = RandomDataUtil.getPassword(12);
    const { productName, productQuantity, totalPrice } = Helper.getProductDetails();
    const pageErrors: string[] = [];

    page.on('pageerror', error => pageErrors.push(error.message));

    await test.step('1) Open the application', async () => {
        expect(await homePage.isHomePageVisible()).toBeTruthy();
    });

    await test.step('2-3) Register a new customer and verify success', async () => {
        await homePage.openRegistration();
        await registerPage.register(firstName, lastName, email, telephone, password);
        expect(await registerPage.isRegistrationSuccessful()).toBeTruthy();
        const account = await registerPage.continueToAccount();
        expect(await account.isAccountDashboardVisible()).toBeTruthy();
    });

    await test.step('4) Log out', async () => {
        const logout = await accountPage.logout();
        expect(await logout.isLogoutConfirmationVisible()).toBeTruthy();
        const home = await logout.continueToHome();
        expect(await home.isHomePageVisible()).toBeTruthy();
    });

    await test.step('5-6) Log in and verify authentication', async () => {
        await homePage.openLogin();
        expect(await loginPage.isLoginPageVisible()).toBeTruthy();
        const account = await loginPage.login(email, password);
        expect(await account.isAccountDashboardVisible()).toBeTruthy();
    });

    await test.step('7) Search for the known product', async () => {
        await homePage.searchFor(productName);
        expect(await searchResultsPage.isSearchResultsPageVisible()).toBeTruthy();
        expect(await searchResultsPage.isProductListed(productName)).toBeTruthy();
    });

    await test.step('8) Open and verify product details', async () => {
        await searchResultsPage.openProduct(productName);
        expect(await productPage.areProductDetailsVisible(productName, totalPrice)).toBeTruthy();
    });

    await test.step('9) Add the product to the cart', async () => {
        await productPage.addToCart(productQuantity);
        expect(await productPage.isProductAddedToCart()).toBeTruthy();
    });

    await test.step('10) Open the shopping cart', async () => {
        await homePage.openShoppingCart();
        expect(await cartPage.isCartPageVisible()).toBeTruthy();
    });

    await test.step('11-14) Verify product, quantity, price, and cart total', async () => {
        expect(await cartPage.isProductInCart(productName)).toBeTruthy();
        const product = await cartPage.getProductDetails(productName);
        expect(product).toEqual({
            quantity: productQuantity,
            unitPrice: totalPrice,
            lineTotal: totalPrice,
        });
        expect(await cartPage.getCartTotal()).toBe(totalPrice);
    });

    await test.step('15) Verify the journey finished without page errors', async () => {
        expect(pageErrors).toEqual([]);
    });

    console.log('End-to-end shopping flow completed successfully.');
});
