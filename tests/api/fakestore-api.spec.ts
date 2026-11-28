import { test, expect } from '@playwright/test';
import Ajv from 'ajv';
import dotenv from 'dotenv';
import { Routes } from '../../api/endpoints/routes';
import { DataProvider } from '../../utils/DataReader';
import { RandomDataUtil } from '../../utils/dataGenerator';

dotenv.config();

type ProductRecord = {
    id: number;
    title: string;
    price: number;
    description: string;
    category: string;
    image: string;
    rating: {
        rate: number;
        count: number;
    };
};

type UserRecord = {
    id: number;
    email: string;
    username: string;
    password: string;
    name: {
        firstname: string;
        lastname: string;
    };
    address: {
        geolocation: {
            lat: string;
            long: string;
        };
        city: string;
        street: string;
        number: number;
        zipcode: string;
    };
    phone: string;
};

type CartProduct = {
    productId: number;
    quantity: number;
};

type CartRecord = {
    id: number;
    userId: number;
    date: string;
    products: CartProduct[];
};

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isProduct(value: unknown): value is ProductRecord {
    if (!isRecord(value) || !isRecord(value.rating)) {
        return false;
    }

    return typeof value.id === 'number'
        && typeof value.title === 'string'
        && typeof value.price === 'number'
        && typeof value.description === 'string'
        && typeof value.category === 'string'
        && typeof value.image === 'string'
        && typeof value.rating.rate === 'number'
        && Number.isInteger(value.rating.count);
}

function isUser(value: unknown): value is UserRecord {
    if (!isRecord(value) || !isRecord(value.name) || !isRecord(value.address)) {
        return false;
    }

    const geolocation = value.address.geolocation;
    return Number.isInteger(value.id)
        && typeof value.email === 'string'
        && typeof value.username === 'string'
        && typeof value.password === 'string'
        && typeof value.name.firstname === 'string'
        && typeof value.name.lastname === 'string'
        && typeof value.address.city === 'string'
        && typeof value.address.street === 'string'
        && Number.isInteger(value.address.number)
        && typeof value.address.zipcode === 'string'
        && isRecord(geolocation)
        && typeof geolocation.lat === 'string'
        && typeof geolocation.long === 'string'
        && typeof value.phone === 'string';
}

function isCartProduct(value: unknown): value is CartProduct {
    return isRecord(value)
        && Number.isInteger(value.productId)
        && Number.isInteger(value.quantity);
}

function isCart(value: unknown): value is CartRecord {
    return isRecord(value)
        && Number.isInteger(value.id)
        && Number.isInteger(value.userId)
        && typeof value.date === 'string'
        && Array.isArray(value.products)
        && value.products.every(isCartProduct);
}

function requireRecord(value: unknown, resource: string): Record<string, unknown> {
    if (!isRecord(value)) {
        throw new Error(`${resource} response must be a JSON object.`);
    }
    return value;
}

function requireProduct(value: unknown, resource: string): ProductRecord {
    if (!isProduct(value)) {
        throw new Error(`${resource} response does not match the product contract.`);
    }
    return value;
}

function requireUser(value: unknown, resource: string): UserRecord {
    if (!isUser(value)) {
        throw new Error(`${resource} response does not match the user contract.`);
    }
    return value;
}

function requireCart(value: unknown, resource: string): CartRecord {
    if (!isCart(value)) {
        throw new Error(`${resource} response does not match the cart contract.`);
    }
    return value;
}

function requireNumericId(value: unknown, resource: string): number {
    const record = requireRecord(value, resource);
    if (!Number.isInteger(record.id) || typeof record.id !== 'number' || record.id < 1) {
        throw new Error(`${resource} response must contain a positive integer ID.`);
    }
    return record.id;
}

function requireEnvironmentValue(name: string): string {
    const value = process.env[name];
    if (!value) {
        throw new Error(`${name} must be set in the environment.`);
    }
    return value;
}

