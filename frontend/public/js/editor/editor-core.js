
const sessionCode = window.location.pathname.split('/').pop();
const socket = io({ autoConnect: false });
const ngrokLink = socket;
const sessionAuthGate = document.getElementById('session-auth-gate');
const sessionAuthForm = document.getElementById('session-auth-form');
const sessionAccessCodeInput = document.getElementById('session-access-code');
const sessionAuthError = document.getElementById('session-auth-error');
const sessionHostBadge = document.getElementById('session-host-badge');
const sessionHostInitial = document.getElementById('session-host-initial');
const sessionHostName = document.getElementById('session-host-name');
const sessionCodeSlots = Array.from(document.querySelectorAll('.session-code-slot'));
const unlockSessionButton = sessionAuthForm.querySelector('button[type="submit"]');
const SESSION_CRYPTO_ITERATIONS = 310000;
let sessionEncryptionKey = null;
let sessionAuthPending = false;
let sessionCryptoReady = false;
const encryptedCodeSendQueues = new Map();
const encryptedCodeReceiveQueues = new Map();
const encryptedCodeHandlers = new Map();
const pendingEncryptedCodeUpdates = [];

async function loadSessionHost() {
    try {
        const response = await fetch(`/session/${encodeURIComponent(sessionCode)}/info`, {
            headers: { Accept: 'application/json' }
        });
        if (response.status === 404) return;
        if (!response.ok) throw new Error(`Host lookup failed with status ${response.status}.`);

        const data = await response.json();
        const hostName = typeof data.hostName === 'string' ? data.hostName.trim() : '';
        if (!hostName) return;

        sessionHostName.textContent = hostName;
        sessionHostInitial.textContent = Array.from(hostName)[0].toUpperCase();
        sessionHostBadge.hidden = false;
    } catch (error) {
        console.error('Could not load the session host name:', error);
    }
}

function updateSessionCodeSlots() {
    const value = sessionAccessCodeInput.value;
    const isFocused = document.activeElement === sessionAccessCodeInput;
    sessionCodeSlots.forEach((slot, index) => {
        slot.textContent = value[index] || '';
        slot.classList.toggle('is-current', isFocused && index === value.length && value.length < sessionCodeSlots.length);
    });
    unlockSessionButton.disabled = sessionAuthPending || sessionAccessCodeInput.disabled ||
        !/^[A-Za-z0-9]{6}$/.test(value);
}

sessionAccessCodeInput.addEventListener('input', () => {
    sessionAccessCodeInput.value = sessionAccessCodeInput.value.replace(/[^A-Za-z0-9]/g, '').slice(0, 6);
    updateSessionCodeSlots();
});
sessionAccessCodeInput.addEventListener('focus', updateSessionCodeSlots);
sessionAccessCodeInput.addEventListener('blur', updateSessionCodeSlots);
updateSessionCodeSlots();
loadSessionHost();

function encodeBase64(bytes) {
    const data = new Uint8Array(bytes);
    let binary = '';
    for (let offset = 0; offset < data.length; offset += 0x8000) {
        binary += String.fromCharCode(...data.subarray(offset, offset + 0x8000));
    }
    return btoa(binary);
}

function decodeBase64(value) {
    return Uint8Array.from(atob(value), character => character.charCodeAt(0));
}

async function deriveSessionBits(accessCode, purpose) {
    const password = await crypto.subtle.importKey(
        'raw',
        new TextEncoder().encode(accessCode),
        'PBKDF2',
        false,
        ['deriveBits']
    );
    return crypto.subtle.deriveBits({
        name: 'PBKDF2',
        salt: new TextEncoder().encode(`soniverse:${sessionCode}:${purpose}`),
        iterations: SESSION_CRYPTO_ITERATIONS,
        hash: 'SHA-256'
    }, password, 256);
}

window.sessionCrypto = {
    async encryptJson(value) {
        if (!sessionEncryptionKey) throw new Error('The session is not unlocked.');
        const iv = crypto.getRandomValues(new Uint8Array(12));
        const plaintext = new TextEncoder().encode(JSON.stringify(value));
        const ciphertext = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, sessionEncryptionKey, plaintext);
        return { iv: encodeBase64(iv), ciphertext: encodeBase64(ciphertext) };
    },
    async decryptJson(envelope) {
        if (!sessionEncryptionKey) throw new Error('The session is not unlocked.');
        const plaintext = await crypto.subtle.decrypt(
            { name: 'AES-GCM', iv: decodeBase64(envelope.iv) },
            sessionEncryptionKey,
            decodeBase64(envelope.ciphertext)
        );
        return JSON.parse(new TextDecoder().decode(plaintext));
    },
    async encryptBytes(bytes) {
        if (!sessionEncryptionKey) throw new Error('The session is not unlocked.');
        const iv = crypto.getRandomValues(new Uint8Array(12));
        const ciphertext = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, sessionEncryptionKey, bytes);
        return { iv: encodeBase64(iv), ciphertext };
    },
    async decryptBytes(ciphertext, iv) {
        if (!sessionEncryptionKey) throw new Error('The session is not unlocked.');
        return crypto.subtle.decrypt(
            { name: 'AES-GCM', iv: decodeBase64(iv) },
            sessionEncryptionKey,
            ciphertext
        );
    }
};

