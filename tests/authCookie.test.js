const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const redisClient = require('../src/config/redis');
const { getCookieOptions, setAuthCookie, logout } = require('../src/controllers/userAuth');

test('auth cookie options are secure and same-site in production', (t) => {
    const previousNodeEnv = process.env.NODE_ENV;
    t.after(() => {
        if (previousNodeEnv === undefined) delete process.env.NODE_ENV;
        else process.env.NODE_ENV = previousNodeEnv;
    });

    process.env.NODE_ENV = 'production';
    assert.deepEqual(getCookieOptions(), {
        httpOnly: true,
        sameSite: 'lax',
        secure: true,
        path: '/'
    });
});

test('auth cookie options remain local-development compatible', (t) => {
    const previousNodeEnv = process.env.NODE_ENV;
    t.after(() => {
        if (previousNodeEnv === undefined) delete process.env.NODE_ENV;
        else process.env.NODE_ENV = previousNodeEnv;
    });

    process.env.NODE_ENV = 'development';
    assert.deepEqual(getCookieOptions(), {
        httpOnly: true,
        sameSite: 'lax',
        secure: false,
        path: '/'
    });
});

test('login and registration cookie helper adds an expiring http-only cookie', (t) => {
    const previousNodeEnv = process.env.NODE_ENV;
    const previousJwtKey = process.env.JWT_KEY;
    t.after(() => {
        if (previousNodeEnv === undefined) delete process.env.NODE_ENV;
        else process.env.NODE_ENV = previousNodeEnv;
        if (previousJwtKey === undefined) delete process.env.JWT_KEY;
        else process.env.JWT_KEY = previousJwtKey;
    });

    process.env.NODE_ENV = 'production';
    process.env.JWT_KEY = 'test-only-cookie-key';
    let cookie;
    const user = { _id: 'user-id', emailId: 'user@example.com', role: 'user' };
    setAuthCookie({ cookie: (...args) => { cookie = args; } }, user);

    assert.equal(cookie[0], 'token');
    assert.deepEqual(cookie[2], {
        httpOnly: true,
        sameSite: 'lax',
        secure: true,
        path: '/',
        maxAge: 3600000
    });
    assert.equal(jwt.verify(cookie[1], process.env.JWT_KEY)._id, user._id);
});

test('logout atomically blocks the token and clears with matching cookie attributes', async (t) => {
    const previousNodeEnv = process.env.NODE_ENV;
    const previousJwtKey = process.env.JWT_KEY;
    const originalSet = redisClient.set;
    t.after(() => {
        if (previousNodeEnv === undefined) delete process.env.NODE_ENV;
        else process.env.NODE_ENV = previousNodeEnv;
        if (previousJwtKey === undefined) delete process.env.JWT_KEY;
        else process.env.JWT_KEY = previousJwtKey;
        redisClient.set = originalSet;
    });

    process.env.NODE_ENV = 'production';
    process.env.JWT_KEY = 'test-only-cookie-key';
    const token = jwt.sign({ _id: 'user-id' }, process.env.JWT_KEY, { expiresIn: '1m' });
    const redisCalls = [];
    redisClient.set = async (...args) => { redisCalls.push(args); };
    let clearedCookie;
    const res = {
        clearCookie: (...args) => { clearedCookie = args; },
        status(code) {
            this.statusCode = code;
            return this;
        },
        json(body) {
            this.body = body;
            return this;
        }
    };

    await logout({ cookies: { token } }, res);

    assert.equal(redisCalls.length, 1);
    assert.equal(redisCalls[0][0], `token:${token}`);
    assert.equal(redisCalls[0][1], 'blocked');
    assert.ok(redisCalls[0][2].EX > 0);
    assert.deepEqual(clearedCookie, ['token', {
        httpOnly: true,
        sameSite: 'lax',
        secure: true,
        path: '/'
    }]);
    assert.equal(res.statusCode, 200);
});
