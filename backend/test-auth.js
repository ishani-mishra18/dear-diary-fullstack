const axios = require('axios');

const API_URL = 'http://localhost:5000';

async function testAuth() {
    console.log('🔍 Testing Dear Diary Authentication API...\n');
    
    // 1. Test Registration
    console.log('1. Testing Registration:');
    try {
        const registerRes = await axios.post(`${API_URL}/api/auth/register`, {
            username: 'testuser',
            password: 'testpass123',
            email: 'test@example.com'
        });
        console.log('✅ Registration successful:', registerRes.data.message);
    } catch (error) {
        console.log('⚠ Registration error (might be duplicate user):', error.response?.data?.error || error.message);
    }
    
    // 2. Test Login
    console.log('\n2. Testing Login:');
    try {
        const loginRes = await axios.post(`${API_URL}/api/auth/login`, {
            username: 'testuser',
            password: 'testpass123'
        });
        console.log('✅ Login successful');
        console.log('📝 Token received:', loginRes.data.token.substring(0, 20) + '...');
        
        const token = loginRes.data.token;
        
        // 3. Test Protected Route - Get Profile
        console.log('\n3. Testing Protected Route (Profile):');
        const profileRes = await axios.get(`${API_URL}/api/auth/me`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        console.log('✅ Profile access successful');
        console.log('👤 User:', profileRes.data.user);
        
        // 4. Test Diary Creation
        console.log('\n4. Testing Diary Creation:');
        const diaryRes = await axios.post(`${API_URL}/api/diaries`, {
            title: 'My First Diary Entry',
            content: 'Today I learned about JWT authentication!'
        }, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        console.log('✅ Diary created:', diaryRes.data.message);
        console.log('📓 Entry ID:', diaryRes.data.diary.id);
        
        // 5. Test Get All Diaries
        console.log('\n5. Testing Get All Diaries:');
        const diariesRes = await axios.get(`${API_URL}/api/diaries`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        console.log('✅ Retrieved diaries:', diariesRes.data.diaries.length, 'entries');
        
        // 6. Test Without Token (should fail)
        console.log('\n6. Testing Without Token (should fail):');
        try {
            await axios.get(`${API_URL}/api/auth/me`);
        } catch (error) {
            console.log('✅ Correctly blocked (401):', error.response?.data?.error);
        }
        
    } catch (error) {
        console.log('❌ Error:', error.response?.data?.error || error.message);
    }
    
    console.log('\n🎉 Test completed!');
}

testAuth();