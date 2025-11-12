// Projects Manager
const projectsManager = {
    async init() {
        await this.loadProjects();
        this.setupEventListeners();
    },

    async loadProjects() {
        const { data: projects, error } = await window.supabaseClient
            .from('projects')
            .select(`
                *,
                profiles (fname, lname)
            `)
            .eq('is_public', true)
            .order('created_at', { ascending: false });

        if (error) {
            console.error('Error loading projects:', error);
            return;
        }

        this.displayProjects(projects);
    },

    displayProjects(projects) {
        const container = document.getElementById('projectsContainer');
        if (!container) return;

        if (projects.length === 0) {
            container.innerHTML = `
                <div class="no-projects">
                    <h3>No projects found</h3>
                    <p>Be the first to create a project!</p>
                    <a href="profile.html" class="btn btn-primary">Go to Profile</a>
                </div>
            `;
            return;
        }

        container.innerHTML = projects.map(project => `
            <div class="project-card" data-project-id="${project.id}">
                <div class="project-header">
                    <h3>${this.escapeHtml(project.title)}</h3>
                    <span class="project-status ${project.status}">${project.status}</span>
                </div>
                <p class="project-description">${this.escapeHtml(project.description || 'No description provided')}</p>
                <div class="project-meta">
                    <span class="project-category">${this.escapeHtml(project.category)}</span>
                    <span class="project-difficulty ${project.difficulty}">${project.difficulty}</span>
                </div>
                <div class="project-skills">
                    ${project.required_skills ? project.required_skills.map(skill => 
                        `<span class="skill-tag">${this.escapeHtml(skill)}</span>`
                    ).join('') : ''}
                </div>
                <div class="project-footer">
                    <span class="project-owner">By ${this.escapeHtml(project.profiles.fname)} ${this.escapeHtml(project.profiles.lname)}</span>
                    <div class="project-actions">
                        <button class="btn btn-small btn-outline view-project" data-id="${project.id}">View Details</button>
                        <button class="btn btn-small btn-primary join-project" data-id="${project.id}">Join Project</button>
                    </div>
                </div>
            </div>
        `).join('');
    },

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    },

    setupEventListeners() {
        document.addEventListener('click', async (e) => {
            if (e.target.classList.contains('view-project')) {
                const projectId = e.target.dataset.id;
                this.viewProjectDetails(projectId);
            }
            
            if (e.target.classList.contains('join-project')) {
                const projectId = e.target.dataset.id;
                await this.joinProject(projectId);
            }
        });

        // Search functionality
        const searchInput = document.getElementById('projectSearch');
        if (searchInput) {
            searchInput.addEventListener('input', this.debounce(() => {
                this.searchProjects(searchInput.value);
            }, 300));
        }

        // Filter functionality
        const categoryFilter = document.getElementById('categoryFilter');
        const difficultyFilter = document.getElementById('difficultyFilter');
        
        if (categoryFilter) {
            categoryFilter.addEventListener('change', () => this.filterProjects());
        }
        
        if (difficultyFilter) {
            difficultyFilter.addEventListener('change', () => this.filterProjects());
        }
    },

    async viewProjectDetails(projectId) {
        const { data: project, error } = await window.supabaseClient
            .from('projects')
            .select(`
                *,
                profiles (fname, lname, user_type),
                teams (*)
            `)
            .eq('id', projectId)
            .single();

        if (error) {
            console.error('Error fetching project:', error);
            alert('Error loading project details. Please try again.');
            return;
        }

        this.showProjectModal(project);
    },

    showProjectModal(project) {
        const modal = document.createElement('div');
        modal.className = 'modal';
        modal.innerHTML = `
            <div class="modal-content">
                <div class="modal-header">
                    <h2>${this.escapeHtml(project.title)}</h2>
                    <button class="modal-close">&times;</button>
                </div>
                <div class="modal-body">
                    <p><strong>Description:</strong> ${this.escapeHtml(project.description)}</p>
                    <p><strong>Category:</strong> ${this.escapeHtml(project.category)}</p>
                    <p><strong>Difficulty:</strong> <span class="project-difficulty ${project.difficulty}">${project.difficulty}</span></p>
                    <p><strong>Status:</strong> ${project.status}</p>
                    <p><strong>Created by:</strong> ${this.escapeHtml(project.profiles.fname)} ${this.escapeHtml(project.profiles.lname)} (${project.profiles.user_type})</p>
                    
                    <div class="skills-section">
                        <h4>Required Skills:</h4>
                        <div class="project-skills">
                            ${project.required_skills ? project.required_skills.map(skill => 
                                `<span class="skill-tag">${this.escapeHtml(skill)}</span>`
                            ).join('') : 'No specific skills required'}
                        </div>
                    </div>

                    <div class="teams-section">
                        <h4>Teams working on this project:</h4>
                        ${project.teams && project.teams.length > 0 ? 
                            project.teams.map(team => `
                                <div class="team-item">
                                    <h5>${this.escapeHtml(team.team_name)}</h5>
                                    <p>Members: ${team.current_members}/${team.max_members}</p>
                                    ${team.current_members < team.max_members ? 
                                        `<button class="btn btn-small apply-team" data-team-id="${team.id}">Apply to Team</button>` :
                                        `<span class="team-full">Team Full</span>`
                                    }
                                </div>
                            `).join('') : 
                            '<p>No teams yet. Be the first to create one!</p>'
                        }
                    </div>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        // Close modal
        modal.querySelector('.modal-close').addEventListener('click', () => {
            document.body.removeChild(modal);
        });

        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                document.body.removeChild(modal);
            }
        });

        // Handle team applications
        modal.addEventListener('click', async (e) => {
            if (e.target.classList.contains('apply-team')) {
                const teamId = e.target.dataset.teamId;
                await this.applyToTeam(teamId);
            }
        });
    },

    async joinProject(projectId) {
        const user = await window.authManager.checkAuthState();
        if (!user) {
            alert('Please sign in to join projects');
            window.location.href = 'auth.html';
            return;
        }

        // Check if user already has a team for this project
        const { data: existingTeams, error: teamsError } = await window.supabaseClient
            .from('teams')
            .select('id')
            .eq('project_id', projectId)
            .eq('leader_id', user.id);

        if (teamsError) {
            console.error('Error checking teams:', teamsError);
            alert('Error checking existing teams. Please try again.');
            return;
        }

        if (existingTeams && existingTeams.length > 0) {
            alert('You already have a team for this project');
            return;
        }

        // Check if user is already a member of another team
        const { data: memberTeams, error: memberError } = await window.supabaseClient
            .from('team_members')
            .select('team_id, teams!inner(project_id)')
            .eq('user_id', user.id);

        if (!memberError && memberTeams) {
            const alreadyInTeam = memberTeams.some(m => m.teams.project_id === projectId);
            if (alreadyInTeam) {
                alert('You are already a member of a team for this project');
                return;
            }
        }

        // Create a new team for the user
        const teamName = prompt('Enter a name for your team:');
        if (!teamName || !teamName.trim()) return;

        const { data: team, error } = await window.supabaseClient
            .from('teams')
            .insert([
                {
                    project_id: projectId,
                    team_name: teamName.trim(),
                    leader_id: user.id,
                    current_members: 1
                }
            ])
            .select()
            .single();

        if (error) {
            console.error('Error creating team:', error);
            alert('Error creating team: ' + error.message);
            return;
        }

        // Add user as team member
        const { error: memberInsertError } = await window.supabaseClient
            .from('team_members')
            .insert([
                {
                    team_id: team.id,
                    user_id: user.id,
                    role: 'Team Leader'
                }
            ]);

        if (memberInsertError) {
            console.error('Error adding team member:', memberInsertError);
            alert('Team created but error adding you as member. Please contact support.');
            return;
        }

        alert('Team created successfully! You can now invite members.');
        this.loadProjects(); // Refresh the list
    },

    async applyToTeam(teamId) {
        const user = await window.authManager.checkAuthState();
        if (!user) {
            alert('Please sign in to apply to teams');
            window.location.href = 'auth.html';
            return;
        }

        // Check if already applied
        const { data: existingApp, error: checkError } = await window.supabaseClient
            .from('team_applications')
            .select('id')
            .eq('team_id', teamId)
            .eq('applicant_id', user.id)
            .single();

        if (existingApp) {
            alert('You have already applied to this team');
            return;
        }

        const message = prompt('Why do you want to join this team?');
        if (!message || !message.trim()) return;

        const { error } = await window.supabaseClient
            .from('team_applications')
            .insert([
                {
                    team_id: teamId,
                    applicant_id: user.id,
                    message: message.trim(),
                    status: 'pending'
                }
            ]);

        if (error) {
            console.error('Error applying to team:', error);
            if (error.code === '23505') {
                alert('You have already applied to this team');
            } else {
                alert('Error applying to team: ' + error.message);
            }
            return;
        }

        alert('Application submitted successfully!');
    },

    async searchProjects(query) {
        if (!query.trim()) {
            this.loadProjects();
            return;
        }

        const { data: projects, error } = await window.supabaseClient
            .from('projects')
            .select(`
                *,
                profiles (fname, lname)
            `)
            .eq('is_public', true)
            .or(`title.ilike.%${query}%,description.ilike.%${query}%,category.ilike.%${query}%`);

        if (error) {
            console.error('Error searching projects:', error);
            return;
        }

        this.displayProjects(projects);
    },

    async filterProjects() {
        const category = document.getElementById('categoryFilter')?.value;
        const difficulty = document.getElementById('difficultyFilter')?.value;

        let query = window.supabaseClient
            .from('projects')
            .select(`
                *,
                profiles (fname, lname)
            `)
            .eq('is_public', true);

        if (category && category !== 'all') {
            query = query.eq('category', category);
        }

        if (difficulty && difficulty !== 'all') {
            query = query.eq('difficulty', difficulty);
        }

        const { data: projects, error } = await query.order('created_at', { ascending: false });

        if (error) {
            console.error('Error filtering projects:', error);
            return;
        }

        this.displayProjects(projects);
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

// Initialize projects manager
document.addEventListener('DOMContentLoaded', function() {
    if (document.getElementById('projectsContainer')) {
        projectsManager.init();
    }
});