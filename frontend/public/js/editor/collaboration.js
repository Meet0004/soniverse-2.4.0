// -------------------------- header socketttttttttttttttttt-----------------------------
// -------------------------- header socketttttttttttttttttt-----------------------------
// -------------------------- header socketttttttttttttttttt-----------------------------
// -------------------------- header socketttttttttttttttttt-----------------------------
// -------------------------- header socketttttttttttttttttt-----------------------------
// -------------------------- header socketttttttttttttttttt-----------------------------
// -------------------------- header socketttttttttttttttttt-----------------------------

// join session when connected
socket.on('connect', () => {
    statusElem.textContent = 'Connected';
    statusElem.classList.remove('disconnected');
    statusElem.classList.add('connected');

    socket.emit('join-session', sessionCode);
});

socket.on('disconnect', () => {
    statusElem.textContent = 'Disconnected - Reconnecting...';
    statusElem.classList.remove('connected');
    statusElem.classList.add('disconnected');
});

socket.on('user-count', (data) => {
    usersCountElem.textContent = `Users: ${data.count}`;
});
//********************************** Voice chat **********************************
//********************************** Voice chat **********************************
//********************************** Voice chat **********************************
//********************************** Voice chat **********************************
//********************************** Voice chat **********************************
//********************************** Voice chat **********************************
//********************************** Voice chat **********************************
//********************************** Voice chat **********************************


let peerConnection;
let localStream;
let pendingIceCandidates = [];
// socket noe defined cz its already defined above
let remoteAudio = new Audio();
remoteAudio.controls = true; 
document.getElementById('callrec').appendChild(remoteAudio); // just to check the duration of timings

// web socket to connect
function connectSocket() {
    socket.on('connect', () => {
        document.getElementById('status-chitchatV').textContent = 'Connected';
        document.getElementById('status-chitchatV').style.color = 'var(--accent-green)';
    });

    socket.on('offer', async (encryptedOffer) => {
        try {
            showIncomingCall(await window.sessionCrypto.decryptJson(encryptedOffer));
        } catch (error) {
            console.error('Could not decrypt the incoming call offer:', error);
            setCallStatus('Could not read the incoming call signal');
        }
    });

    socket.on('answer', async (encryptedAnswer) => {
        if (!peerConnection) return;
        try {
            const answer = await window.sessionCrypto.decryptJson(encryptedAnswer);
            await peerConnection.setRemoteDescription(new RTCSessionDescription(answer));
            await flushPendingIceCandidates();
        } catch (error) {
            console.error('Error handling call answer:', error);
            setCallStatus('Could not connect the call');
        }
    });

    socket.on('ice-candidate', async (encryptedCandidate) => {
        let candidate;
        try {
            candidate = await window.sessionCrypto.decryptJson(encryptedCandidate);
        } catch (error) {
            console.error('Could not decrypt the call ICE candidate:', error);
            return;
        }
        if (!peerConnection || !peerConnection.remoteDescription) {
            pendingIceCandidates.push(candidate);
            return;
        }

        try {
                await peerConnection.addIceCandidate(new RTCIceCandidate(candidate));
        } catch (error) {
            console.error('Error adding ICE candidate:', error);
        }
    });

    socket.on('end-call', async (encryptedSignal) => {
        try {
            await window.sessionCrypto.decryptJson(encryptedSignal);
            endCall(false);
        } catch (error) {
            console.error('Could not decrypt the call termination signal:', error);
        }
    });
    socket.on('disconnect', () => {
        endCall(false);
    });
}

function setCallStatus(message, color) {
    const status = document.getElementById('status-chitchatV');
    status.textContent = message;
    if (color) status.style.color = color;
}

async function flushPendingIceCandidates() {
    if (!peerConnection?.remoteDescription) return;
    const candidates = pendingIceCandidates;
    pendingIceCandidates = [];
    for (const candidate of candidates) {
        try {
            await peerConnection.addIceCandidate(new RTCIceCandidate(candidate));
        } catch (error) {
            console.error('Error adding queued ICE candidate:', error);
        }
    }
}

