from flask import Flask, render_template, request, jsonify, session
from flask_socketio import SocketIO, emit, join_room, leave_room
import secrets
from datetime import datetime
import os
import json
import hashlib
from werkzeug.utils import secure_filename

app = Flask(__name__)
app.config['SECRET_KEY'] = secrets.token_hex(16)
app.config['UPLOAD_FOLDER'] = 'static/uploads'
app.config['MAX_CONTENT_LENGTH'] = 50 * 1024 * 1024  # 50MB max file size
app.config['DATA_FOLDER'] = 'data'
socketio = SocketIO(app, cors_allowed_origins="*", max_http_buffer_size=50 * 1024 * 1024)

# Create folders if they don't exist
os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)
os.makedirs(app.config['DATA_FOLDER'], exist_ok=True)

# Database files
USERS_DB = os.path.join(app.config['DATA_FOLDER'], 'users.json')
MESSAGES_DB = os.path.join(app.config['DATA_FOLDER'], 'messages.json')
PRIVATE_MESSAGES_DB = os.path.join(app.config['DATA_FOLDER'], 'private_messages.json')

# Load or initialize databases
def load_database(filepath, default_value):
    if os.path.exists(filepath):
        try:
            with open(filepath, 'r', encoding='utf-8') as f:
                return json.load(f)
        except:
            return default_value
    return default_value

def save_database(filepath, data):
    with open(filepath, 'w', encoding='utf-8') as f:
        json.dump(data, f, indent=2, ensure_ascii=False)

def hash_password(password):
    return hashlib.sha256(password.encode()).hexdigest()

# Load persistent data
registered_users = load_database(USERS_DB, {})
messages = load_database(MESSAGES_DB, [])
private_messages = load_database(PRIVATE_MESSAGES_DB, {})

# Store active users
users = {}
rooms = {'general': []}

@app.route('/')
def index():
    return render_template('index.html')

@socketio.on('check_username')
def handle_check_username(data):
    username = data['username']
    exists = username in registered_users
    emit('username_check_result', {'exists': exists, 'username': username})

@socketio.on('register_user')
def handle_register_user(data):
    username = data['username']
    password = data['password']
    
    if username in registered_users:
        emit('registration_result', {'success': False, 'message': 'Username already exists'})
    else:
        registered_users[username] = {
            'password': hash_password(password),
            'created_at': datetime.now().isoformat()
        }
        save_database(USERS_DB, registered_users)
        emit('registration_result', {'success': True, 'message': 'Account created successfully'})

@socketio.on('login_user')
def handle_login_user(data):
    username = data['username']
    password = data['password']
    
    if username not in registered_users:
        emit('login_result', {'success': False, 'message': 'Username not found'})
    elif registered_users[username]['password'] != hash_password(password):
        emit('login_result', {'success': False, 'message': 'Incorrect password'})
    else:
        emit('login_result', {'success': True, 'message': 'Login successful'})

@socketio.on('connect')
def handle_connect():
    print(f'Client connected: {request.sid}')

@socketio.on('disconnect')
def handle_disconnect():
    if request.sid in users:
        username = users[request.sid]['username']
        room = users[request.sid]['room']
        del users[request.sid]
        
        emit('user_left', {
            'username': username,
            'timestamp': datetime.now().strftime('%H:%M')
        }, room=room)
        
        emit('update_users', {'users': [u['username'] for u in users.values() if u['room'] == room]}, room=room)

@socketio.on('join')
def handle_join(data):
    username = data['username']
    room = data.get('room', 'general')
    
    users[request.sid] = {'username': username, 'room': room}
    join_room(room)
    
    if room not in rooms:
        rooms[room] = []
    
    emit('user_joined', {
        'username': username,
        'timestamp': datetime.now().strftime('%H:%M')
    }, room=room)
    
    emit('update_users', {'users': [u['username'] for u in users.values() if u['room'] == room]}, room=room)
    
    # Load all messages for this user (both public and their private messages)
    user_messages = [m for m in messages if m.get('room') == room and not m.get('private', False)]
    emit('load_messages', {'messages': user_messages})
    
    # Load all private message conversations for this user
    user_private_msgs = {}
    for key, msgs in private_messages.items():
        if username in key.split('|||'):
            user_private_msgs[key] = msgs
    
    emit('load_all_private_messages', {'conversations': user_private_msgs, 'username': username})

