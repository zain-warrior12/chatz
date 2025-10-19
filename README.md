# Chatz - Modern Real-Time Chat Application

A beautiful, real-time chat application built with Python Flask and Socket.IO featuring an enhanced modern UI.

## Features

- 💬 Real-time messaging with WebSocket
- 👥 Online users list with live updates
- 🔒 Private messaging (click on any user to chat privately)
- 📸 Image sharing
- 🎥 Video sharing
- 🎬 GIF support
- 😊 Sticker picker with emojis
- 📍 Live location sharing
- ⌨️ Typing indicators
- 🎨 Modern gradient UI design
- 📱 Responsive layout
- ✨ Smooth animations
- 🔔 Join/leave notifications

## Installation

1. Install dependencies:
```
pip install -r requirements.txt
```

## Running the App

```
python app.py
```

Then open your browser to `http://localhost:5000`

## Usage

1. Enter your name on the login screen
2. Start chatting with other users in real-time
3. See who's online in the sidebar
4. Watch typing indicators when others are typing

### Private Messaging
- Click on any user in the sidebar to start a private chat
- Click the back arrow to return to general chat

### Sharing Media
- Click the attachment icon (📎) to open the media menu
- Choose from:
  - **Image**: Upload photos from your device
  - **Video**: Upload videos from your device
  - **GIF**: Paste a GIF URL
  - **Sticker**: Choose from emoji stickers
  - **Location**: Share your current location (requires permission)

## Tech Stack

- Backend: Flask + Flask-SocketIO
- Frontend: HTML5, CSS3, JavaScript
- Real-time: Socket.IO
- Design: Custom CSS with gradients and animations