// initiate web socket connection
async function initializePeerConnection() {
    peerConnection = new RTCPeerConnection({
        iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
    });

    peerConnection.onicecandidate = (event) => {
        if (event.candidate) {
            window.sessionCrypto.encryptJson(event.candidate.toJSON())
                .then((encryptedCandidate) => socket.emit('ice-candidate', encryptedCandidate))
                .catch((error) => {
                    console.error('Could not encrypt the call ICE candidate:', error);
                    setCallStatus('Could not secure the call signal');
                });
        }
    };

    peerConnection.ontrack = (event) => {
        remoteAudio.srcObject = event.streams[0];
        remoteAudio.play().catch((err) => console.error('Audio autoplay issue:', err));
    };

    peerConnection.onconnectionstatechange = () => {
        if (peerConnection?.connectionState === 'connected') {
            setCallStatus('Call connected', 'var(--accent-green)');
        } else if (peerConnection?.connectionState === 'failed') {
            setCallStatus('Call connection failed', 'var(--accent-red)');
        }
    };
}

// start call ka kaam
async function startCall() {
    try {
        if (!socket.connected) {
            throw new Error('You are disconnected from the session. Reconnect and try again.');
        }
        if (!navigator.mediaDevices?.getUserMedia) {
            throw new Error('Microphone access requires HTTPS or localhost. Open this page using a secure connection and allow microphone access.');
        }

        pendingIceCandidates = [];
        localStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        await initializePeerConnection();
        
        localStream.getTracks().forEach(track => {
            peerConnection.addTrack(track, localStream);
        });

        const offer = await peerConnection.createOffer();
        await peerConnection.setLocalDescription(offer);
        socket.emit('offer', await window.sessionCrypto.encryptJson(offer));

        document.getElementById('startCall-chitchatV').disabled = true;
        document.getElementById('endCall-chitchatV').disabled = false;
        setCallStatus('Calling…', 'var(--accent-yellow)');
    } catch (error) {
        console.error('Error starting call:', error);
        cleanupCall();
        setCallStatus(error.message || 'Could not start the call');
    }
}

// end call ka kaam
function cleanupCall() {
    if (localStream) {
        localStream.getTracks().forEach(track => track.stop());
        localStream = null;
    }
    if (peerConnection) {
        peerConnection.close();
        peerConnection = null;
    }
    pendingIceCandidates = [];
    remoteAudio.srcObject = null;
    document.getElementById('startCall-chitchatV').disabled = false;
    document.getElementById('endCall-chitchatV').disabled = true;
}

function endCall(notifyPeer = true) {
    cleanupCall();
    document.getElementById('incomingCall-chitchatV').style.display = 'none';
    setCallStatus('Call ended', 'var(--accent-red)');
    if (notifyPeer && socket.connected) {
        window.sessionCrypto.encryptJson({ ended: true })
            .then((encryptedSignal) => socket.emit('end-call', encryptedSignal))
            .catch((error) => console.error('Could not encrypt the call termination signal:', error));
    }
}

// popup hai ye
function showIncomingCall(offer) {
    if (peerConnection) endCall(false);
    setCallStatus('Incoming call');
    document.getElementById('incomingCall-chitchatV').style.display = 'block';
    document.getElementById('acceptCall-chitchatV').onclick = () => acceptCall(offer);
}


// agar except kiya toh
async function acceptCall(offer) {
    try {
        if (!navigator.mediaDevices?.getUserMedia) {
            throw new Error('Microphone access requires HTTPS or localhost. Open this page using a secure connection and allow microphone access.');
        }

        localStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        await initializePeerConnection();
        await peerConnection.setRemoteDescription(new RTCSessionDescription(offer));
        await flushPendingIceCandidates();
        localStream.getTracks().forEach(track => {
            peerConnection.addTrack(track, localStream);
        });

        const answer = await peerConnection.createAnswer();
        await peerConnection.setLocalDescription(answer);
        socket.emit('answer', await window.sessionCrypto.encryptJson(answer));
        document.getElementById('incomingCall-chitchatV').style.display = 'none';
        document.getElementById('startCall-chitchatV').disabled = true;
        document.getElementById('endCall-chitchatV').disabled = false;
        setCallStatus('Call connected', 'var(--accent-yellow)');
    } catch (error) {
        console.error('Error accepting call:', error);
        cleanupCall();
        if (socket.connected) {
            window.sessionCrypto.encryptJson({ ended: true })
                .then((encryptedSignal) => socket.emit('end-call', encryptedSignal))
                .catch((signalError) => console.error('Could not encrypt the call termination signal:', signalError));
        }
        setCallStatus(error.message || 'Could not accept the call');
    }
}

