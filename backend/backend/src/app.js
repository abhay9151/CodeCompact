const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const helmet = require('helmet');
const authRouter = require('./routes/userAuth');
const problemRouter = require('./routes/problemCreator');
const submissionRouter = require('./routes/submit');
const aiRouter = require('./routes/aiChatting');
const videoRouter = require('./routes/videoCreator');
const patternRouter = require('./routes/patternSheet');
const errorHandler = require('./middleware/errorHandler');
const { globalRateLimiter } = require('./middleware/rateLimiters');

const app = express();
const buildClientOrigins = () => {
    const rawOrigin = process.env.CLIENT_ORIGIN;
    if (!rawOrigin) {
        return false;
    }

    const origins = new Set();
    const devLoopbackHosts = ['localhost', '127.0.0.1', '[::1]'];

    for (const entry of rawOrigin.split(',').map((value) => value.trim()).filter(Boolean)) {
        try {
            const url = new URL(entry);
            origins.add(url.origin);
            if (process.env.NODE_ENV !== 'production' && devLoopbackHosts.includes(url.hostname)) {
                for (const host of devLoopbackHosts) {
                    const variant = new URL(url.origin);
                    variant.hostname = host;
                    origins.add(variant.origin);
                }
            }
        } catch {
            origins.add(entry.replace(/\/+$/, ''));
        }
    }

    return origins.size > 0 ? [...origins] : false;
};

const clientOrigins = buildClientOrigins();

const isProduction = process.env.NODE_ENV === 'production';

app.use(helmet({
    hsts: isProduction ? undefined : false,
    contentSecurityPolicy: isProduction ? undefined : false,
    crossOriginResourcePolicy: { policy: isProduction ? 'same-origin' : 'cross-origin' }
}));
app.use(cors({
    origin: clientOrigins,
    credentials: true
}));
app.use(express.json());
app.use(cookieParser());
app.use(globalRateLimiter);
app.get('/health', (req, res) => res.status(200).json({ status: 'ok' }));
app.use('/user', authRouter);
app.use('/problem', problemRouter);
app.use('/submission', submissionRouter);
app.use('/ai', aiRouter);
app.use('/video', videoRouter);
app.use('/pattern', patternRouter);
app.use((req, res) => res.status(404).json({ message: 'Route not found' }));
app.use(errorHandler);

module.exports = app;