@socketio.on('send_message')
def handle_message(data):
    if request.sid not in users:
        return
    
    username = users[request.sid]['username']
    room = users[request.sid]['room']
    message = data.get('message', '')
    message_type = data.get('type', 'text')
    file_url = data.get('file_url', '')
    location = data.get('location', None)
    to_user = data.get('to_user', None)
    timestamp = datetime.now().strftime('%H:%M')
    
    msg_data = {
        'username': username,
        'message': message,
        'type': message_type,
        'file_url': file_url,
        'location': location,
        'timestamp': timestamp,
        'room': room,
        'private': to_user is not None,
        'to_user': to_user,
        'from_user': username
    }
    
    if to_user:
        # Private message
        target_sid = None
        for sid, user_data in users.items():
            if user_data['username'] == to_user:
                target_sid = sid
                break
        
        if target_sid:
            # Send to recipient
            emit('receive_message', msg_data, room=target_sid)
            # Send to sender (for their own view)
            emit('receive_message', msg_data, room=request.sid)
            
            # Store private message with string key for JSON serialization
            key = '|||'.join(sorted([username, to_user]))
            if key not in private_messages:
                private_messages[key] = []
            private_messages[key].append(msg_data)
            save_database(PRIVATE_MESSAGES_DB, private_messages)
    else:
        # Public message
        messages.append(msg_data)
        save_database(MESSAGES_DB, messages)
        emit('receive_message', msg_data, room=room)

@socketio.on('upload_file')
def handle_file_upload(data):
    if request.sid not in users:
        return
    
    try:
        file_data = data['file']
        filename = secure_filename(data['filename'])
        file_type = data['file_type']
        to_user = data.get('to_user', None)
        
        # Generate unique filename
        timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
        unique_filename = f"{timestamp}_{filename}"
        filepath = os.path.join(app.config['UPLOAD_FOLDER'], unique_filename)
        
        # Save file
        import base64
        file_bytes = base64.b64decode(file_data.split(',')[1])
        with open(filepath, 'wb') as f:
            f.write(file_bytes)
        
        file_url = f"/static/uploads/{unique_filename}"
        
        # Send message with file
        username = users[request.sid]['username']
        room = users[request.sid]['room']
        timestamp = datetime.now().strftime('%H:%M')
        
        msg_data = {
            'username': username,
            'message': '',
            'type': file_type,
            'file_url': file_url,
            'timestamp': timestamp,
            'room': room,
            'private': to_user is not None,
            'to_user': to_user
        }
        
        if to_user:
            target_sid = None
            for sid, user_data in users.items():
                if user_data['username'] == to_user:
                    target_sid = sid
                    break
            
            if target_sid:
                emit('receive_message', msg_data, room=target_sid)
                emit('receive_message', msg_data, room=request.sid)
                
                # Store in database
                key = '|||'.join(sorted([username, to_user]))
                if key not in private_messages:
                    private_messages[key] = []
                private_messages[key].append(msg_data)
                save_database(PRIVATE_MESSAGES_DB, private_messages)
        else:
            messages.append(msg_data)
            save_database(MESSAGES_DB, messages)
            emit('receive_message', msg_data, room=room)
        
        emit('upload_success', {'file_url': file_url})
    except Exception as e:
        emit('upload_error', {'error': str(e)})

@socketio.on('request_private_chat')
def handle_private_chat_request(data):
    target_username = data['username']
    requester = users[request.sid]['username']
    
    # Load previous messages with string key
    key = '|||'.join(sorted([requester, target_username]))
    prev_messages = private_messages.get(key, [])
    
    emit('load_private_messages', {
        'username': target_username,
        'messages': prev_messages
    })

@socketio.on('typing')
def handle_typing(data):
    if request.sid in users:
        username = users[request.sid]['username']
        room = users[request.sid]['room']
        emit('user_typing', {'username': username}, room=room, include_self=False)

@socketio.on('stop_typing')
def handle_stop_typing():
    if request.sid in users:
        room = users[request.sid]['room']
        emit('user_stop_typing', room=room, include_self=False)

if __name__ == '__main__':
    port = int(os.environ.get('PORT', 5000))
    socketio.run(app, debug=False, host='0.0.0.0', port=port)
