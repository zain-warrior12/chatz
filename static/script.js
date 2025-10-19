const socket = io();

let username = '';
let typingTimer;
let currentPrivateChat = null;
let unreadMessages = {}; 
let lastMessages = {}; 
let isNewUser = false;

// DOM Elements
const loginScreen = document.getElementById('login-screen');
const chatScreen = document.getElementById('chat-screen');
const usernameInput = document.getElementById('username-input');
const passwordInput = document.getElementById('password-input');
const checkUsernameBtn = document.getElementById('check-username-btn');
const submitAuthBtn = document.getElementById('submit-auth-btn');
const loginSubtitle = document.getElementById('login-subtitle');
const loginError = document.getElementById('login-error');
const logoutBtn = document.getElementById('logout-btn');
const messageInput = document.getElementById('message-input');
const sendBtn = document.getElementById('send-btn');
const messagesContainer = document.getElementById('messages-container');
const usersList = document.getElementById('users-list');
const userCount = document.getElementById('user-count');
const typingIndicator = document.getElementById('typing-indicator');
const attachmentBtn = document.getElementById('attachment-btn');
const attachmentMenu = document.getElementById('attachment-menu');
const fileInput = document.getElementById('file-input');
const chatTitle = document.getElementById('chat-title');
const backToGeneralBtn = document.getElementById('back-to-general');
const stickerModal = document.getElementById('sticker-modal');
const gifModal = document.getElementById('gif-modal');
const gifSearch = document.getElementById('gif-search');
const gifGrid = document.getElementById('gif-grid');
const stickerGrid = document.getElementById('sticker-grid');

// Authentication
checkUsernameBtn.addEventListener('click', checkUsername);
usernameInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') checkUsername();
});

submitAuthBtn.addEventListener('click', submitAuth);
passwordInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') submitAuth();
});

function checkUsername() {
    const name = usernameInput.value.trim();
    if (!name) {
        showError('Please enter a username');
        return;
    }
    if (name.length < 3) {
        showError('Username must be at least 3 characters');
        return;
    }
    socket.emit('check_username', { username: name });
}

function submitAuth() {
    const name = usernameInput.value.trim();
    const password = passwordInput.value.trim();
    if (!password) {
        showError('Please enter a password');
        return;
    }
    if (password.length < 4) {
        showError('Password must be at least 4 characters');
        return;
    }
    if (isNewUser) {
        socket.emit('register_user', { username: name, password: password });
    } else {
        socket.emit('login_user', { username: name, password: password });
    }
}

function showError(message) {
    loginError.textContent = message;
    loginError.style.display = 'block';
    setTimeout(() => {
        loginError.style.display = 'none';
    }, 3000);
}

function joinChat() {
    username = usernameInput.value.trim();
    socket.emit('join', { username, room: 'general' });
    loginScreen.style.display = 'none';
    chatScreen.style.display = 'flex';
    messageInput.focus();
}

logoutBtn.addEventListener('click', () => {
    location.reload();
});

sendBtn.addEventListener('click', sendMessage);
messageInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
    }
});

function sendMessage() {
    const message = messageInput.value.trim();
    if (message) {
        socket.emit('send_message', { 
            message,
            type: 'text',
            to_user: currentPrivateChat
        });
        if (currentPrivateChat) {
            const preview = message.substring(0, 30) + (message.length > 30 ? '...' : '');
            lastMessages[currentPrivateChat] = `You: ${preview}`;
            updateUsersList(Object.keys(unreadMessages));
        }
        messageInput.value = '';
        messageInput.style.height = 'auto';
        socket.emit('stop_typing');
    }
}

attachmentBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    attachmentMenu.style.display = attachmentMenu.style.display === 'none' ? 'flex' : 'none';
});

document.addEventListener('click', () => {
    attachmentMenu.style.display = 'none';
});

document.querySelectorAll('.attachment-option').forEach(btn => {
    btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const type = btn.dataset.type;
        if (type === 'image' || type === 'video') {
            fileInput.accept = type === 'image' ? 'image/*' : 'video/*';
            fileInput.dataset.type = type;
            fileInput.click();
        } else if (type === 'gif') {
            showGifPicker();
        } else if (type === 'sticker') {
            showStickerPicker();
        } else if (type === 'location') {
            shareLocation();
        }
        attachmentMenu.style.display = 'none';
    });
});

fileInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = (event) => {
            socket.emit('upload_file', {
                file: event.target.result,
                filename: file.name,
                file_type: fileInput.dataset.type,
                to_user: currentPrivateChat
            });
        };
        reader.readAsDataURL(file);
    }
    fileInput.value = '';
});

function startPrivateChat(targetUsername) {
    if (targetUsername === username) return;
    currentPrivateChat = targetUsername;
    chatTitle.textContent = `Chat with ${targetUsername}`;
    backToGeneralBtn.style.display = 'block';
    messagesContainer.innerHTML = '';
    unreadMessages[targetUsername] = 0;
    updateUsersList(Object.keys(unreadMessages));
    socket.emit('request_private_chat', { username: targetUsername });
}