// call cut kiya
function rejectCall() {
    document.getElementById('incomingCall-chitchatV').style.display = 'none';
    endCall();
}


document.getElementById('startCall-chitchatV').addEventListener('click', startCall);
document.getElementById('endCall-chitchatV').addEventListener('click', endCall);
document.getElementById('rejectCall-chitchatV').addEventListener('click', rejectCall);

// initial connection
connectSocket();

//********************************** chit - chat **********************************
//********************************** chit - chat **********************************
//********************************** chit - chat **********************************
//********************************** chit - chat **********************************
//********************************** chit - chat **********************************
//********************************** chit - chat **********************************
//********************************** chit - chat **********************************
//********************************** chit - chat **********************************

// DOM elements
const loginScreen = document.getElementById('login-screen-chitchat');
const chatScreen = document.getElementById('chat-screen-chitchat');
const usernameInput = document.getElementById('username-input-chitchat');
const joinButton = document.getElementById('join-button-chitchat');
const messageInput = document.getElementById('message-input-chitchat');
const sendButton = document.getElementById('send-button-chitchat');
const messagesContainer = document.getElementById('messages-container-chitchat');
const usersList = document.getElementById('users-list-chitchat');
const typingIndicator = document.getElementById('typing-indicator-chitchat');
const fileUpload = document.getElementById('file-upload-chitchat');
const filePreviewContainer = document.getElementById('file-preview-container-chitchat');
const progressBar = document.getElementById('file-upload-progress-bar-chitchat');
const progressContainer = document.querySelector('.file-upload-progress-chitchat');

let username = '';
let chatJoinAttempt = 0;
let typingTimeout = null;
let currentFile = null;

// Join chat function
joinButton.addEventListener('click', () => {
    const requestedUsername = usernameInput.value.trim();
    if (requestedUsername && !joinButton.disabled) {
        const attempt = ++chatJoinAttempt;
        joinButton.disabled = true;
        const joinTimeout = window.setTimeout(() => {
            if (attempt !== chatJoinAttempt) return;
            joinButton.disabled = false;
            alert('The chat is not responding. Check your connection and try again.');
        }, 5000);

        socket.emit('join', requestedUsername, (response) => {
            if (attempt !== chatJoinAttempt) return;
            window.clearTimeout(joinTimeout);
            if (!response || typeof response.username !== 'string') {
                joinButton.disabled = false;
                alert(response && response.error
                    ? response.error
                    : 'Could not join the chat. Please try again.');
                return;
            }

            username = response.username;
            loginScreen.style.display = 'none';
            chatScreen.style.display = 'grid';
            messageInput.focus();
            if (username !== requestedUsername) {
                renderChatMessage({
                    user: 'System',
                    text: `That name was already in use. You joined as ${username}.`
                });
            }
        });
    }
});

usernameInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        joinButton.click();
    }
});

// File upload handling
fileUpload.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
        currentFile = file;

        filePreviewContainer.innerHTML = '';
        const previewElement = document.createElement('div');
        previewElement.className = 'file-preview-chitchat';

        const fileNameElement = document.createElement('div');
        fileNameElement.textContent = file.name;
        fileNameElement.style.flex = '1';

        const clearButton = document.createElement('span');
        clearButton.textContent = '✖';
        clearButton.className = 'clear-file-chitchat';
        clearButton.addEventListener('click', () => {
            filePreviewContainer.innerHTML = '';
            currentFile = null;
            fileUpload.value = '';
        });

        previewElement.appendChild(fileNameElement);
        previewElement.appendChild(clearButton);
        filePreviewContainer.appendChild(previewElement);

        if (file.type.startsWith('image/')) {
            const reader = new FileReader();
            reader.onload = (event) => {
                const img = document.createElement('img');
                img.src = event.target.result;
                img.style.maxHeight = '100px';
                img.style.borderRadius = '4px';
                img.style.marginTop = '5px';
                filePreviewContainer.appendChild(img);
            };
            reader.readAsDataURL(file);
        }
    }
});

