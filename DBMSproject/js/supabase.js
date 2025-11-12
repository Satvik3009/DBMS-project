// js/supabase.js - CORRECTED VERSION
console.log('🔧 Initializing Supabase...');

// === REPLACE THESE WITH YOUR ACTUAL CREDENTIALS ===
// Get these from Supabase Dashboard → Settings → API
const SUPABASE_URL = 'https://ernqusmwpwsmgroazjkp.supabase.co'; // ← REPLACE THIS
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVybnF1c213cHdzbWdyb2F6amtwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjI3NTUxMDMsImV4cCI6MjA3ODMzMTEwM30.EezH1XPdQhwNRmjqP3CVHRtGmgc3YjPvQG7exrMNMiM'; // ← REPLACE THIS
// ==================================================

// Validate credentials
function validateCredentials() {
    if (!SUPABASE_URL || SUPABASE_URL.includes('your-project')) {
        console.error('❌ INVALID SUPABASE_URL: Please replace with your actual Supabase URL');
        console.log('💡 Get it from: Supabase Dashboard → Settings → API → URL');
        return false;
    }
    
    if (!SUPABASE_ANON_KEY || SUPABASE_ANON_KEY.includes('your-actual-key')) {
        console.error('❌ INVALID SUPABASE_ANON_KEY: Please replace with your actual anon key');
        console.log('💡 Get it from: Supabase Dashboard → Settings → API → anon public');
        return false;
    }
    
    if (!SUPABASE_URL.startsWith('https://')) {
        console.error('❌ INVALID SUPABASE_URL: Must start with https://');
        return false;
    }
    
    return true;
}

// Initialize Supabase client
function initializeSupabase() {
    if (!validateCredentials()) {
        console.error('🚫 Supabase initialization failed due to invalid credentials');
        return null;
    }
    
    try {
        console.log('🔄 Creating Supabase client...');
        const client = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
        console.log('✅ Supabase client created successfully');
        console.log('📋 URL:', SUPABASE_URL);
        return client;
    } catch (error) {
        console.error('❌ Error creating Supabase client:', error);
        return null;
    }
}

// Initialize and make globally available
window.supabaseClient = initializeSupabase();

// Test connection
async function testConnection() {
    if (!window.supabaseClient) {
        console.error('🚫 Cannot test connection: Supabase client not initialized');
        return;
    }
    
    try {
        console.log('🔄 Testing Supabase connection...');
        const { data, error } = await window.supabaseClient.auth.getSession();
        
        if (error) {
            console.error('❌ Supabase connection test failed:', error);
        } else {
            console.log('✅ Supabase connection successful!');
            console.log('🔐 Session:', data.session ? 'User logged in' : 'No user session');
        }
    } catch (err) {
        console.error('❌ Connection test error:', err);
    }
}

// Run test after short delay
setTimeout(testConnection, 1000);