test.describe('FakeStore API Tests', () => {
    // ---------------------------------------------------------
    // Configuration
    // ---------------------------------------------------------

    const BASE_URL = process.env.API_BASE_URL || Routes.BASE_URL;
    const PRODUCT_ID = Number(process.env.PRODUCT_ID ?? 1);
    const USER_ID = Number(process.env.USER_ID ?? 1);
    const CART_ID = Number(process.env.CART_ID ?? 1);
    const LIMIT = Number(process.env.LIMIT ?? 3);
    const endpoint = (route: string): string => `${BASE_URL}${route}`;
    const ajv = new Ajv({ allErrors: true });

    // ---------------------------------------------------------
    // Authentication
    // ---------------------------------------------------------

    test.describe('Authentication API Tests', () => {
        test('POST - Successful Login @master @sanity @api', async ({ request }) => {
            const payload = {
                username: requireEnvironmentValue('USERNAME'),
                password: requireEnvironmentValue('PASSWORD'),
            };
            const response = await request.post(endpoint(Routes.AUTH_LOGIN), { data: payload });

            expect(response.status(), 'Login should return HTTP 201.').toBe(201);

            const body = requireRecord(await response.json(), 'Login');
            const token = body.token;
            expect(typeof token, 'Login response token should be a string.').toBe('string');
            if (typeof token !== 'string') {
                throw new Error('Login response token must be a string.');
            }
            expect(token.length, 'Login token should not be empty.').toBeGreaterThan(0);
        });

        test('POST - Invalid Login @master @regression @api', async ({ request }) => {
            const payload = RandomDataUtil.generateInvalidLoginPayload();
            const response = await request.post(endpoint(Routes.AUTH_LOGIN), { data: payload });

            expect(response.status(), 'Invalid login should return HTTP 401.').toBe(401);

            const message = await response.text();
            expect(message, 'Invalid login should return the documented error.').toBe(
                'username or password is incorrect',
            );
        });
    });

    // ---------------------------------------------------------
    // Products
    // ---------------------------------------------------------

    test.describe('Products API Tests', () => {
        test('GET - All Products @master @sanity @api', async ({ request }) => {
            const response = await request.get(endpoint(Routes.GET_ALL_PRODUCTS));
            expect(response.status(), 'Product list should return HTTP 200.').toBe(200);

            const body: unknown = await response.json();
            expect(Array.isArray(body), 'Product list should be an array.').toBe(true);
            if (!Array.isArray(body)) {
                throw new Error('Product list response must be an array.');
            }

            expect(body.length, 'Product list should not be empty.').toBeGreaterThan(0);
            body.forEach((product, index) => requireProduct(product, `Product ${index + 1}`));
        });

        test('GET - Product by ID @master @sanity @api', async ({ request }) => {
            const route = Routes.GET_PRODUCT_BY_ID.replace('{id}', String(PRODUCT_ID));
            const response = await request.get(endpoint(route));
            expect(response.status(), 'Product lookup should return HTTP 200.').toBe(200);

            const product = requireProduct(await response.json(), 'Product lookup');
            expect(product.id, 'Returned product ID should match the requested ID.').toBe(PRODUCT_ID);
        });

        test('GET - Products with Limit @master @sanity @api', async ({ request }) => {
            const route = Routes.GET_PRODUCTS_WITH_LIMIT.replace('{limit}', String(LIMIT));
            const response = await request.get(endpoint(route));
            expect(response.status(), 'Limited product list should return HTTP 200.').toBe(200);

            const body: unknown = await response.json();
            expect(Array.isArray(body), 'Limited product response should be an array.').toBe(true);
            if (!Array.isArray(body)) {
                throw new Error('Limited product response must be an array.');
            }

            expect(body.length, 'Product count should match the requested limit.').toBe(LIMIT);
            body.forEach((product, index) => requireProduct(product, `Limited product ${index + 1}`));
        });

        test('GET - Products Sorted Ascending @master @sanity @api', async ({ request }) => {
            const route = Routes.GET_PRODUCTS_SORTED.replace('{order}', 'asc');
            const response = await request.get(endpoint(route));
            expect(response.status(), 'Ascending product sort should return HTTP 200.').toBe(200);

            const body: unknown = await response.json();
            expect(Array.isArray(body), 'Sorted products should be an array.').toBe(true);
            if (!Array.isArray(body)) {
                throw new Error('Sorted product response must be an array.');
            }

            const ids = body.map((product, index) => requireProduct(product, `Product ${index + 1}`).id);
            expect(ids, 'Product IDs should be in ascending order.').toEqual([...ids].sort((a, b) => a - b));
        });

        test('GET - Products Sorted Descending @master @sanity @api', async ({ request }) => {
            const route = Routes.GET_PRODUCTS_SORTED.replace('{order}', 'desc');
            const response = await request.get(endpoint(route));
            expect(response.status(), 'Descending product sort should return HTTP 200.').toBe(200);

            const body: unknown = await response.json();
            expect(Array.isArray(body), 'Sorted products should be an array.').toBe(true);
            if (!Array.isArray(body)) {
                throw new Error('Sorted product response must be an array.');
            }

            const ids = body.map((product, index) => requireProduct(product, `Product ${index + 1}`).id);
            expect(ids, 'Product IDs should be in descending order.').toEqual([...ids].sort((a, b) => b - a));
        });

        test('GET - All Product Categories @master @sanity @api', async ({ request }) => {
            const response = await request.get(endpoint(Routes.GET_ALL_CATEGORIES));
            expect(response.status(), 'Category list should return HTTP 200.').toBe(200);

            const body: unknown = await response.json();
            expect(Array.isArray(body), 'Category response should be an array.').toBe(true);
            if (!Array.isArray(body) || !body.every(category => typeof category === 'string')) {
                throw new Error('Category response must be an array of strings.');
            }

            expect(body.length, 'Category list should not be empty.').toBeGreaterThan(0);
        });

        test('GET - Products by Category @master @sanity @api', async ({ request }) => {
            const category = 'electronics';
            const route = Routes.GET_PRODUCTS_BY_CATEGORY.replace('{category}', category);
            const response = await request.get(endpoint(route));
            expect(response.status(), 'Category product list should return HTTP 200.').toBe(200);

            const body: unknown = await response.json();
            expect(Array.isArray(body), 'Category product response should be an array.').toBe(true);
            if (!Array.isArray(body)) {
                throw new Error('Category product response must be an array.');
            }

            expect(body.length, 'Category should contain products.').toBeGreaterThan(0);
            body.forEach((item, index) => {
                const product = requireProduct(item, `Category product ${index + 1}`);
                expect(product.category, 'Each result should match the requested category.').toBe(category);
            });
        });

        test('POST - Create Product @master @regression @api', async ({ request }) => {
            const payload = RandomDataUtil.generateProductPayload();
            const response = await request.post(endpoint(Routes.CREATE_PRODUCT), { data: payload });
            expect(response.status(), 'Product creation should return HTTP 201.').toBe(201);

            const created = requireRecord(await response.json(), 'Created product');
            const productId = requireNumericId(created, 'Created product');
            expect(created).toMatchObject(payload);

            const deleteRoute = Routes.DELETE_PRODUCT.replace('{id}', String(productId));
            const cleanup = await request.delete(endpoint(deleteRoute));
            expect(cleanup.status(), 'Created product cleanup should return HTTP 200.').toBe(200);
        });

        test('PUT - Update Product @master @regression @api', async ({ request }) => {
            const route = Routes.UPDATE_PRODUCT.replace('{id}', String(PRODUCT_ID));
            const payload = RandomDataUtil.generateUpdatedProductPayload();
            const response = await request.put(endpoint(route), { data: payload });
            expect(response.status(), 'Product update should return HTTP 200.').toBe(200);

            const updated = requireRecord(await response.json(), 'Updated product');
            expect(updated.id, 'Updated product ID should match the request.').toBe(PRODUCT_ID);
            expect(updated).toMatchObject(payload);
        });

        test('DELETE - Product @master @regression @api', async ({ request }) => {
            const route = Routes.DELETE_PRODUCT.replace('{id}', String(PRODUCT_ID));
            const response = await request.delete(endpoint(route));
            expect(response.status(), 'Product deletion should return HTTP 200.').toBe(200);

            const deleted = requireRecord(await response.json(), 'Deleted product');
            expect(deleted.id, 'Deleted product response should identify the requested product.').toBe(PRODUCT_ID);
        });
    });

    // ---------------------------------------------------------
    // Users
    // ---------------------------------------------------------

    test.describe('Users API Tests', () => {
        test('GET - All Users @master @sanity @api', async ({ request }) => {
            const response = await request.get(endpoint(Routes.GET_ALL_USERS));
            expect(response.status(), 'User list should return HTTP 200.').toBe(200);

            const body: unknown = await response.json();
            expect(Array.isArray(body), 'User list should be an array.').toBe(true);
            if (!Array.isArray(body)) {
                throw new Error('User list response must be an array.');
            }

            expect(body.length, 'User list should not be empty.').toBeGreaterThan(0);
            body.forEach((user, index) => requireUser(user, `User ${index + 1}`));
        });

        test('GET - User by ID @master @sanity @api', async ({ request }) => {
            const route = Routes.GET_USER_BY_ID.replace('{id}', String(USER_ID));
            const response = await request.get(endpoint(route));
            expect(response.status(), 'User lookup should return HTTP 200.').toBe(200);

            const user = requireUser(await response.json(), 'User lookup');
            expect(user.id, 'Returned user ID should match the requested ID.').toBe(USER_ID);
        });

        test('GET - Users with Limit @master @sanity @api', async ({ request }) => {
            const route = Routes.GET_USERS_WITH_LIMIT.replace('{limit}', String(LIMIT));
            const response = await request.get(endpoint(route));
            expect(response.status(), 'Limited user list should return HTTP 200.').toBe(200);

            const body: unknown = await response.json();
            expect(Array.isArray(body), 'Limited user response should be an array.').toBe(true);
            if (!Array.isArray(body)) {
                throw new Error('Limited user response must be an array.');
            }

            expect(body.length, 'User count should match the requested limit.').toBe(LIMIT);
            body.forEach((user, index) => requireUser(user, `Limited user ${index + 1}`));
        });

        test('GET - Users Sorted Ascending @master @sanity @api', async ({ request }) => {
            const route = Routes.GET_USERS_SORTED.replace('{order}', 'asc');
            const response = await request.get(endpoint(route));
            expect(response.status(), 'Ascending user sort should return HTTP 200.').toBe(200);

            const body: unknown = await response.json();
            expect(Array.isArray(body), 'Sorted users should be an array.').toBe(true);
            if (!Array.isArray(body)) {
                throw new Error('Sorted user response must be an array.');
            }

            const ids = body.map((user, index) => requireUser(user, `User ${index + 1}`).id);
            expect(ids, 'User IDs should be in ascending order.').toEqual([...ids].sort((a, b) => a - b));
        });

        test('GET - Users Sorted Descending @master @sanity @api', async ({ request }) => {
            const route = Routes.GET_USERS_SORTED.replace('{order}', 'desc');
            const response = await request.get(endpoint(route));
            expect(response.status(), 'Descending user sort should return HTTP 200.').toBe(200);

            const body: unknown = await response.json();
            expect(Array.isArray(body), 'Sorted users should be an array.').toBe(true);
            if (!Array.isArray(body)) {
                throw new Error('Sorted user response must be an array.');
            }

            const ids = body.map((user, index) => requireUser(user, `User ${index + 1}`).id);
            expect(ids, 'User IDs should be in descending order.').toEqual([...ids].sort((a, b) => b - a));
        });

        test('POST - Create User @master @regression @api', async ({ request }) => {
            const payload = RandomDataUtil.generateUserPayload();
            const response = await request.post(endpoint(Routes.CREATE_USER), { data: payload });
            expect(response.status(), 'User creation should return HTTP 201.').toBe(201);

            const created = requireRecord(await response.json(), 'Created user');
            const userId = requireNumericId(created, 'Created user');

            const deleteRoute = Routes.DELETE_USER.replace('{id}', String(userId));
            const cleanup = await request.delete(endpoint(deleteRoute));
            expect(cleanup.status(), 'Created user cleanup should return HTTP 200.').toBe(200);
        });

        test('PUT - Update User @master @regression @api', async ({ request }) => {
            const route = Routes.UPDATE_USER.replace('{id}', String(USER_ID));
            const payload = RandomDataUtil.generateUserUpdatePayload();
            const response = await request.put(endpoint(route), { data: payload });
            expect(response.status(), 'User update should return HTTP 200.').toBe(200);

            const updated = requireRecord(await response.json(), 'Updated user');
            expect(updated.email).toBe(payload.email);
            expect(updated.username).toBe(payload.username);
            expect(updated.name).toMatchObject(payload.name);
        });

        test('DELETE - User @master @regression @api', async ({ request }) => {
            const route = Routes.DELETE_USER.replace('{id}', String(USER_ID));
            const response = await request.delete(endpoint(route));
            expect(response.status(), 'User deletion should return HTTP 200.').toBe(200);

            const deleted = requireRecord(await response.json(), 'Deleted user');
            expect(deleted.id, 'Deleted user response should identify the requested user.').toBe(USER_ID);
        });
    });

    // ---------------------------------------------------------
    // Carts
    // ---------------------------------------------------------

    test.describe('Carts API Tests', () => {
        test('GET - All Carts @master @sanity @api', async ({ request }) => {
            const response = await request.get(endpoint(Routes.GET_ALL_CARTS));
            expect(response.status(), 'Cart list should return HTTP 200.').toBe(200);

            const body: unknown = await response.json();
            expect(Array.isArray(body), 'Cart list should be an array.').toBe(true);
            if (!Array.isArray(body)) {
                throw new Error('Cart list response must be an array.');
            }

            expect(body.length, 'Cart list should not be empty.').toBeGreaterThan(0);
            body.forEach((cart, index) => requireCart(cart, `Cart ${index + 1}`));
        });

        test('GET - Cart by ID @master @sanity @api', async ({ request }) => {
            const route = Routes.GET_CART_BY_ID.replace('{id}', String(CART_ID));
            const response = await request.get(endpoint(route));
            expect(response.status(), 'Cart lookup should return HTTP 200.').toBe(200);

            const cart = requireCart(await response.json(), 'Cart lookup');
            expect(cart.id, 'Returned cart ID should match the requested ID.').toBe(CART_ID);
        });

        test('GET - Carts by Date Range @master @sanity @api', async ({ request }) => {
            const startDate = requireEnvironmentValue('START_DATE');
            const endDate = requireEnvironmentValue('END_DATE');
            const route = Routes.GET_CARTS_BY_DATE_RANGE
                .replace('{startdate}', startDate)
                .replace('{enddate}', endDate);
            const response = await request.get(endpoint(route));
            expect(response.status(), 'Date-filtered carts should return HTTP 200.').toBe(200);

            const body: unknown = await response.json();
            expect(Array.isArray(body), 'Date-filtered carts should be an array.').toBe(true);
            if (!Array.isArray(body)) {
                throw new Error('Date-filtered cart response must be an array.');
            }

            const start = Date.parse(startDate);
            const end = Date.parse(endDate);
            expect(Number.isNaN(start), 'START_DATE must be a valid date.').toBe(false);
            expect(Number.isNaN(end), 'END_DATE must be a valid date.').toBe(false);
            body.forEach((item, index) => {
                const cart = requireCart(item, `Date-filtered cart ${index + 1}`);
                const date = Date.parse(cart.date);
                expect(date, 'Cart date should not precede START_DATE.').toBeGreaterThanOrEqual(start);
                expect(date, 'Cart date should not follow END_DATE.').toBeLessThanOrEqual(end + 86_399_999);
            });
        });

        test('GET - Carts by User @master @sanity @api', async ({ request }) => {
            const route = Routes.GET_USER_CART.replace('{userId}', String(USER_ID));
            const response = await request.get(endpoint(route));
            expect(response.status(), 'User cart lookup should return HTTP 200.').toBe(200);

            const body: unknown = await response.json();
            expect(Array.isArray(body), 'User cart response should be an array.').toBe(true);
            if (!Array.isArray(body)) {
                throw new Error('User cart response must be an array.');
            }

            body.forEach((item, index) => {
                const cart = requireCart(item, `User cart ${index + 1}`);
                expect(cart.userId, 'Each cart should belong to the requested user.').toBe(USER_ID);
            });
        });

        test('GET - Carts with Limit @master @sanity @api', async ({ request }) => {
            const route = Routes.GET_CARTS_WITH_LIMIT.replace('{limit}', String(LIMIT));
            const response = await request.get(endpoint(route));
            expect(response.status(), 'Limited cart list should return HTTP 200.').toBe(200);

            const body: unknown = await response.json();
            expect(Array.isArray(body), 'Limited cart response should be an array.').toBe(true);
            if (!Array.isArray(body)) {
                throw new Error('Limited cart response must be an array.');
            }

            expect(body.length, 'Cart count should match the requested limit.').toBe(LIMIT);
            body.forEach((cart, index) => requireCart(cart, `Limited cart ${index + 1}`));
        });

        test('GET - Carts Sorted Ascending @master @sanity @api', async ({ request }) => {
            const route = Routes.GET_CARTS_SORTED.replace('{order}', 'asc');
            const response = await request.get(endpoint(route));
            expect(response.status(), 'Ascending cart sort should return HTTP 200.').toBe(200);

            const body: unknown = await response.json();
            expect(Array.isArray(body), 'Sorted carts should be an array.').toBe(true);
            if (!Array.isArray(body)) {
                throw new Error('Sorted cart response must be an array.');
            }

            const ids = body.map((cart, index) => requireCart(cart, `Cart ${index + 1}`).id);
            expect(ids, 'Cart IDs should be in ascending order.').toEqual([...ids].sort((a, b) => a - b));
        });

        test('GET - Carts Sorted Descending @master @sanity @api', async ({ request }) => {
            const route = Routes.GET_CARTS_SORTED.replace('{order}', 'desc');
            const response = await request.get(endpoint(route));
            expect(response.status(), 'Descending cart sort should return HTTP 200.').toBe(200);

            const body: unknown = await response.json();
            expect(Array.isArray(body), 'Sorted carts should be an array.').toBe(true);
            if (!Array.isArray(body)) {
                throw new Error('Sorted cart response must be an array.');
            }

            const ids = body.map((cart, index) => requireCart(cart, `Cart ${index + 1}`).id);
            expect(ids, 'Cart IDs should be in descending order.').toEqual([...ids].sort((a, b) => b - a));
        });

        test('POST - Create Cart @master @regression @api', async ({ request }) => {
            const payload = RandomDataUtil.generateCartPayload(USER_ID);
            const response = await request.post(endpoint(Routes.CREATE_CART), { data: payload });
            expect(response.status(), 'Cart creation should return HTTP 201.').toBe(201);

            const created = requireCart(await response.json(), 'Created cart');
            const cartId = requireNumericId(created, 'Created cart');
            expect(created.userId).toBe(payload.userId);
            expect(created.products).toEqual(payload.products);

            const deleteRoute = Routes.DELETE_CART.replace('{id}', String(cartId));
            const cleanup = await request.delete(endpoint(deleteRoute));
            expect(cleanup.status(), 'Created cart cleanup should return HTTP 200.').toBe(200);
        });

        test('PUT - Update Cart @master @regression @api', async ({ request }) => {
            const route = Routes.UPDATE_CART.replace('{id}', String(CART_ID));
            const existingResponse = await request.get(
                endpoint(Routes.GET_CART_BY_ID.replace('{id}', String(CART_ID))),
            );
            expect(existingResponse.status(), 'Cart lookup before update should return HTTP 200.').toBe(200);
            const existing = requireCart(await existingResponse.json(), 'Cart before update');
            expect(existing.products.length, 'Cart should contain a product to update.').toBeGreaterThan(0);
            if (existing.products.length === 0) {
                throw new Error('Cart update requires at least one existing product.');
            }

            const payload = {
                userId: existing.userId,
                date: existing.date,
                products: existing.products.map((product, index) => (
                    index === 0 ? { ...product, quantity: product.quantity + 1 } : product
                )),
            };
            const response = await request.put(endpoint(route), { data: payload });
            expect(response.status(), 'Cart update should return HTTP 200.').toBe(200);

            const updated = requireCart(await response.json(), 'Updated cart');
            expect(updated.id).toBe(CART_ID);
            expect(updated.userId).toBe(payload.userId);
            expect(updated.products).toEqual(payload.products);
            expect(updated.products[0].quantity).toBe(existing.products[0].quantity + 1);
        });

        test('DELETE - Cart @master @regression @api', async ({ request }) => {
            const route = Routes.DELETE_CART.replace('{id}', String(CART_ID));
            const response = await request.delete(endpoint(route));
            expect(response.status(), 'Cart deletion should return HTTP 200.').toBe(200);

            const deleted = requireRecord(await response.json(), 'Deleted cart');
            expect(deleted.id, 'Deleted cart response should identify the requested cart.').toBe(CART_ID);
        });
    });

    // ---------------------------------------------------------
    // Response Schemas
    // ---------------------------------------------------------

    test.describe('Response Schema Tests', () => {
        test('GET - Product Response Schema @master @sanity @api', async ({ request }) => {
            const route = Routes.GET_PRODUCT_BY_ID.replace('{id}', String(PRODUCT_ID));
            const response = await request.get(endpoint(route));
            expect(response.status(), 'Product schema request should return HTTP 200.').toBe(200);

            const body: unknown = await response.json();
            const schema = DataProvider.readJson('./api/schemas/product_api_schema.json');
            const validate = ajv.compile(schema);
            const isValid = validate(body);
            if (!isValid) {
                console.error('Product schema validation errors:', validate.errors);
            }
            expect(isValid, 'Product response should match product_api_schema.json.').toBe(true);
        });

        test('GET - User Response Schema @master @sanity @api', async ({ request }) => {
            const route = Routes.GET_USER_BY_ID.replace('{id}', String(USER_ID));
            const response = await request.get(endpoint(route));
            expect(response.status(), 'User schema request should return HTTP 200.').toBe(200);

            const body: unknown = await response.json();
            const schema = DataProvider.readJson('./api/schemas/user_api_schema.json');
            const validate = ajv.compile(schema);
            const isValid = validate(body);
            if (!isValid) {
                console.error('User schema validation errors:', validate.errors);
            }
            expect(isValid, 'User response should match user_api_schema.json.').toBe(true);
        });

        test('GET - Cart Response Schema @master @sanity @api', async ({ request }) => {
            const route = Routes.GET_CART_BY_ID.replace('{id}', String(CART_ID));
            const response = await request.get(endpoint(route));
            expect(response.status(), 'Cart schema request should return HTTP 200.').toBe(200);

            const body: unknown = await response.json();
            const schema = DataProvider.readJson('./api/schemas/cart_api_schema.json');
            const validate = ajv.compile(schema);
            const isValid = validate(body);
            if (!isValid) {
                console.error('Cart schema validation errors:', validate.errors);
            }
            expect(isValid, 'Cart response should match cart_api_schema.json.').toBe(true);
        });
    });

    // ---------------------------------------------------------
    // CRUD Workflows
    // ---------------------------------------------------------

    test.describe('CRUD Workflow API Tests', () => {
        test('POST / PUT / DELETE - Product Workflow @master @regression @api', async ({ request }) => {
            const createPayload = RandomDataUtil.generateProductPayload();
            const createResponse = await request.post(endpoint(Routes.CREATE_PRODUCT), { data: createPayload });
            expect(createResponse.status(), 'Workflow product creation should return HTTP 201.').toBe(201);

            const created = requireRecord(await createResponse.json(), 'Workflow product');
            const productId = requireNumericId(created, 'Workflow product');
            expect(created).toMatchObject(createPayload);

            const updateRoute = Routes.UPDATE_PRODUCT.replace('{id}', String(productId));
            const updatePayload = RandomDataUtil.generateUpdatedProductPayload();
            const updateResponse = await request.put(endpoint(updateRoute), { data: updatePayload });
            expect(updateResponse.status(), 'Workflow product update should return HTTP 200.').toBe(200);

            const updated = requireRecord(await updateResponse.json(), 'Updated workflow product');
            expect(updated.id).toBe(productId);
            expect(updated).toMatchObject(updatePayload);

            const deleteRoute = Routes.DELETE_PRODUCT.replace('{id}', String(productId));
            const deleteResponse = await request.delete(endpoint(deleteRoute));
            expect(deleteResponse.status(), 'Workflow product deletion should return HTTP 200.').toBe(200);
        });

        test('POST / PUT / DELETE - User Workflow @master @regression @api', async ({ request }) => {
            const createPayload = RandomDataUtil.generateUserPayload();
            const createResponse = await request.post(endpoint(Routes.CREATE_USER), { data: createPayload });
            expect(createResponse.status(), 'Workflow user creation should return HTTP 201.').toBe(201);

            const created = requireRecord(await createResponse.json(), 'Workflow user');
            const userId = requireNumericId(created, 'Workflow user');

            const updateRoute = Routes.UPDATE_USER.replace('{id}', String(userId));
            const updatePayload = RandomDataUtil.generateUserUpdatePayload();
            const updateResponse = await request.put(endpoint(updateRoute), { data: updatePayload });
            expect(updateResponse.status(), 'Workflow user update should return HTTP 200.').toBe(200);

            const updated = requireRecord(await updateResponse.json(), 'Updated workflow user');
            expect(updated.email).toBe(updatePayload.email);
            expect(updated.username).toBe(updatePayload.username);
            expect(updated.name).toMatchObject(updatePayload.name);

            const deleteRoute = Routes.DELETE_USER.replace('{id}', String(userId));
            const deleteResponse = await request.delete(endpoint(deleteRoute));
            expect(deleteResponse.status(), 'Workflow user deletion should return HTTP 200.').toBe(200);
        });

        test('POST / PUT / DELETE - Cart Workflow @master @regression @api', async ({ request }) => {
            const createPayload = RandomDataUtil.generateCartPayload(USER_ID);
            const createResponse = await request.post(endpoint(Routes.CREATE_CART), { data: createPayload });
            expect(createResponse.status(), 'Workflow cart creation should return HTTP 201.').toBe(201);

            const created = requireCart(await createResponse.json(), 'Workflow cart');
            const cartId = requireNumericId(created, 'Workflow cart');
            expect(created.userId).toBe(createPayload.userId);
            expect(created.products).toEqual(createPayload.products);

            const updatePayload = {
                userId: created.userId,
                date: created.date,
                products: created.products.map(product => ({
                    ...product,
                    quantity: product.quantity + 1,
                })),
            };
            const updateRoute = Routes.UPDATE_CART.replace('{id}', String(cartId));
            const updateResponse = await request.put(endpoint(updateRoute), { data: updatePayload });
            expect(updateResponse.status(), 'Workflow cart update should return HTTP 200.').toBe(200);

            const updated = requireCart(await updateResponse.json(), 'Updated workflow cart');
            expect(updated.id).toBe(cartId);
            expect(updated.products).toEqual(updatePayload.products);
            expect(updated.products[0].quantity).toBe(updatePayload.products[0].quantity);

            const deleteRoute = Routes.DELETE_CART.replace('{id}', String(cartId));
            const deleteResponse = await request.delete(endpoint(deleteRoute));
            expect(deleteResponse.status(), 'Workflow cart deletion should return HTTP 200.').toBe(200);
        });
    });
});
