const express = require('express');
const jwt = require('jsonwebtoken');
const cors = require('cors');
const path = require('path');
const app = express();

// ===== MIDDLEWARE =====
app.use(cors());  // Enable CORS for frontend-backend communication
app.use(express.json());  // Parse JSON requests
app.use(express.urlencoded({ extended: true }));  // Parse form data
app.use(express.static(path.join(__dirname)));  // Serve static files

// ===== TEMPORARY STORAGE (In-memory) =====
let users = [];
let diaries = [];

// Add a default test user for easy testing
users.push({
    id: 1,
    username: 'test',
    email: 'test@test.com',
    password: 'test',  // In real app, hash passwords!
    createdAt: new Date()
});

// Helper function to get mood name from emoji
function getMoodName(moodEmoji) {
    const moodMap = {
        '😊': 'Happy',
        '😢': 'Sad',
        '😠': 'Angry',
        '😍': 'Love',
        '🤔': 'Thoughtful',
        '😴': 'Tired',
        '😐': 'Neutral',
        '😎': 'Cool',
        '🤩': 'Excited',
        '🥺': 'Emotional'
    };
    return moodMap[moodEmoji] || 'Neutral';
}

// ===== SERVE FRONTEND =====
// Serve login page (main entry point)
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// Alternative routes for your beautiful diary
app.get('/app', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

app.get('/home', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// Serve diary page directly (optional)
app.get('/diary', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// ===== API ROUTES =====

// 1. REGISTER - Create new user
app.post('/auth/register', (req, res) => {
    console.log('Register request:', req.body);
    
    const { username, email, password } = req.body;
    
    // Validation
    if (!username || !password) {
        return res.status(400).json({ 
            error: 'Username and password are required' 
        });
    }
    
    // Check if username already exists
    if (users.find(u => u.username === username)) {
        return res.status(400).json({ 
            error: 'Username already exists' 
        });
    }
    
    // Create new user
    const newUser = {
        id: users.length + 1,
        username,
        email: email || '',
        password, // NOTE: In production, hash passwords with bcrypt!
        createdAt: new Date()
    };
    
    users.push(newUser);
    console.log('New user created:', { 
        id: newUser.id, 
        username: newUser.username 
    });
    
    // Create JWT token
    const token = jwt.sign(
        { 
            userId: newUser.id, 
            username: newUser.username 
        }, 
        'diary-secret-key-2024', // Secret key
        { expiresIn: '7d' } // Token expires in 7 days
    );
    
    res.json({
        success: true,
        message: 'Registration successful!',
        token,
        user: { 
            id: newUser.id, 
            username: newUser.username, 
            email: newUser.email 
        }
    });
});

// 2. LOGIN - Authenticate user
app.post('/auth/login', (req, res) => {
    console.log('Login attempt:', req.body.username);
    
    const { username, password } = req.body;
    
    // Find user
    const user = users.find(u => 
        u.username === username && u.password === password
    );
    
    if (!user) {
        console.log('Login failed: Invalid credentials');
        return res.status(401).json({ 
            error: 'Invalid username or password' 
        });
    }
    
    // Create JWT token
    const token = jwt.sign(
        { 
            userId: user.id, 
            username: user.username 
        }, 
        'diary-secret-key-2024',
        { expiresIn: '7d' }
    );
    
    console.log('Login successful for:', user.username);
    
    res.json({
        success: true,
        message: 'Login successful!',
        token,
        user: { 
            id: user.id, 
            username: user.username, 
            email: user.email 
        }
    });
});

// 3. GET USER PROFILE - Verify token and return user data
app.get('/auth/me', (req, res) => {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ 
            error: 'No authentication token provided' 
        });
    }
    
    const token = authHeader.split(' ')[1];
    
    try {
        // Verify token
        const decoded = jwt.verify(token, 'diary-secret-key-2024');
        
        // Find user
        const user = users.find(u => u.id === decoded.userId);
        
        if (!user) {
            return res.status(404).json({ 
                error: 'User not found' 
            });
        }
        
        res.json({
            success: true,
            user: { 
                id: user.id, 
                username: user.username, 
                email: user.email 
            }
        });
        
    } catch (error) {
        console.log('Token verification failed:', error.message);
        return res.status(401).json({ 
            error: 'Invalid or expired token' 
        });
    }
});

// 4. CREATE NEW DIARY ENTRY
app.post('/diaries', (req, res) => {
    console.log('Creating diary entry:', req.body);
    
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ 
            error: 'Authentication required' 
        });
    }
    
    const token = authHeader.split(' ')[1];
    
    try {
        // Verify token
        const decoded = jwt.verify(token, 'diary-secret-key-2024');
        
        const { title, content, mood, date } = req.body;
        
        // Validation
        if (!content || content.trim().length < 1) {
            return res.status(400).json({ 
                error: 'Diary content cannot be empty' 
            });
        }
        
        // Create diary entry
        const newDiary = {
            id: diaries.length + 1,
            userId: decoded.userId,
            title: title || `Entry ${new Date().toLocaleDateString()}`,
            content: content.trim(),
            mood: mood || '😊',
            moodName: getMoodName(mood) || 'Happy',
            date: date || new Date().toISOString().split('T')[0],
            createdAt: new Date(),
            updatedAt: new Date()
        };
        
        diaries.push(newDiary);
        console.log('Diary entry created:', { 
            id: newDiary.id, 
            userId: newDiary.userId 
        });
        
        res.json({
            success: true,
            message: 'Diary entry saved successfully!',
            diary: newDiary
        });
        
    } catch (error) {
        console.log('Diary creation failed:', error.message);
        return res.status(401).json({ 
            error: 'Invalid token' 
        });
    }
});