backToGeneralBtn.addEventListener('click', () => {
    currentPrivateChat = null;
    chatTitle.textContent = 'General Chat';
    backToGeneralBtn.style.display = 'none';
    messagesContainer.innerHTML = '';
    socket.emit('join', { username, room: 'general' });
});

function shareLocation() {
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition((position) => {
            socket.emit('send_message', {
                message: 'Shared location',
                type: 'location',
                location: { lat: position.coords.latitude, lng: position.coords.longitude },
                to_user: currentPrivateChat
            });
        }, (error) => {
            alert('Unable to get location: ' + error.message);
        });
    } else {
        alert('Geolocation is not supported by your browser');
    }
}

function showStickerPicker() {
    const stickers = ['😀', '😂', '😍', '🥰', '😎', '🤔', '😴', '🤗', '🎉', '🎊', '❤️', '💯', '🔥', '⭐', '✨', '🎈', '🎁', '🍕', '🍔', '🍰', '☕', '🌈', '🌟', '💪', '👍', '👏', '🙌', '🤝', '✌️', '🤘'];
    stickerGrid.innerHTML = '';
    stickers.forEach(sticker => {
        const stickerBtn = document.createElement('button');
        stickerBtn.className = 'sticker-item';
        stickerBtn.textContent = sticker;
        stickerBtn.addEventListener('click', () => {
            socket.emit('send_message', { message: sticker, type: 'sticker', to_user: currentPrivateChat });
            stickerModal.style.display = 'none';
        });
        stickerGrid.appendChild(stickerBtn);
    });
    stickerModal.style.display = 'flex';
}

function showGifPicker() {
    gifModal.style.display = 'flex';
    gifGrid.innerHTML = '<p style="padding: 20px; text-align: center; color: #666;">Enter a GIF URL and press Enter</p>';
}

gifSearch.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        const gifUrl = gifSearch.value.trim();
        if (gifUrl) {
            socket.emit('send_message', { message: '', type: 'gif', file_url: gifUrl, to_user: currentPrivateChat });
            gifModal.style.display = 'none';
            gifSearch.value = '';
        }
    }
});

document.querySelectorAll('.close-modal').forEach(btn => {
    btn.addEventListener('click', () => {
        stickerModal.style.display = 'none';
        gifModal.style.display = 'none';
    });
});

window.addEventListener('click', (e) => {
    if (e.target === stickerModal) stickerModal.style.display = 'none';
    if (e.target === gifModal) gifModal.style.display = 'none';
});

messageInput.addEventListener('input', () => {
    messageInput.style.height = 'auto';
    messageInput.style.height = messageInput.scrollHeight + 'px';
    socket.emit('typing');
    clearTimeout(typingTimer);
    typingTimer = setTimeout(() => {
        socket.emit('stop_typing');
    }, 1000);
});

socket.on('username_check_result', (data) => {
    if (data.exists) {
        isNewUser = false;
        loginSubtitle.textContent = 'Welcome back! Enter your password';
        passwordInput.placeholder = 'Enter your password';
        passwordInput.style.display = 'block';
        checkUsernameBtn.style.display = 'none';
        submitAuthBtn.style.display = 'block';
        submitAuthBtn.textContent = 'Login';
        usernameInput.disabled = true;
        passwordInput.focus();
    } else {
        isNewUser = true;
        loginSubtitle.textContent = 'New user! Create a password';
        passwordInput.placeholder = 'Create a password (min 4 characters)';
        passwordInput.style.display = 'block';
        checkUsernameBtn.style.display = 'none';
        submitAuthBtn.style.display = 'block';
        submitAuthBtn.textContent = 'Create Account';
        usernameInput.disabled = true;
        passwordInput.focus();
    }
});

socket.on('registration_result', (data) => {
    if (data.success) {
        joinChat();
    } else {
        showError(data.message);
    }
});

socket.on('login_result', (data) => {
    if (data.success) {
        joinChat();
    } else {
        showError(data.message);
        passwordInput.value = '';
        passwordInput.focus();
    }
});

socket.on('user_joined', (data) => {
    if (data.username !== username) {
        addSystemMessage(`${data.username} joined the chat`);
    }
});

socket.on('user_left', (data) => {
    addSystemMessage(`${data.username} left the chat`);
});

socket.on('receive_message', (data) => {
    addMessage(data);
    if (data.private && data.username !== username) {
        const sender = data.username;
        let preview = '';
        if (data.type === 'text') {
            preview = data.message.substring(0, 30) + (data.message.length > 30 ? '...' : '');
        } else if (data.type === 'image') {
            preview = '📷 Image';
        } else if (data.type === 'video') {
            preview = '🎥 Video';
        } else if (data.type === 'gif') {
            preview = '🎬 GIF';
        } else if (data.type === 'sticker') {
            preview = data.message + ' Sticker';
        } else if (data.type === 'location') {
            preview = '📍 Location';
        }
        lastMessages[sender] = preview;
        if (currentPrivateChat !== sender) {
            unreadMessages[sender] = (unreadMessages[sender] || 0) + 1;
        }
        updateUsersList(Object.keys(unreadMessages).concat([sender]));
    }
});

