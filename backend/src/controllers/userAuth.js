const User = require('../models/user');
const validate = require('../utils/validator');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const redisClient = require('../config/redis');

const getCookieOptions = () => ({
    httpOnly: true,
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    secure: process.env.NODE_ENV === 'production'
});

const setAuthCookie = (res, user) => {
    const token = jwt.sign(
        { _id: user._id, emailId: user.emailId, role: user.role },
        process.env.JWT_KEY,
        { expiresIn: '1h' }
    );
    res.cookie('token', token, { ...getCookieOptions(), maxAge: 3600000 });
};

const getPublicUser = (user) => ({
    _id: user._id,
    firstName: user.firstName,
    lastName: user.lastName,
    emailId: user.emailId,
    role: user.role
});

const buildUserPayload = (body, role) => {
    const payload = {
        firstName: body.firstName.trim(),
        emailId: body.emailId.trim().toLowerCase(),
        password: body.password,
        role
    };
    const trimmedLastName = typeof body.lastName === 'string' ? body.lastName.trim() : '';
    if (trimmedLastName) {
        payload.lastName = trimmedLastName;
    }
    if (body.age !== undefined && body.age !== null) {
        payload.age = body.age;
    }
    return payload;
};

const createAccount = async (req, res, role, successMessage) => {
    validate(req.body);
    const payload = buildUserPayload(req.body, role);
    if (await User.exists({ emailId: payload.emailId })) {
        return res.status(409).json({ message: 'An account with this email already exists' });
    }
    const user = await User.create({
        ...payload,
        password: await bcrypt.hash(payload.password, 10)
    });
    setAuthCookie(res, user);
    return res.status(201).json({
        user: getPublicUser(user),
        message: successMessage
    });
};

const register = (req, res) => createAccount(req, res, 'user', 'User registered successfully');

const login = async (req, res) => {
    const { emailId, password } = req.body || {};
    const normalizedEmail = typeof emailId === 'string' ? emailId.trim().toLowerCase() : '';
    const user = normalizedEmail ? await User.findOne({ emailId: normalizedEmail }) : null;
    const isPasswordValid = user && typeof password === 'string'
        ? await bcrypt.compare(password, user.password)
        : false;
    if (!isPasswordValid) {
        return res.status(401).json({ message: 'Invalid credentials' });
    }

    setAuthCookie(res, user);
    return res.status(200).json({
        user: getPublicUser(user),
        message: 'User logged in successfully'
    });
};

const logout = async (req, res) => {
    const { token } = req.cookies;
    const payload = jwt.decode(token);
    if (!payload?.exp) {
        return res.status(401).json({ message: 'Invalid token' });
    }

    const ttl = payload.exp - Math.floor(Date.now() / 1000);
    if (ttl > 0) {
        await redisClient.set(`token:${token}`, 'blocked', { EX: ttl });
    }
    res.clearCookie('token', getCookieOptions());
    return res.status(200).json({ message: 'User logged out successfully' });
};

const adminRegister = (req, res) => createAccount(req, res, 'admin', 'Admin registered successfully');

const deleteProfile = async (req, res) => {
    const user = await User.findOneAndDelete({ _id: req.result._id });
    if (!user) {
        return res.status(404).json({ message: 'User not found' });
    }

    res.clearCookie('token', getCookieOptions());
    return res.status(200).json({ message: 'User profile deleted successfully' });
};

const checkUser = (req, res) => res.status(200).json({
    user: getPublicUser(req.result),
    message: 'Valid User'
});

module.exports = {
    register, login, logout, adminRegister, deleteProfile, checkUser,
    getCookieOptions, setAuthCookie
};
