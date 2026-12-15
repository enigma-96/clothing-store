// Captcha Generator Utility
// Creates random captcha challenges for human verification

/**
 * Generates a random math problem captcha
 * @returns {Object} - Challenge and answer
 */
export function generateMathCaptcha() {
    const operations = [
        { type: 'add', symbol: '+', fn: (a, b) => a + b },
        { type: 'subtract', symbol: '-', fn: (a, b) => a - b },
        { type: 'multiply', symbol: '×', fn: (a, b) => a * b },
    ];

    const operation = operations[Math.floor(Math.random() * operations.length)];

    let num1, num2;

    if (operation.type === 'add' || operation.type === 'subtract') {
        num1 = Math.floor(Math.random() * 20) + 1;
        num2 = Math.floor(Math.random() * 20) + 1;
    } else { // multiply
        num1 = Math.floor(Math.random() * 10) + 1;
        num2 = Math.floor(Math.random() * 10) + 1;
    }

    const answer = operation.fn(num1, num2);
    const question = `What is ${num1} ${operation.symbol} ${num2}?`;

    return {
        type: 'math',
        question,
        answer: answer.toString(),
    };
}

/**
 * Generates a pattern selection captcha
 * @returns {Object} - Challenge with options and answer
 */
export function generatePatternCaptcha() {
    const patterns = [
        {
            question: 'Select all numbers that are even',
            options: [2, 7, 12, 15, 8, 19, 24, 33],
            correct: [2, 12, 8, 24],
        },
        {
            question: 'Select all numbers greater than 10',
            options: [3, 15, 7, 22, 9, 18, 5, 12],
            correct: [15, 22, 18, 12],
        },
        {
            question: 'Select all vowels',
            options: ['a', 'b', 'e', 'f', 'i', 'k', 'o', 'p', 'u'],
            correct: ['a', 'e', 'i', 'o', 'u'],
        },
    ];

    const selected = patterns[Math.floor(Math.random() * patterns.length)];

    return {
        type: 'pattern',
        question: selected.question,
        options: selected.options,
        answer: selected.correct,
    };
}

/**
 * Generates a simple word verification captcha
 * @returns {Object} - Distorted word and answer
 */
export function generateWordCaptcha() {
    const words = [
        'HUMAN', 'VERIFY', 'ACCESS', 'SECURE', 'TRUST',
        'VALID', 'REAL', 'PERSON', 'CHECK', 'PROVE'
    ];

    const word = words[Math.floor(Math.random() * words.length)];

    return {
        type: 'word',
        question: 'Type the word you see below',
        displayWord: word,
        answer: word,
    };
}

/**
 * Generates a random captcha challenge
 * @param {string} type - Optional: 'math', 'pattern', 'word', or random if not specified
 * @returns {Object} - Generated captcha challenge
 */
export function generateCaptcha(type = null) {
    const generators = {
        math: generateMathCaptcha,
        pattern: generatePatternCaptcha,
        word: generateWordCaptcha,
    };

    if (type && generators[type]) {
        return generators[type]();
    }

    // Random type
    const types = Object.keys(generators);
    const randomType = types[Math.floor(Math.random() * types.length)];
    return generators[randomType]();
}

/**
 * Validates a captcha answer
 * @param {Object} challenge - Original challenge object
 * @param {string|Array} userAnswer - User's answer
 * @returns {boolean} - True if correct
 */
export function validateCaptcha(challenge, userAnswer) {
    if (!challenge || !userAnswer) return false;

    switch (challenge.type) {
        case 'math':
        case 'word':
            return userAnswer.toString().toLowerCase().trim() ===
                challenge.answer.toString().toLowerCase().trim();

        case 'pattern':
            if (!Array.isArray(userAnswer)) return false;
            const sorted1 = [...userAnswer].sort();
            const sorted2 = [...challenge.answer].sort();
            return sorted1.length === sorted2.length &&
                sorted1.every((val, idx) => val === sorted2[idx]);

        default:
            return false;
    }
}
