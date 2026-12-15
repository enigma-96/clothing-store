const crypto = require('crypto');
const secrets = [
    'sysadmin-dashboard',
    'sysadmin-login',
    'sysadmin-signup',
    'sysadmin-migration'
];

secrets.forEach(s => {
    const hash = crypto.createHash('sha256').update(s).digest('hex');
    console.log(`${s}: ${hash}`);
});
