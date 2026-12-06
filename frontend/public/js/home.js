document.addEventListener('DOMContentLoaded', () => {
    const createButton = document.getElementById('create-button');
    const createButtonLabel = document.getElementById('create-button-label');
    const sessionEmpty = document.getElementById('session-empty');
    const codeDisplay = document.getElementById('code-display');
    const sessionCard = document.querySelector('.session-card');
    const sessionReadyStatus = codeDisplay.querySelector('.session-status');
    const codeValue = document.getElementById('code-value');
    const shareLink = document.getElementById('share-link');
    const copyLinkButton = document.getElementById('copy-link');
    const copyLinkLabel = document.getElementById('copy-link-label');
    const enterEditor = document.getElementById('enter-editor');
    const joinForm = document.getElementById('join-form');
    const joinCode = document.getElementById('join-code');
    const errorMessage = document.getElementById('error-message');
    const username = document.getElementById('username');
    const displayPicture = document.getElementById('displayPicture');
    const male = document.getElementById('male');
    const female = document.getElementById('female');
    const boys = ['/dp/boy1.jpg', '/dp/boy2.jpg', '/dp/boy3.jpg', '/dp/boy4.jpg', '/dp/boy5.jpg', '/dp/boy6.jpg'];
    const girls = ['/dp/girl1.jpg', '/dp/girl2.jpg', '/dp/girl3.jpg', '/dp/girl4.jpg', '/dp/girl5.jpg', '/dp/girl6.jpg', '/dp/ehe1.jpg', '/dp/ehe2.jpg'];
    let editorUrl = '';
    let currentSessionId = '';
    let currentAccessCode = '';

    function showError(message) {
        errorMessage.textContent = message;
        errorMessage.hidden = false;
    }

    function clearError() {
        errorMessage.textContent = '';
        errorMessage.hidden = true;
    }

    function savePreference(key, value) {
        try {
            localStorage.setItem(key, value);
        } catch (error) {
            console.warn('Could not save your profile preference:', error);
        }
    }

    function loadProfile() {
        try {
            username.value = localStorage.getItem('myName') || '';
            const savedGender = localStorage.getItem('myGender');
            const savedPicture = localStorage.getItem('mydp');
            if (savedGender === 'male') male.checked = true;
            if (savedGender === 'female') female.checked = true;
            if (savedPicture) displayPicture.src = savedPicture;
        } catch (error) {
            console.warn('Could not restore your profile preferences:', error);
        }
    }

    function setAvatar(gender) {
        const choices = gender === 'male' ? boys : girls;
        displayPicture.src = choices[Math.floor(Math.random() * choices.length)];
        savePreference('myGender', gender);
        savePreference('mydp', displayPicture.src);
    }

    function getUserName() {
        const name = username.value.trim();
        if (!name) {
            showError('Enter your name before creating or joining a session.');
            username.focus();
            return '';
        }
        username.value = name;
        savePreference('myName', name);
        return name;
    }

    function markProfileCompleteForSession(sessionId) {
        try {
            const name = localStorage.getItem('myName');
            const gender = localStorage.getItem('myGender');
            if (name && name.trim() && (gender === 'male' || gender === 'female')) {
                sessionStorage.setItem(`soniverse:profile:${sessionId}`, 'complete');
            }
        } catch (error) {
            console.warn('Could not remember your profile for this session:', error);
        }
    }

    function renderAccessCode(code) {
        codeValue.textContent = code;
        codeValue.setAttribute('aria-label', `Session access code ${code.split('').join(' ')}`);
    }

    function fallbackCopy(text) {
        const textarea = document.createElement('textarea');
        let copied = false;
        textarea.value = text;
        textarea.setAttribute('readonly', '');
        textarea.setAttribute('aria-hidden', 'true');
        textarea.tabIndex = -1;
        textarea.style.position = 'fixed';
        textarea.style.left = '-9999px';

        try {
            document.body.appendChild(textarea);
            textarea.select();
            textarea.setSelectionRange(0, textarea.value.length);
            copied = document.execCommand('copy');
        } catch (error) {
            console.warn('Clipboard fallback failed:', error);
        } finally {
            if (textarea.parentNode) textarea.parentNode.removeChild(textarea);
            copyLinkButton.focus();
        }

        return copied;
    }

    async function copySessionLink() {
        let copied = false;
        const text = shareLink.href;
        if (navigator.clipboard && navigator.clipboard.writeText) {
            try {
                await navigator.clipboard.writeText(text);
                copied = true;
            } catch (error) {
                copied = fallbackCopy(text);
            }
        } else {
            copied = fallbackCopy(text);
        }

        copyLinkLabel.textContent = copied ? 'Copied' : 'Copy failed';
        if (copied) {
            clearError();
        } else {
            showError('Could not copy the link. Select it and copy it manually.');
        }
        window.setTimeout(() => {
            copyLinkLabel.textContent = 'Copy link';
        }, 1800);
    }

    loadProfile();

    male.addEventListener('change', () => {
        if (male.checked) setAvatar('male');
    });

    female.addEventListener('change', () => {
        if (female.checked) setAvatar('female');
    });

    username.addEventListener('input', () => {
        savePreference('myName', username.value);
        clearError();
    });

    joinCode.addEventListener('input', () => {
        joinCode.value = joinCode.value.replace(/[^A-Za-z0-9]/g, '').slice(0, 15);
        clearError();
    });

    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('error') === 'invalid') {
        showError('That session is no longer available. Ask your teammate for a current session link.');
    }

    createButton.addEventListener('click', async () => {
        clearError();
        const hostName = getUserName();
        if (!hostName) return;

        const codeLabel = codeDisplay.querySelector('.code-label');
        createButton.disabled = true;
        createButton.setAttribute('aria-busy', 'true');
        createButtonLabel.textContent = 'Creating session...';
        codeDisplay.classList.remove('is-entering');
        codeDisplay.classList.add('is-generating');
        sessionEmpty.hidden = true;
        codeDisplay.hidden = false;
        sessionCard.classList.add('is-generating');
        sessionCard.setAttribute('aria-busy', 'true');
        sessionReadyStatus.textContent = 'GENERATING CODE';
        codeLabel.textContent = 'CREATING ACCESS CODE';

        try {
            const response = await fetch('/generate-session', {
                method: 'POST',
                headers: {
                    Accept: 'application/json',
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ hostName })
            });
            const data = await response.json();
            const sessionId = String(data.sessionId || '');
            const accessCode = String(data.accessCode || '');

            if (!response.ok || !/^[A-Za-z0-9]{15}$/.test(sessionId) || !/^[A-Za-z0-9]{6}$/.test(accessCode)) {
                throw new Error(data.error || 'The server did not return valid session credentials.');
            }

            renderAccessCode(accessCode);
            currentSessionId = sessionId;
            currentAccessCode = accessCode;
            try {
                sessionStorage.setItem(`soniverse:access:${sessionId}`, accessCode);
            } catch (error) {
                console.warn('Could not save the session access code for automatic entry:', error);
            }
            editorUrl = new URL(`/editor/${sessionId}`, window.location.origin).href;
            shareLink.href = editorUrl;
            shareLink.textContent = editorUrl;
            codeLabel.textContent = 'YOUR ACCESS CODE';
            codeDisplay.classList.remove('is-generating');
            codeDisplay.classList.add('is-entering');
            clearError();
        } catch (error) {
            console.error('Error generating session:', error);
            if (currentSessionId) {
                renderAccessCode(currentAccessCode);
            } else {
                codeValue.textContent = '';
                codeValue.setAttribute('aria-label', 'Session access code not generated');
                codeDisplay.hidden = true;
                sessionEmpty.hidden = false;
            }
            showError(error.message || 'Could not create a session. Please try again.');
        } finally {
            sessionCard.classList.remove('is-generating');
            sessionCard.removeAttribute('aria-busy');
            codeDisplay.classList.remove('is-generating');
            sessionReadyStatus.textContent = 'READY TO SHARE';
            codeLabel.textContent = 'YOUR ACCESS CODE';
            createButton.disabled = false;
            createButton.removeAttribute('aria-busy');
            createButtonLabel.textContent = 'Generate new session';
        }
    });

    enterEditor.addEventListener('click', () => {
        if (editorUrl) {
            markProfileCompleteForSession(currentSessionId);
            window.location.assign(editorUrl);
        }
    });

    copyLinkButton.addEventListener('click', copySessionLink);

    joinForm.addEventListener('submit', (event) => {
        event.preventDefault();
        clearError();
        if (!getUserName()) return;

        const code = joinCode.value.trim();
        if (!/^[A-Za-z0-9]{15}$/.test(code)) {
            showError('Enter the 15-character session ID from your teammate’s link.');
            joinCode.focus();
            return;
        }

        markProfileCompleteForSession(code);
        window.location.assign(`/editor/${code}`);
    });
});
