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
    let currentSessionCode = '';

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

    function createDigitGlyph(digit) {
        const glyph = document.createElement('span');
        glyph.className = 'digit-glyph';
        glyph.textContent = digit;
        return glyph;
    }

    function renderCodeDigits(code) {
        codeValue.classList.remove('is-rolling');
        codeValue.textContent = code;
        codeValue.setAttribute('aria-label', `Session code ${code.split('').join(' ')}`);
    }

    function prefersReducedMotion() {
        return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }

    function shuffledDigits() {
        const digits = Array.from({ length: 10 }, (_, digit) => String(digit));
        for (let index = digits.length - 1; index > 0; index--) {
            const swapIndex = Math.floor(Math.random() * (index + 1));
            [digits[index], digits[swapIndex]] = [digits[swapIndex], digits[index]];
        }
        return digits;
    }

    function startCodeReels() {
        codeValue.classList.add('is-rolling');
        codeValue.textContent = '';
        codeValue.setAttribute('aria-label', 'Generating session code');
        const reels = [];

        for (let position = 0; position < 2; position++) {
            const viewport = document.createElement('span');
            viewport.className = 'number-window';
            viewport.setAttribute('aria-hidden', 'true');

            const track = document.createElement('span');
            track.className = 'digit-track';
            const order = shuffledDigits();
            for (let cycle = 0; cycle < 3; cycle++) {
                for (const digit of order) {
                    track.appendChild(createDigitGlyph(digit));
                }
            }

            track.classList.add('is-spinning');
            viewport.appendChild(track);
            codeValue.appendChild(viewport);
            reels.push({ track, order });
        }

        return reels;
    }

    function getTranslateY(transform) {
        if (transform.indexOf('matrix3d(') === 0) {
            return Number(transform.slice(9, -1).split(',')[13]) || 0;
        }
        if (transform.indexOf('matrix(') === 0) {
            return Number(transform.slice(7, -1).split(',')[5]) || 0;
        }
        return 0;
    }

    function settleCodeReels(reels, code) {
        if (!reels.length) {
            renderCodeDigits(code);
            return Promise.resolve();
        }

        sessionReadyStatus.textContent = 'SELECTING CODE';
        return Promise.all(reels.map(({ track, order }, index) => new Promise((resolve) => {
            const currentY = getTranslateY(window.getComputedStyle(track).transform);
            const digitHeight = track.parentNode.getBoundingClientRect().height;
            const targetDigit = Number(code[index]);
            const currentPosition = Math.max(0, -currentY / digitHeight);
            let targetPosition = order.indexOf(String(targetDigit));
            while (targetPosition < currentPosition + 10) targetPosition += 10;
            const duration = 760;
            let timeoutId;
            let completed = false;

            const finish = () => {
                if (completed) return;
                completed = true;
                window.clearTimeout(timeoutId);
                track.removeEventListener('transitionend', onTransitionEnd);
                resolve();
            };

            const onTransitionEnd = (event) => {
                if (event.target === track && event.propertyName === 'transform') finish();
            };

            track.classList.remove('is-spinning');
            track.style.transition = 'none';
            track.style.transform = `translate3d(0, ${currentY}px, 0)`;
            void track.offsetHeight;
            track.addEventListener('transitionend', onTransitionEnd);
            track.style.transition = `transform ${duration}ms var(--ease-smooth)`;
            track.style.transform = `translate3d(0, ${-targetPosition * digitHeight}px, 0)`;
            timeoutId = window.setTimeout(finish, duration + 40);
        }))).then(() => renderCodeDigits(code));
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
        joinCode.value = joinCode.value.replace(/\D/g, '').slice(0, 2);
        clearError();
    });

    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('error') === 'invalid') {
        showError('That session is no longer available. Ask your teammate for the latest code.');
    }

    createButton.addEventListener('click', async () => {
        clearError();
        if (!getUserName()) return;

        let digitReels = [];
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
        codeLabel.textContent = 'ROLLING ACCESS CODE';

        try {
            if (prefersReducedMotion()) {
                codeValue.classList.remove('is-rolling');
                codeValue.textContent = '';
                codeValue.setAttribute('aria-label', 'Generating session code');
            } else {
                digitReels = startCodeReels();
            }

            const response = await fetch('/generate-session', {
                headers: { Accept: 'application/json' }
            });
            const data = await response.json();
            const sessionCode = String(data.sessionCode || '');

            if (!response.ok || !/^\d{2}$/.test(sessionCode)) {
                throw new Error(data.error || 'The server did not return a valid session code.');
            }

            await settleCodeReels(digitReels, sessionCode);
            currentSessionCode = sessionCode;
            editorUrl = new URL(`/editor/${sessionCode}`, window.location.origin).href;
            shareLink.href = editorUrl;
            shareLink.textContent = editorUrl;
            codeLabel.textContent = 'YOUR ACCESS CODE';
            codeDisplay.classList.remove('is-generating');
            codeDisplay.classList.add('is-entering');
            clearError();
        } catch (error) {
            console.error('Error generating session:', error);
            if (currentSessionCode) {
                renderCodeDigits(currentSessionCode);
            } else {
                codeValue.classList.remove('is-rolling');
                codeValue.textContent = '';
                codeValue.setAttribute('aria-label', 'Session code not generated');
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
        if (editorUrl) window.location.assign(editorUrl);
    });

    copyLinkButton.addEventListener('click', copySessionLink);

    joinForm.addEventListener('submit', (event) => {
        event.preventDefault();
        clearError();
        if (!getUserName()) return;

        const code = joinCode.value.trim();
        if (!/^\d{2}$/.test(code)) {
            showError('Enter the two-digit session code shared by your teammate.');
            joinCode.focus();
            return;
        }

        window.location.assign(`/editor/${code}`);
    });
});