// 5. GET USER'S DIARY ENTRIES
app.get('/diaries', (req, res) => {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ 
            error: 'Authentication required' 
        });
    }
    
    const token = authHeader.split(' ')[1];
    
    try {
        // Verify token
        const decoded = jwt.verify(token, 'diary-secret-key-2024');
        
        // Get user's diaries (sorted by date, newest first)
        const userDiaries = diaries
            .filter(d => d.userId === decoded.userId)
            .sort((a, b) => new Date(b.date) - new Date(a.date));
        
        console.log(`Returning ${userDiaries.length} diaries for user ${decoded.userId}`);
        
        res.json({
            success: true,
            diaries: userDiaries
        });
        
    } catch (error) {
        console.log('Fetch diaries failed:', error.message);
        return res.status(401).json({ 
            error: 'Invalid token' 
        });
    }
});

// 6. DELETE DIARY ENTRY
app.delete('/diaries/:id', (req, res) => {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ 
            error: 'Authentication required' 
        });
    }
    
    const token = authHeader.split(' ')[1];
    const diaryId = parseInt(req.params.id);
    
    try {
        const decoded = jwt.verify(token, 'diary-secret-key-2024');
        
        // Find diary index
        const diaryIndex = diaries.findIndex(d => 
            d.id === diaryId && d.userId === decoded.userId
        );
        
        if (diaryIndex === -1) {
            return res.status(404).json({ 
                error: 'Diary entry not found' 
            });
        }
        
        // Remove diary
        const deletedDiary = diaries.splice(diaryIndex, 1)[0];
        console.log('Diary deleted:', deletedDiary.id);
        
        res.json({
            success: true,
            message: 'Diary entry deleted successfully'
        });
        
    } catch (error) {
        return res.status(401).json({ 
            error: 'Invalid token' 
        });
    }
});

// 7. UPDATE DIARY ENTRY
app.put('/diaries/:id', (req, res) => {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ 
            error: 'Authentication required' 
        });
    }
    
    const token = authHeader.split(' ')[1];
    const diaryId = parseInt(req.params.id);
    const { content, mood, title } = req.body;
    
    try {
        const decoded = jwt.verify(token, 'diary-secret-key-2024');
        
        // Find diary
        const diary = diaries.find(d => 
            d.id === diaryId && d.userId === decoded.userId
        );
        
        if (!diary) {
            return res.status(404).json({ 
                error: 'Diary entry not found' 
            });
        }
        
        // Update diary
        diary.content = content || diary.content;
        diary.mood = mood || diary.mood;
        diary.moodName = getMoodName(mood) || diary.moodName;
        diary.title = title || diary.title;
        diary.updatedAt = new Date();
        
        console.log('Diary updated:', diary.id);
        
        res.json({
            success: true,
            message: 'Diary entry updated successfully',
            diary: diary
        });
        
    } catch (error) {
        return res.status(401).json({ 
            error: 'Invalid token' 
        });
    }
});

// 8. HEALTH CHECK ENDPOINT
app.get('/health', (req, res) => {
    res.json({
        status: 'OK',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        users: users.length,
        diaries: diaries.length
    });
});

// 9. GET ALL USERS (For testing only - remove in production)
app.get('/admin/users', (req, res) => {
    // In production, add admin authentication here
    res.json({
        success: true,
        users: users.map(u => ({
            id: u.id,
            username: u.username,
            email: u.email,
            createdAt: u.createdAt
        }))
    });
});

// 10. GET ALL DIARIES (For testing only - remove in production)
app.get('/admin/diaries', (req, res) => {
    // In production, add admin authentication here
    res.json({
        success: true,
        diaries: diaries
    });
});

// ===== ERROR HANDLING =====

// 404 - Route not found
app.use((req, res, next) => {
    res.status(404).json({
        error: 'Route not found',
        path: req.path,
        method: req.method
    });
});

// Global error handler
app.use((err, req, res, next) => {
    console.error('Server error:', err);
    res.status(500).json({
        error: 'Internal server error',
        message: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong'
    });
});

// ===== START SERVER =====
const PORT = process.env.PORT || 5000;
const HOST = '0.0.0.0';

app.listen(PORT, HOST, () => {
    console.log(`
    📖 Dear Diary Server Started!
    ================================
    🚀 Server running at:
       Local: http://localhost:${PORT}
       Network: http://${HOST}:${PORT}
    
    📚 Available Routes:
       GET  /               - Serve frontend
       POST /auth/register  - Register user
       POST /auth/login     - Login user
       GET  /auth/me        - Get user profile
       POST /diaries        - Create diary
       GET  /diaries        - Get user diaries
       PUT  /diaries/:id    - Update diary
       DELETE /diaries/:id  - Delete diary
       GET  /health         - Health check
    
    👤 Test User: username="test", password="test"
    ================================
    `);
});