const uploadFile = (file) => {
    return new Promise((resolve, reject) => {
        file.arrayBuffer().then((fileBytes) => window.sessionCrypto.encryptBytes(fileBytes))
            .then((encryptedFile) => {
                const formData = new FormData();
                const ciphertext = new Blob([encryptedFile.ciphertext], { type: 'application/octet-stream' });
                formData.append('file', ciphertext, 'attachment.enc');

                const xhr = new XMLHttpRequest();
                xhr.upload.onprogress = (event) => {
                    if (event.lengthComputable) {
                        progressBar.style.width = `${(event.loaded / event.total) * 100}%`;
                    }
                };
                xhr.onloadstart = () => {
                    progressContainer.style.display = 'block';
                    progressBar.style.width = '0%';
                };
                xhr.onload = () => {
                    progressContainer.style.display = 'none';
                    if (xhr.status === 200) {
                        try {
                            resolve({ ...JSON.parse(xhr.responseText), iv: encryptedFile.iv });
                        } catch (error) {
                            reject(error);
                        }
                    } else {
                        reject(new Error('Encrypted attachment upload failed.'));
                    }
                };
                xhr.onerror = () => {
                    progressContainer.style.display = 'none';
                    reject(new Error('Network error while uploading the encrypted attachment.'));
                };
                xhr.open('POST', '/upload', true);
                xhr.setRequestHeader('X-Session-ID', sessionCode);
                xhr.setRequestHeader('X-Session-Proof', socket.auth.accessProof);
                xhr.send(formData);
            })
            .catch(reject);
    });
};

const sendMessage = async () => {
    const message = messageInput.value.trim();

    try {
        if (currentFile) {
            sendButton.disabled = true;
            const file = currentFile;
            const fileData = await uploadFile(file);
            const metadata = await window.sessionCrypto.encryptJson({
                user: username,
                filePath: fileData.filePath,
                iv: fileData.iv,
                fileType: file.type.startsWith('image/') ? 'image' : 'file',
                mimeType: file.type || 'application/octet-stream',
                originalName: file.name
            });
            socket.emit('sendFile', metadata);

            filePreviewContainer.innerHTML = '';
            currentFile = null;
            fileUpload.value = '';
        }

        if (message) {
            socket.emit('sendMessage', await window.sessionCrypto.encryptJson({
                user: username,
                text: message
            }));
            messageInput.value = '';
        }

        socket.emit('typing', false);
    } catch (error) {
        console.error('Error sending message:', error);
        alert('Failed to send file or audio. Please try again.');
    } finally {
        sendButton.disabled = false;
    }
};

sendButton.addEventListener('click', sendMessage);

messageInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        sendMessage();
    }
});

messageInput.addEventListener('input', () => {
    clearTimeout(typingTimeout);
    socket.emit('typing', true);

    typingTimeout = setTimeout(() => {
        socket.emit('typing', false);
    }, 2000);
});

socket.on('message', (message) => {
    if (message.user !== 'System') {
        window.sessionCrypto.decryptJson(message).then(renderChatMessage).catch((error) => {
            console.error('Could not decrypt a chat message:', error);
            renderChatMessage({
                user: 'System',
                text: 'A message could not be decrypted. Confirm that everyone has the correct access code.'
            });
        });
        return;
    }
    renderChatMessage(message);
});

