// Teams Manager
const teamsManager = {
    async init() {
        await this.loadTeams();
        this.setupEventListeners();
    },

    async loadTeams() {
        const { data: teams, error } = await window.supabaseClient
            .from('teams')
            .select(`
                *,
                projects (title, description, category),
                profiles (fname, lname)
            `)
            .eq('is_public', true)
            .eq('is_active', true)
            .order('created_at', { ascending: false });

        if (error) {
            console.error('Error loading teams:', error);
            return;
        }

        this.displayTeams(teams);
    },

    displayTeams(teams) {
        const container = document.getElementById('teamsContainer');
        if (!container) return;

        if (teams.length === 0) {
            container.innerHTML = `
                <div class="no-teams">
                    <h3>No teams looking for members</h3>
                    <p>Check out projects to create your own team!</p>
                    <a href="projects.html" class="btn btn-primary">Browse Projects</a>
                </div>
            `;
            return;
        }

        container.innerHTML = teams.map(team => `
            <div class="team-card" data-team-id="${team.id}">
                <div class="team-header">
                    <h3>${team.team_name}</h3>
                    <span class="team-members">${team.current_members}/${team.max_members} members</span>
                </div>
                <p class="team-project">Working on: <strong>${team.projects.title}</strong></p>
                <p class="team-description">${team.description || 'No description provided'}</p>
                
                <div class="team-needs">
                    <h4>Looking for:</h4>
                    <div class="team-skills">
                        ${team.looking_for_skills ? team.looking_for_skills.map(skill => 
                            `<span class="skill-tag needed">${skill}</span>`
                        ).join('') : 'No specific skills listed'}
                    </div>
                    <div class="team-roles">
                        ${team.open_roles ? team.open_roles.map(role => 
                            `<span class="role-tag">${role}</span>`
                        ).join('') : ''}
                    </div>
                </div>

                <div class="team-footer">
                    <span class="team-leader">Team Lead: ${team.profiles.fname} ${team.profiles.lname}</span>
                    <button class="btn btn-primary apply-team" data-team-id="${team.id}">Apply to Join</button>
                </div>
            </div>
        `).join('');
    },

    setupEventListeners() {
        document.addEventListener('click', async (e) => {
            if (e.target.classList.contains('apply-team')) {
                const teamId = e.target.dataset.teamId;
                await this.applyToTeam(teamId);
            }
        });

        // Filter functionality
        const filterInput = document.getElementById('teamFilter');
        if (filterInput) {
            filterInput.addEventListener('input', this.debounce(() => {
                this.filterTeams(filterInput.value);
            }, 300));
        }
    },

    async applyToTeam(teamId) {
        const user = await window.authManager.checkAuthState();
        if (!user) {
            alert('Please sign in to apply to teams');
            window.location.href = 'auth.html';
            return;
        }

        // Check if already applied
        const { data: existingApplication, error: checkError } = await window.supabaseClient
            .from('team_applications')
            .select('id')
            .eq('team_id', teamId)
            .eq('applicant_id', user.id)
            .single();

        if (existingApplication) {
            alert('You have already applied to this team');
            return;
        }

        const message = prompt('Why do you want to join this team? What skills can you bring?');
        if (!message) return;

        const { error } = await window.supabaseClient
            .from('team_applications')
            .insert([
                {
                    team_id: teamId,
                    applicant_id: user.id,
                    message: message,
                    status: 'pending'
                }
            ]);

        if (error) {
            console.error('Error applying to team:', error);
            alert('Error applying to team: ' + error.message);
            return;
        }

        alert('Application submitted successfully! The team leader will review your application.');
    },

    async filterTeams(query) {
        if (!query.trim()) {
            this.loadTeams();
            return;
        }

        const { data: teams, error } = await window.supabaseClient
            .from('teams')
            .select(`
                *,
                projects (title, description, category),
                profiles (fname, lname)
            `)
            .textSearch('team_name', query)
            .or(`description.ilike.%${query}%,projects.title.ilike.%${query}%`);

        if (error) {
            console.error('Error filtering teams:', error);
            return;
        }

        this.displayTeams(teams);
    },

    debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    }
};

// Initialize teams manager
document.addEventListener('DOMContentLoaded', function() {
    if (document.getElementById('teamsContainer')) {
        teamsManager.init();
    }
});