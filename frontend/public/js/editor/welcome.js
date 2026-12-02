function initTypingAnimation() {
    const text = 'Soniverse';
    const typingText = document.getElementById('typing-text');

    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        typingText.textContent = text;
        return;
    }

    let charIndex = 0;
    const typeNextCharacter = () => {
        charIndex += 1;
        typingText.textContent = text.slice(0, charIndex);
        if (charIndex < text.length) {
            window.setTimeout(typeNextCharacter, 85);
        }
    };

    typeNextCharacter();
}
