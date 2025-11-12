// Profile Manager
const profileManager = {
    async init() {
        await this.loadUserProfile();
        this.setupEventListeners();
    },

    async loadUserProfile() {
        const user = await window.authManager.checkAuthState();
        if (!user) {
            window.location.href = 'auth.html';
            return;
        }

        // Load profile data
        const { data: profile, error } = await window.supabaseClient
            .from('profiles')
            .select('*')
            .eq('id', user.id)
            .single();

        if (error) {
            console.error('Error loading profile:', error);
            return;
        }

        this.displayProfile(profile);
        await this.loadUserProjects(user.id);
        await this.loadUserTeams(user.id);
        await this.loadUserApplications(user.id);
    },

    displayProfile(profile) {
        // Update profile display
        const profileDisplay = document.getElementById('profileDisplay');
        if (profileDisplay) {
            profileDisplay.innerHTML = `
                <div class="profile-header">
                    <div class="avatar-large">${profile.fname.charAt(0)}${profile.lname.charAt(0)}</div>
                    <div class="profile-info">
                        <h2>${profile.fname} ${profile.lname}</h2>
                        <p class="profile-email">${profile.user_type} • ${window.supabaseClient.auth.getUser().then(u => u.data.user?.email)}</p>
                        <p class="profile-bio">${profile.bio || 'No bio yet'}</p>
                    </div>
                </div>
                <div class="profile-details">
                    <div class="detail-item">
                        <strong>Role:</strong> ${profile.user_type}
                    </div>
                    ${profile.organization ? `<div class="detail-item"><strong>Organization:</strong> ${profile.organization}</div>` : ''}
                    ${profile.department ? `<div class="detail-item"><strong>Department:</strong> ${profile.department}</div>` : ''}
                    ${profile.designation ? `<div class="detail-item"><strong>Designation:</strong> ${profile.designation}</div>` : ''}
                </div>
            `;
        }

        // Populate edit form
        const editForm = document.getElementById('profileEditForm');
        if (editForm) {
            document.getElementById('editFname').value = profile.fname || '';
            document.getElementById('editLname').value = profile.lname || '';
            document.getElementById('editBio').value = profile.bio || '';
            document.getElementById('editUserType').value = profile.user_type || 'student';
            document.getElementById('editOrganization').value = profile.organization || '';
            document.getElementById('editDepartment').value = profile.department || '';
            document.getElementById('editDesignation').value = profile.designation || '';
            document.getElementById('editGithub').value = profile.github_url || '';
            document.getElementById('editLinkedin').value = profile.linkedin_url || '';
        }
    },

    async loadUserProjects(userId) {
        const { data: projects, error } = await window.supabaseClient
            .from('projects')
            .select('*')
            .eq('owner_id', userId)
            .order('created_at', { ascending: false });

        if (error) {
            console.error('Error loading user projects:', error);
            return;
        }

        this.displayUserProjects(projects);
    },

    displayUserProjects(projects) {
        const container = document.getElementById('userProjects');
        if (!container) return;

        if (projects.length === 0) {
            container.innerHTML = '<p>You haven\'t created any projects yet.</p>';
            return;
        }

        container.innerHTML = projects.map(project => `
            <div class="user-project-item">
                <h4>${project.title}</h4>
                <p>${project.description?.substring(0, 100)}...</p>
                <div class="project-meta">
                    <span class="status ${project.status}">${project.status}</span>
                    <span class="category">${project.category}</span>
                </div>
                <div class="project-actions">
                    <button class="btn btn-small view-project" data-id="${project.id}">View</button>
                    <button class="btn btn-small btn-outline edit-project" data-id="${project.id}">Edit</button>
                </div>
            </div>
        `).join('');
    },

    async loadUserTeams(userId) {
        const { data: teams, error } = await window.supabaseClient
            .from('team_members')
            .select(`
                role,
                teams (*, projects (title))
            `)
            .eq('user_id', userId);

        if (error) {
            console.error('Error loading user teams:', error);
            return;
        }

        this.displayUserTeams(teams);
    },

    displayUserTeams(teams) {
        const container = document.getElementById('userTeams');
        if (!container) return;

        if (teams.length === 0) {
            container.innerHTML = '<p>You are not a member of any teams yet.</p>';
            return;
        }

        container.innerHTML = teams.map(membership => `
            <div class="user-team-item">
                <h4>${membership.teams.team_name}</h4>
                <p>Project: ${membership.teams.projects.title}</p>
                <p>Role: ${membership.role}</p>
                <div class="team-meta">
                    <span class="members">${membership.teams.current_members}/${membership.teams.max_members} members</span>
                </div>
            </div>
        `).join('');
    },

    async loadUserApplications(userId) {
        const { data: applications, error } = await window.supabaseClient
            .from('team_applications')
            .select(`
                *,
                teams (team_name, projects (title))
            `)
            .eq('applicant_id', userId)
            .order('created_at', { ascending: false });

        if (error) {
            console.error('Error loading applications:', error);
            return;
        }

        this.displayUserApplications(applications);
    },

    displayUserApplications(applications) {
        const container = document.getElementById('userApplications');
        if (!container) return;

        if (applications.length === 0) {
            container.innerHTML = '<p>You have no pending applications.</p>';
            return;
        }

        container.innerHTML = applications.map(app => `
            <div class="application-item status-${app.status}">
                <h4>Application to ${app.teams.team_name}</h4>
                <p>Project: ${app.teams.projects.title}</p>
                <p>Your message: "${app.message}"</p>
                <div class="application-meta">
                    <span class="status">Status: ${app.status}</span>
                    <span class="date">Applied: ${new Date(app.created_at).toLocaleDateString()}</span>
                </div>
                ${app.status === 'pending' ? 
                    `<button class="btn btn-small btn-outline withdraw-application" data-id="${app.id}">Withdraw</button>` : 
                    ''
                }
            </div>
        `).join('');
    },

    setupEventListeners() {
        // Edit profile form
        const editForm = document.getElementById('profileEditForm');
        if (editForm) {
            editForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                await this.updateProfile();
            });
        }

        // Tab switching in profile
        const tabBtns = document.querySelectorAll('.profile-tab');
        tabBtns.forEach(btn => {
            btn.addEventListener('click', (e) => {
                const tab = e.target.dataset.tab;
                this.switchProfileTab(tab);
            });
        });

        // Withdraw application
        document.addEventListener('click', async (e) => {
            if (e.target.classList.contains('withdraw-application')) {
                const applicationId = e.target.dataset.id;
                await this.withdrawApplication(applicationId);
            }
        });
    },

    async updateProfile() {
        const user = await window.authManager.checkAuthState();
        if (!user) return;

        const updates = {
            fname: document.getElementById('editFname').value,
            lname: document.getElementById('editLname').value,
            bio: document.getElementById('editBio').value,
            user_type: document.getElementById('editUserType').value,
            organization: document.getElementById('editOrganization').value,
            department: document.getElementById('editDepartment').value,
            designation: document.getElementById('editDesignation').value,
            github_url: document.getElementById('editGithub').value,
            linkedin_url: document.getElementById('editLinkedin').value,
            updated_at: new Date().toISOString()
        };

        const { error } = await window.supabaseClient
            .from('profiles')
            .update(updates)
            .eq('id', user.id);

        if (error) {
            console.error('Error updating profile:', error);
            alert('Error updating profile: ' + error.message);
            return;
        }

        alert('Profile updated successfully!');
        this.loadUserProfile(); // Reload profile data
    },

    switchProfileTab(tab) {
        // Update active tab
        document.querySelectorAll('.profile-tab').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.tab === tab);
        });

        // Show/hide tab content
        document.querySelectorAll('.tab-content').forEach(content => {
            content.classList.toggle('active', content.id === `${tab}Tab`);
        });
    },

    async withdrawApplication(applicationId) {
        if (!confirm('Are you sure you want to withdraw this application?')) return;

        const { error } = await window.supabaseClient
            .from('team_applications')
            .update({ status: 'withdrawn' })
            .eq('id', applicationId);

        if (error) {
            console.error('Error withdrawing application:', error);
            alert('Error withdrawing application: ' + error.message);
            return;
        }

        alert('Application withdrawn successfully');
        this.loadUserProfile(); // Reload to show updated applications
    }
};

// Initialize profile manager
document.addEventListener('DOMContentLoaded', function() {
    if (document.getElementById('profileDisplay')) {
        profileManager.init();
    }
});