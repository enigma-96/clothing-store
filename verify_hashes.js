const crypto = require('crypto');

const tokens = [
    'sysadmin-dashboard',
    'sysadmin-login',
    'sysadmin-signup',
    'sysadmin-migration'
];

tokens.forEach(token => {
    const hash = crypto.createHash('sha256').update(token).digest('hex');
    console.log(`${token}: ${hash}`);
});
