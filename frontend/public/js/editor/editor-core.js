

const socket = io();
const ngrokLink = socket;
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