socket.on('load_messages', (data) => {
    data.messages.forEach(msg => {
        if (!msg.private) addMessage(msg);
    });
});

socket.on('load_private_messages', (data) => {
    data.messages.forEach(msg => addMessage(msg));
});

socket.on('load_all_private_messages', (data) => {
    const conversations = data.conversations;
    const currentUsername = data.username;
    for (const key in conversations) {
        const msgs = conversations[key];
        const users = key.split('|||');
        const otherUser = users[0] === currentUsername ? users[1] : users[0];
        if (msgs.length > 0) {
            const lastMsg = msgs[msgs.length - 1];
            let preview = '';
            if (lastMsg.type === 'text') {
                const msgText = lastMsg.message.substring(0, 30) + (lastMsg.message.length > 30 ? '...' : '');
                preview = lastMsg.username === currentUsername ? `You: ${msgText}` : msgText;
            } else if (lastMsg.type === 'image') {
                preview = lastMsg.username === currentUsername ? 'You: 📷 Image' : '📷 Image';
            } else if (lastMsg.type === 'video') {
                preview = lastMsg.username === currentUsername ? 'You: 🎥 Video' : '🎥 Video';
            } else if (lastMsg.type === 'gif') {
                preview = lastMsg.username === currentUsername ? 'You: 🎬 GIF' : '🎬 GIF';
            } else if (lastMsg.type === 'sticker') {
                preview = lastMsg.username === currentUsername ? `You: ${lastMsg.message}` : lastMsg.message;
            } else if (lastMsg.type === 'location') {
                preview = lastMsg.username === currentUsername ? 'You: 📍 Location' : '📍 Location';
            }
            lastMessages[otherUser] = preview;
        }
    }
});

socket.on('update_users', (data) => {
    data.users.forEach(user => {
        if (!(user in unreadMessages) && user !== username) {
            unreadMessages[user] = 0;
        }
    });
    updateUsersList(data.users);
});

socket.on('user_typing', (data) => {
    typingIndicator.querySelector('span').textContent = data.username;
    typingIndicator.style.display = 'flex';
});

socket.on('user_stop_typing', () => {
    typingIndicator.style.display = 'none';
});

function addMessage(data) {
    const messageDiv = document.createElement('div');
    messageDiv.className = 'message';
    const initial = data.username.charAt(0).toUpperCase();
    let contentHtml = '';
    if (data.type === 'text') {
        contentHtml = `<div class="message-content">${escapeHtml(data.message)}</div>`;
    } else if (data.type === 'image') {
        contentHtml = `<div class="message-content"><img src="${data.file_url}" class="message-image" alt="Image"></div>`;
    } else if (data.type === 'video') {
        contentHtml = `<div class="message-content"><video src="${data.file_url}" class="message-video" controls></video></div>`;
    } else if (data.type === 'gif') {
        contentHtml = `<div class="message-content"><img src="${data.file_url}" class="message-gif" alt="GIF"></div>`;
    } else if (data.type === 'sticker') {
        contentHtml = `<div class="message-content message-sticker">${data.message}</div>`;
    } else if (data.type === 'location') {
        const mapUrl = `https://www.openstreetmap.org/?mlat=${data.location.lat}&mlon=${data.location.lng}#map=15/${data.location.lat}/${data.location.lng}`;
        contentHtml = `<div class="message-content message-location"><svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/></svg><a href="${mapUrl}" target="_blank">View Location on Map</a></div>`;
    }
    messageDiv.innerHTML = `<div class="message-header"><div class="message-avatar">${initial}</div><span class="message-username">${data.username}</span><span class="message-time">${data.timestamp}</span></div>${contentHtml}`;
    messagesContainer.appendChild(messageDiv);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

function addSystemMessage(text) {
    const messageDiv = document.createElement('div');
    messageDiv.className = 'system-message';
    messageDiv.textContent = text;
    messagesContainer.appendChild(messageDiv);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

function updateUsersList(users) {
    usersList.innerHTML = '';
    userCount.textContent = users.length;
    users.forEach(user => {
        const userDiv = document.createElement('div');
        userDiv.className = 'user-item';
        const initial = user.charAt(0).toUpperCase();
        const isCurrentUser = user === username;
        const displayName = isCurrentUser ? `${user} (You)` : user;
        const unreadCount = unreadMessages[user] || 0;
        const lastMsg = lastMessages[user] || '';
        const unreadBadge = unreadCount > 0 ? `<span class="unread-badge">${unreadCount}</span>` : '';
        const lastMsgPreview = lastMsg ? `<div class="last-message">${escapeHtml(lastMsg)}</div>` : '';
        userDiv.innerHTML = `<div class="user-avatar">${initial}${unreadBadge}</div><div class="user-info"><span class="user-name">${displayName}</span>${lastMsgPreview}</div>`;
        if (!isCurrentUser) {
            userDiv.style.cursor = 'pointer';
            userDiv.addEventListener('click', () => startPrivateChat(user));
            if (currentPrivateChat === user) {
                userDiv.classList.add('active');
            }
        } else {
            userDiv.classList.add('current-user');
        }
        usersList.appendChild(userDiv);
    });
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}
