# Chatz Authentication & Persistent Chat Guide

## 🔐 New Features

### 1. **Password System**
- First-time users create a username and password
- Returning users login with their password
- Passwords are hashed with SHA-256 for security
- Minimum 3 characters for username
- Minimum 4 characters for password

### 2. **Persistent Chat History**
- All messages are saved to JSON database files
- Private messages are preserved between sessions
- Public messages in general chat are saved
- Login with your username to see all your old chats

### 3. **"You" Label**
- Only you can see "(You)" next to your name
- Other users see your username without the label
- Makes it clear which account you're using

## 📁 Database Files

The app creates a `data/` folder with:
- `users.json` - Registered usernames and hashed passwords
- `messages.json` - All public chat messages
- `private_messages.json` - All private conversations

## 🚀 How to Use

### First Time User:
1. Enter a username (min 3 characters)
2. Click "Continue"
3. System detects you're new
4. Create a password (min 4 characters)
5. Click "Create Account"
6. Start chatting!

### Returning User:
1. Enter your username
2. Click "Continue"
3. System recognizes you
4. Enter your password
5. Click "Login"
6. All your old chats load automatically!

## 💬 Chat History Features

### What Gets Saved:
- ✅ All private messages with timestamps
- ✅ All public messages in general chat
- ✅ Images, videos, GIFs, stickers, locations
- ✅ Last message previews
- ✅ Message types and metadata

### What Gets Restored:
- When you login, you'll see:
  - Last message preview for each user you chatted with
  - Full chat history when you open a private chat
  - All public messages in general chat

### Privacy:
- Private messages are only visible to you and the recipient
- "(You)" label is client-side only - others don't see it
- Each user only loads their own private conversations

## 🔒 Security Notes

- Passwords are hashed (not stored in plain text)
- Each user can only access their own private messages
- Database files are stored locally on the server
- For production, consider using a real database (PostgreSQL, MongoDB)

## 📝 Example Flow

```
User "Alice" (First Time):
1. Enters "Alice" → Click Continue
2. Sees "New user! Create a password"
3. Creates password "alice123"
4. Joins chat
5. Chats with Bob privately
6. Logs out

User "Alice" (Returns):
1. Enters "Alice" → Click Continue
2. Sees "Welcome back! Enter your password"
3. Enters "alice123"
4. Logs in
5. Sees last message from Bob in sidebar
6. Opens chat with Bob - all history is there!
```

## 🎯 Tips

- Remember your password - there's no recovery yet
- Your chat history persists even if server restarts
- Private chats are organized by username pairs
- Last message shows who sent it ("You:" or their message)

Enjoy your persistent, secure chat experience! 🎉