window.emitEncryptedCodeUpdate = (eventName, content) => {
    const previous = encryptedCodeSendQueues.get(eventName) || Promise.resolve();
    const current = previous.then(async () => {
        if (!sessionCryptoReady || !socket.connected) return;
        const encryptedContent = await window.sessionCrypto.encryptJson(content);
        socket.emit(eventName, encryptedContent);
    });
    const safeCurrent = current.catch((error) => {
        console.error(`Could not encrypt ${eventName}:`, error);
    });
    encryptedCodeSendQueues.set(eventName, safeCurrent);
    return safeCurrent;
};

window.onEncryptedCodeUpdate = (eventName, onContent) => {
    const receive = (encryptedContent) => {
        const previous = encryptedCodeReceiveQueues.get(eventName) || Promise.resolve();
        const current = previous.then(async () => {
            const content = await window.sessionCrypto.decryptJson(encryptedContent);
            if (typeof content !== 'string') {
                throw new TypeError('Decrypted editor content must be text.');
            }
            onContent(content);
        });
        encryptedCodeReceiveQueues.set(eventName, current.catch((error) => {
            console.error(`Could not decrypt ${eventName}:`, error);
        }));
    };

    encryptedCodeHandlers.set(eventName, receive);
    socket.on(eventName, (encryptedContent) => {
        if (!sessionCryptoReady) {
            pendingEncryptedCodeUpdates.push({ eventName, encryptedContent });
            return;
        }
        receive(encryptedContent);
    });
};

window.flushPendingEncryptedCodeUpdates = () => {
    for (const { eventName, encryptedContent } of pendingEncryptedCodeUpdates.splice(0)) {
        encryptedCodeHandlers.get(eventName)?.(encryptedContent);
    }
};

function showSessionAuthError(message) {
    sessionAuthError.textContent = message;
    sessionAccessCodeInput.disabled = false;
    sessionAuthPending = false;
    updateSessionCodeSlots();
}

sessionAuthForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (sessionAuthPending) return;

    const accessCode = sessionAccessCodeInput.value;
    if (!/^[A-Za-z0-9]{6}$/.test(accessCode)) {
        showSessionAuthError('Enter exactly six letters or digits. Uppercase and lowercase are different.');
        sessionAccessCodeInput.focus();
        return;
    }
    if (!window.isSecureContext || !crypto.subtle) {
        showSessionAuthError('Secure browser cryptography requires HTTPS or localhost.');
        return;
    }

    sessionAuthPending = true;
    sessionAuthError.textContent = 'Unlocking session…';
    sessionAccessCodeInput.disabled = true;
    updateSessionCodeSlots();

    try {
        const [accessProof, encryptionBits] = await Promise.all([
            deriveSessionBits(accessCode, 'access'),
            deriveSessionBits(accessCode, 'content')
        ]);
        sessionEncryptionKey = await crypto.subtle.importKey(
            'raw',
            encryptionBits,
            { name: 'AES-GCM' },
            false,
            ['encrypt', 'decrypt']
        );
        socket.auth = { sessionId: sessionCode, accessProof: encodeBase64(accessProof) };
        socket.connect();
    } catch (error) {
        console.error('Could not unlock the session:', error);
        sessionEncryptionKey = null;
        showSessionAuthError('Could not unlock this session. Check the code and try again.');
    }
});

socket.on('connect', () => {
    sessionCryptoReady = false;
    try {
        sessionStorage.removeItem(`soniverse:access:${sessionCode}`);
    } catch (error) {
        console.warn('Could not clear the saved session access code:', error);
    }
});

socket.on('disconnect', () => {
    sessionCryptoReady = false;
    sessionAuthGate.hidden = false;
    sessionAuthError.textContent = 'Connection lost. Reconnecting…';
    sessionAuthPending = true;
    sessionAccessCodeInput.disabled = true;
    updateSessionCodeSlots();
});

socket.on('connect_error', (error) => {
    console.error('Session connection failed:', error.message);
    socket.disconnect();
    sessionEncryptionKey = null;
    sessionCryptoReady = false;
    showSessionAuthError('The session ID or access code is invalid. Check the exact case and try again.');
});

let savedAccessCode = '';
try {
    savedAccessCode = sessionStorage.getItem(`soniverse:access:${sessionCode}`) || '';
} catch (error) {
    console.warn('Could not read the saved session access code:', error);
}
if (savedAccessCode) {
    sessionAccessCodeInput.value = savedAccessCode;
    updateSessionCodeSlots();
    sessionAuthForm.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
}

let editor = document.getElementById("editor");
const enteredData = document.getElementById("input");
const output = document.getElementById("Output");
let language = document.getElementById("language");
const extension = document.getElementById("extension");

let editorInstance;
let isUpdating2 = false;

editorInstance = CodeMirror.fromTextArea(editor, {
    lineNumbers: true,
    theme: 'neo',
    mode: 'python',
    indentUnit: 4,
    tabSize: 4,
    lineWrapping: true,
    autoCloseBrackets: true,
    matchBrackets: true,
    autofocus: true,
    gutters: ["CodeMirror-linenumbers", "breakpoints"]
});

editorInstance.setSize(null, "100%");

document.addEventListener('DOMContentLoaded', function() {
    
    document.getElementById('main-content').style.display = 'none';
    document.getElementById('container-dev').style.display = 'none';
    document.getElementById('settings-panel').style.display = 'none';
    document.getElementById('AI-chatbot').style.display = 'none';
    document.getElementById('converter-container').style.display = 'none';
    document.getElementById('chitchat-container').style.display = 'none';
    document.getElementById('realWhiteboard').style.display = 'none';
    applyNeoTheme();
    initTypingAnimation();
    document.getElementById('enter-editor-btn').addEventListener('click', function() {
        showEditorView('code-editor');
        applyNeoTheme();
    });
});