function renderChatMessage(message) {
    const messageElement = document.createElement('div');
    const messageInfo = document.createElement('div');
    messageInfo.className = 'message-info-chitchat';
    messageInfo.textContent = message.user;

    messageElement.appendChild(messageInfo);

    const messageText = document.createElement('div');
    messageText.textContent = message.text;
    messageElement.appendChild(messageText);

    if (message.user === 'System') {
        messageElement.className = 'message-chitchat system-message-chitchat';
    } else if (message.user === username) {
        messageElement.className = 'message-chitchat user-message-chitchat';
    } else {
        messageElement.className = 'message-chitchat other-message-chitchat';
    }

    messagesContainer.appendChild(messageElement);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

socket.on('fileMessage', async (encryptedFileMessage) => {
    try {
        const data = await window.sessionCrypto.decryptJson(encryptedFileMessage);
        const response = await fetch(data.filePath);
        if (!response.ok) throw new Error(`Attachment download failed (${response.status}).`);
        const ciphertext = await response.arrayBuffer();
        const plaintext = await window.sessionCrypto.decryptBytes(ciphertext, data.iv);
        data.filePath = URL.createObjectURL(new Blob([plaintext], {
            type: data.mimeType || 'application/octet-stream'
        }));
        renderFileMessage(data);
    } catch (error) {
        console.error('Could not decrypt the chat attachment:', error);
        renderChatMessage({
            user: 'System',
            text: 'An attachment could not be decrypted. Confirm that everyone has the correct access code.'
        });
    }
});

function renderFileMessage(data) {
    const messageElement = document.createElement('div');
    const messageInfo = document.createElement('div');
    messageInfo.className = 'message-info-chitchat';
    messageInfo.textContent = data.user;

    messageElement.appendChild(messageInfo);

    if (data.user === username) {
        messageElement.className = 'message-chitchat user-message-chitchat';
    } else {
        messageElement.className = 'message-chitchat other-message-chitchat';
    }

    const fileContent = document.createElement('div');
    fileContent.className = 'file-message-chitchat';

    if (data.fileType === 'image') {
        const img = document.createElement('img');
        img.src = data.filePath;
        img.className = 'file-message-image-chitchat';
        img.alt = data.originalName;

        const downloadLink = document.createElement('a');
        downloadLink.href = data.filePath;
        downloadLink.className = 'file-download-link-chitchat';
        downloadLink.download = data.originalName;
        downloadLink.appendChild(img);

        fileContent.appendChild(downloadLink);
    } else if (data.fileType === 'audio') {
        const audioElement = document.createElement('div');
        audioElement.className = 'audio-message-chitchat';

        const audio = document.createElement('audio');
        audio.controls = true;
        audio.src = data.filePath;
        audio.className = 'audio-player-chitchat';

        audioElement.appendChild(audio);
        fileContent.appendChild(audioElement);
    } else {
        const fileElement = document.createElement('div');
        fileElement.className = 'file-message-file-chitchat';

        const downloadLink = document.createElement('a');
        downloadLink.href = data.filePath;
        downloadLink.className = 'file-download-link-chitchat';
        downloadLink.download = data.originalName;

        const fileIcon = document.createElement('span');
        fileIcon.className = 'file-icon-chitchat';
        fileIcon.textContent = '📄';

        const fileName = document.createElement('span');
        fileName.textContent = data.originalName;

        downloadLink.appendChild(fileIcon);
        downloadLink.appendChild(fileName);
        fileElement.appendChild(downloadLink);
        fileContent.appendChild(fileElement);
    }

    messageElement.appendChild(fileContent);
    messagesContainer.appendChild(messageElement);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

socket.on('usersList', (users) => {
    usersList.innerHTML = '';
    users.forEach(user => {
        const userItem = document.createElement('li');
        userItem.textContent = user;
        usersList.appendChild(userItem);
    });
});

socket.on('userTyping', (data) => {
    if (data.isTyping) {
        typingIndicator.textContent = `${data.user} is typing...`;
    } else {
        typingIndicator.textContent = '';
    }
});

//********************************** whiteboard **********************************
//********************************** whiteboard **********************************
//********************************** whiteboard **********************************
//********************************** whiteboard **********************************
//********************************** whiteboard **********************************
//********************************** whiteboard **********************************
//********************************** whiteboard **********************************
//********************************** whiteboard **********************************
