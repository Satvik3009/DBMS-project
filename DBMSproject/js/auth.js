// js/auth.js - COMPLETE FIXED VERSION
console.log('🔧 Loading auth manager...');

// Authentication Manager
const authManager = {
    // Initialize auth system
    async init() {
        console.log('🔄 Initializing auth manager...');
        
        // Wait for Supabase to be ready
        if (!window.supabaseClient) {
            console.error('❌ Supabase client not available. Waiting...');
            setTimeout(() => this.init(), 1000);
            return;
        }
        
        try {
            await this.setupEventListeners();
            await this.checkAuthState();
            await this.updateNavigation();
            console.log('✅ Auth manager initialized successfully');
        } catch (error) {
            console.error('❌ Auth manager init failed:', error);
        }
    },

    // Check if Supabase is available
    isSupabaseReady() {
        if (!window.supabaseClient) {
            console.error('🚫 Supabase client not initialized');
            return false;
        }
        return true;
    },

    // Check current auth state - FIXED VERSION
    async checkAuthState() {
        if (!this.isSupabaseReady()) {
            console.log('⏳ Supabase not ready, skipping auth check');
            return null;
        }

        try {
            const { data: { user }, error } = await window.supabaseClient.auth.getUser();
            
            // "Auth session missing" is normal when no user is logged in
            if (error) {
                if (error.message.includes('Auth session missing') || error.name === 'AuthSessionMissingError') {
                    console.log('🔐 No active user session (this is normal)');
                    return null;
                }
                throw error;
            }
            
            console.log('🔐 Auth state:', user ? `User: ${user.email}` : 'No user');
            return user;
        } catch (error) {
            if (!error.message.includes('Auth session missing') && error.name !== 'AuthSessionMissingError') {
                console.error('❌ Error checking auth state:', error);
            }
            return null;
        }
    },

    // Setup event listeners
    setupEventListeners() {
        console.log('🔄 Setting up event listeners...');
        
        // Tab switching
        const tabBtns = document.querySelectorAll('.tab-btn');
        tabBtns.forEach(btn => {
            btn.addEventListener('click', (e) => {
                const tab = e.target.dataset.tab;
                this.switchTab(tab);
            });
        });

        // Form submissions
        const signinForm = document.getElementById('signinForm');
        const signupForm = document.getElementById('signupForm');

        console.log('🔍 Signin form found:', !!signinForm);
        console.log('🔍 Signup form found:', !!signupForm);

        if (signinForm) {
            console.log('✅ Setting up signin form listener');
            signinForm.addEventListener('submit', (e) => {
                e.preventDefault();
                console.log('🖱️ Signin form submitted');
                this.handleSignIn();
            });
        }

        if (signupForm) {
            console.log('✅ Setting up signup form listener');
            signupForm.addEventListener('submit', (e) => {
                e.preventDefault();
                console.log('🖱️ Signup form submitted');
                this.handleSignUp();
            });
        }

        // Mobile menu toggle
        const navToggle = document.getElementById('navToggle');
        const navMenu = document.getElementById('navMenu');
        
        if (navToggle && navMenu) {
            navToggle.addEventListener('click', () => {
                navMenu.classList.toggle('active');
            });
        }

        console.log('✅ Event listeners setup complete');
    },

    // Switch between tabs
    switchTab(tab) {
        console.log('🔄 Switching to tab:', tab);
        
        // Update tab buttons
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.classList.remove('active');
            if (btn.dataset.tab === tab) {
                btn.classList.add('active');
            }
        });

        // Update forms
        document.querySelectorAll('.auth-form').forEach(form => {
            form.classList.remove('active');
            if (form.id === `${tab}Form`) {
                form.classList.add('active');
            }
        });
        
        console.log('✅ Tab switched to:', tab);
    },

    // Handle user sign in
    async handleSignIn() {
        console.log('🔄 Handling sign in...');
        
        if (!this.isSupabaseReady()) {
            this.showMessage(document.getElementById('signinMessage'), 'System not ready. Please refresh.', 'error');
            return;
        }

        const email = document.getElementById('signinEmail').value;
        const password = document.getElementById('signinPassword').value;
        const messageEl = document.getElementById('signinMessage');

        if (!email || !password) {
            this.showMessage(messageEl, 'Please fill in all fields', 'error');
            return;
        }

        try {
            console.log('📧 Attempting sign in for:', email);
            const { data, error } = await window.supabaseClient.auth.signInWithPassword({
                email,
                password
            });

            if (error) throw error;

            console.log('✅ Sign in successful:', data.user.email);
            this.showMessage(messageEl, 'Successfully signed in!', 'success');
            
            setTimeout(() => {
                window.location.href = 'profile.html';
            }, 1000);

        } catch (error) {
            console.error('❌ Sign in failed:', error);
            this.showMessage(messageEl, error.message, 'error');
        }
    },

    // Handle user sign up
    async handleSignUp() {
        console.log('🔄 handleSignUp method called!');
        
        // Get form values
        const email = document.getElementById('signupEmail').value;
        const password = document.getElementById('signupPassword').value;
        const fname = document.getElementById('signupFname').value;
        const lname = document.getElementById('signupLname').value;
        const userType = document.getElementById('userType').value;
        const messageEl = document.getElementById('signupMessage');
        
        console.log('📝 Form values:', { email, fname, lname, userType, passwordLength: password.length });
        
        // Validation
        if (!email || !password || !fname || !lname || !userType) {
            console.log('❌ Validation failed: Missing fields');
            this.showMessage(messageEl, 'Please fill in all fields', 'error');
            return;
        }

        if (password.length < 6) {
            console.log('❌ Validation failed: Password too short');
            this.showMessage(messageEl, 'Password must be at least 6 characters', 'error');
            return;
        }

        // Check Supabase connection
        if (!this.isSupabaseReady()) {
            console.log('❌ Supabase not ready');
            this.showMessage(messageEl, 'System not ready. Please refresh.', 'error');
            return;
        }

        try {
            console.log('📝 Attempting to create account...');
            
            const { data: authData, error: authError } = await window.supabaseClient.auth.signUp({
                email: email,
                password: password,
                options: {
                    data: {
                        fname: fname,
                        lname: lname,
                        user_type: userType
                    }
                }
            });

            console.log('🔍 SignUp response:', { authData, authError });

            if (authError) {
                console.error('❌ SignUp error:', authError);
                throw authError;
            }

            console.log('✅ Account created successfully:', authData.user?.email);
            
            this.showMessage(messageEl, 'Account created successfully! Please check your email for verification.', 'success');
            
            // Clear form
            document.getElementById('signupForm').reset();
            
            // Optional: Auto-switch to signin after success
            setTimeout(() => {
                this.switchTab('signin');
            }, 3000);

        } catch (error) {
            console.error('❌ Sign up failed:', error);
            this.showMessage(messageEl, error.message, 'error');
        }
    },

    // Update navigation based on auth state
    async updateNavigation() {
        if (!this.isSupabaseReady()) {
            console.log('⏳ Supabase not ready, skipping navigation update');
            return;
        }

        const user = await this.checkAuthState();
        const navAuth = document.getElementById('navAuth');
        
        if (!navAuth) {
            console.log('❌ navAuth element not found');
            return;
        }

        if (user) {
            const displayName = user.user_metadata?.fname || user.email;
            navAuth.innerHTML = `
                <div class="user-info">
                    <div class="avatar">${displayName.charAt(0).toUpperCase()}</div>
                    <span>${displayName}</span>
                </div>
                <a href="profile.html" class="btn btn-small">Profile</a>
                <button onclick="authManager.handleSignOut()" class="btn btn-small btn-outline">Sign Out</button>
            `;
            console.log('✅ Navigation updated: User logged in');
        } else {
            navAuth.innerHTML = `
                <a href="auth.html?action=signin" class="btn btn-small btn-outline">Sign In</a>
                <a href="auth.html?action=signup" class="btn btn-small btn-primary">Sign Up</a>
            `;
            console.log('✅ Navigation updated: User not logged in');
        }
    },

    // Handle user sign out
    async handleSignOut() {
        if (!this.isSupabaseReady()) {
            alert('System not ready. Please refresh and try again.');
            return;
        }

        try {
            const { error } = await window.supabaseClient.auth.signOut();
            if (error) throw error;
            
            console.log('✅ Signed out successfully');
            window.location.href = 'index.html';
        } catch (error) {
            console.error('❌ Sign out error:', error);
            alert('Error signing out: ' + error.message);
        }
    },

    // Show message to user
    showMessage(element, message, type) {
        if (!element) {
            console.error('❌ Message element not found');
            return;
        }
        
        element.textContent = message;
        element.className = `message ${type}`;
        
        setTimeout(() => {
            element.textContent = '';
            element.className = 'message';
        }, 5000);
    }
};

// Initialize auth manager when page loads
document.addEventListener('DOMContentLoaded', function() {
    console.log('📄 DOM loaded, starting auth manager...');
    
    // Force tab switch based on URL parameter
    const urlParams = new URLSearchParams(window.location.search);
    const action = urlParams.get('action');
    if (action && document.querySelector('.auth-tabs')) {
        console.log('🔗 URL action detected:', action);
        setTimeout(() => {
            authManager.switchTab(action === 'signup' ? 'signup' : 'signin');
        }, 100);
    }
    
    // Initialize auth manager with proper context
    setTimeout(() => {
        if (authManager && typeof authManager.init === 'function') {
            authManager.init();
        } else {
            console.error('❌ authManager not properly defined');
        }
    }, 500);
});

// Make authManager globally available
window.authManager = authManager;

console.log('✅ Auth manager loaded successfully');