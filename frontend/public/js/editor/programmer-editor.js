// ----------------------------------- Programmer Mode -----------------------------------
// ----------------------------------- Programmer Mode -----------------------------------
// ----------------------------------- Programmer Mode -----------------------------------
// ----------------------------------- Programmer Mode -----------------------------------
// ----------------------------------- Programmer Mode -----------------------------------
// ----------------------------------- Programmer Mode -----------------------------------
// ----------------------------------- Programmer Mode -----------------------------------
const setupVerticalResize = (divider, leftPanel, rightPanel) => {
    let isDragging = false;
    let startX, leftWidth, rightWidth;

    divider.addEventListener('mousedown', (e) => {
        isDragging = true;
        startX = e.clientX;
        leftWidth = leftPanel.offsetWidth;
        rightWidth = rightPanel.offsetWidth;
        document.body.style.cursor = 'col-resize';
        document.body.style.userSelect = 'none';
        divider.style.background = '#aaa';
        e.preventDefault();
    });

    const handleMouseMove = (e) => {
        if (!isDragging) return;
        
        const dx = e.clientX - startX;
        const container = divider.parentNode;
        const containerWidth = container.offsetWidth;
        
        const newLeftWidth = leftWidth + dx;
        const newRightWidth = rightWidth - dx;
        
        const leftMin = parseInt(leftPanel.style.minWidth) || 100;
        const rightMin = parseInt(rightPanel.style.minWidth) || 100;
        
        if (newLeftWidth >= leftMin && newRightWidth >= rightMin) {
          leftPanel.style.flex = '0 0 ' + newLeftWidth + 'px';
          rightPanel.style.flex = '0 0 ' + newRightWidth + 'px';
        }
    };

    const handleMouseUp = () => {
        isDragging = false;
        document.body.style.cursor = '';
        document.body.style.userSelect = '';
        divider.style.background = '';
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
};

const setupHorizontalResize = (divider, topSection, bottomSection) => {
    let isDragging = false;
    let startY, topHeight, bottomHeight;

    divider.addEventListener('mousedown', (e) => {
      isDragging = true;
      startY = e.clientY;
      topHeight = topSection.offsetHeight;
      bottomHeight = bottomSection.offsetHeight;
      document.body.style.cursor = 'row-resize';
      document.body.style.userSelect = 'none';
      
      divider.style.background = '#aaa';
      
      e.preventDefault();
    });

    const handleMouseMove = (e) => {
        if (!isDragging) return;
        
        const dy = e.clientY - startY;
        const container = divider.parentNode;
        const containerHeight = container.offsetHeight;
        
        const newTopHeight = topHeight + dy;
        const newBottomHeight = bottomHeight - dy;
        
        const minHeight = 50;
        
        if (newTopHeight >= minHeight && newBottomHeight >= minHeight) {
            topSection.style.flex = '0 0 ' + newTopHeight + 'px';
            bottomSection.style.height = newBottomHeight + 'px';
        }
    };

    const handleMouseUp = () => {
        isDragging = false;
        document.body.style.cursor = '';
        document.body.style.userSelect = '';
        divider.style.background = '';
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
};

function initializeResizers() {
    // vertical resizers
    setupVerticalResize(document.getElementById('divider1'),
                      document.getElementById('directory-panel'),
                      document.getElementById('code-panel'));
  
    setupVerticalResize(document.getElementById('divider4'),
                      document.getElementById('output-panel'),
                      document.getElementById('input-panel'));
  
    // horizontal resizer
    setupVerticalResize(
            document.getElementById('divider1-dev'),
      document.getElementById('directory-panel-dev'),
      document.getElementById('html-panel-dev')
    );

    setupVerticalResize(
      document.getElementById('divider2-dev'),
      document.getElementById('html-panel-dev'),
      document.getElementById('css-panel-dev')
    );

    setupHorizontalResize(
      document.getElementById('divider3-dev'),
      document.getElementById('top-section-dev'),
      document.getElementById('js-panel-dev')
    );

    setupVerticalResize(
      document.getElementById('divider-main-dev'),
      document.getElementById('left-side-dev'),
      document.getElementById('right-side-dev')
    );
}
initializeResizers();

// ----------------------------------- icons and it's behavior -----------------------------------
// ----------------------------------- icons and it's behavior -----------------------------------
// ----------------------------------- Icons and it's behavior -----------------------------------
// ----------------------------------- Icons and it's behavior -----------------------------------
// ----------------------------------- Icons and it's behavior -----------------------------------
// ----------------------------------- Icons and it's behavior -----------------------------------
// ----------------------------------- Icons and it's behavior -----------------------------------
let isSettings = false;
let AIModeActive = false;
let isConverter = false; // or false depending on the initial state
let isCallChat = false;
let isWhiteboard = false;

function showEditorView(view) {
    hideAllPanels();
    document.getElementById('welcome-page-wp').style.display = 'none';

    const iconSidebar = document.getElementById('icon-sidebar');
    iconSidebar.classList.toggle('show-dev', view === 'developer-editor');
    iconSidebar.classList.remove('show-settings');

    DevModeActive = view === 'developer-editor';
    SettingsActive = view === 'settings';
    AIModeActive = view === 'ai';
    isConverter = false;
    isCallChat = false;
    isWhiteboard = false;

    const panelId = {
        'code-editor': 'main-content',
        'developer-editor': 'container-dev',
        settings: 'settings-panel',
        ai: 'AI-chatbot'
    }[view];

    if (panelId) {
        document.getElementById(panelId).style.display = 'flex';
    }

    if (view === 'code-editor') {
        const mainContent = document.getElementById('main-content');
        mainContent.style.flexDirection = 'column';
        mainContent.style.width = 'calc(100vw - 50px)';
        mainContent.style.height = '100vh';

        const topSection = document.getElementById('top-section');
        topSection.style.display = 'flex';
        topSection.style.flex = '1';
        document.getElementById('bottom-section').style.display = 'flex';
        window.dispatchEvent(new Event('resize'));
        applyNeoTheme();
    }

    initializeResizers();
}

const icons = document.querySelectorAll('.icon');
icons.forEach(icon => {
    icon.addEventListener('click', () => {
        icons.forEach(i => i.classList.remove('active'));
        
        icon.classList.add('active');
        
        const title = icon.getAttribute('data-action');
        console.log(`${title} icon clicked`);
        
        if (title === "File Explorer") {
            document.getElementById('directory-panel').classList.toggle('hidden');
        }
        if(title === "File Explorer Dev"){
            document.getElementById('directory-panel-dev').classList.toggle('hidden');
        }
        // if  (title === "HTML") {
        //     document.getElementById('html-panel-dev').classList.toggle('hidden');
        // }
        if (title === "CSS") {
            document.getElementById('css-panel-dev').classList.toggle('hidden');
        }
        if (title === "JS") {
            document.getElementById('js-panel-dev').classList.toggle('hidden');
        }
        // if (title === "Preview") {
        //     document.getElementById('preview-panel-dev').classList.toggle('hidden');
        //     
        // }

        if (title === "AI") {
            showEditorView('ai');
        }
        
        if(title === 'Compile'){
            compilation();
            document.getElementById('compilekaDiv').style.display = 'block';
            document.getElementById('outputkadiv').style.display = 'none';
        }
        if(title === 'Run'){
            runCode();
            document.getElementById('compilekaDiv').style.display = 'none';
            document.getElementById('outputkadiv').style.display = 'block';
        }
        if(title === 'Sample-HTML'){
            htmlEditor.setValue(sampleCode['html']);
            cssEditor.setValue(sampleCode['css']);
            jsEditor.setValue(sampleCode['js']);
        }

        if(title === 'Save'){
            saveCode();
        }
        if(title === 'converter'){
            isConverter = !isConverter;
            if(isConverter) {
                document.getElementById('converter-container').style.display = 'flex';
                document.getElementById('container-dev').style.display = 'none';
                document.getElementById('settings-panel').style.display = 'none';
            } else {
                document.getElementById('converter-container').style.display = 'none';
                document.getElementById('container-dev').style.display = 'flex';
            }
        }

        if (title === 'call-chat') {
            isCallChat = !isCallChat;
            hideAllPanels(); // Optional: use if you're hiding all others
            document.getElementById('chitchat-container').style.display = isCallChat ? 'flex' : 'none';
            if (!isCallChat) document.getElementById('main-content').style.display = 'flex';

        }
        
        if (title === 'whiteboard') {
            isWhiteboard = !isWhiteboard;
            hideAllPanels(); // Optional
            document.getElementById('realWhiteboard').style.display = isWhiteboard ? 'flex' : 'none';
            if (!isWhiteboard) document.getElementById('main-content').style.display = 'flex';
        }
        
    });
});

document.getElementById('editor-mode').addEventListener('click', () => {
    showEditorView('code-editor');
});

function hideAllPanels() {
    document.getElementById('main-content').style.display = 'none';
    document.getElementById('container-dev').style.display = 'none';
    document.getElementById('settings-panel').style.display = 'none';
    document.getElementById('AI-chatbot').style.display = 'none';
    document.getElementById('converter-container').style.display = 'none';
    document.getElementById('chitchat-container').style.display = 'none';
    document.getElementById('realWhiteboard').style.display = 'none';
}
