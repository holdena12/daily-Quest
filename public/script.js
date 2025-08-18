// Authentication Manager
class AuthManager {
    constructor(app) {
        this.app = app;
        this.currentUser = null;
        this.setupAuthListeners();
    }

    setupAuthListeners() {
        // Form switching
        document.getElementById('show-register').addEventListener('click', () => {
            this.showRegisterForm();
        });
        
        document.getElementById('show-login').addEventListener('click', () => {
            this.showLoginForm();
        });

        // Form submissions
        document.getElementById('login-form-element').addEventListener('submit', (e) => {
            this.handleLogin(e);
        });
        
        document.getElementById('register-form-element').addEventListener('submit', (e) => {
            this.handleRegister(e);
        });

        // Logout
        document.getElementById('logout-btn').addEventListener('click', () => {
            this.handleLogout();
        });
    }

    showRegisterForm() {
        document.getElementById('login-form').classList.remove('active');
        document.getElementById('register-form').classList.add('active');
        this.clearMessages();
    }

    showLoginForm() {
        document.getElementById('register-form').classList.remove('active');
        document.getElementById('login-form').classList.add('active');
        this.clearMessages();
    }

    async handleLogin(e) {
        e.preventDefault();
        
        const email = document.getElementById('login-email').value;
        const password = document.getElementById('login-password').value;

        try {
            const response = await fetch('/api/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                credentials: 'include',
                body: JSON.stringify({ email, password })
            });

            const data = await response.json();

            if (response.ok) {
                this.currentUser = data.user;
                this.showApp();
                this.app.updateUserDisplay();
            } else {
                this.showError(data.error || 'Login failed');
            }
        } catch (error) {
            console.error('Login error:', error);
            this.showError('Network error. Please try again.');
        }
    }

    async handleRegister(e) {
        e.preventDefault();
        
        const username = document.getElementById('register-username').value;
        const email = document.getElementById('register-email').value;
        const password = document.getElementById('register-password').value;

        try {
            const response = await fetch('/api/register', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                credentials: 'include',
                body: JSON.stringify({ username, email, password })
            });

            const data = await response.json();

            if (response.ok) {
                this.currentUser = data.user;
                this.showApp();
                this.app.updateUserDisplay();
                this.app.showNotification(`Welcome to Daily Quest, ${username}! 🎉`, 'success');
            } else {
                this.showError(data.error || 'Registration failed');
            }
        } catch (error) {
            console.error('Registration error:', error);
            this.showError('Network error. Please try again.');
        }
    }

    async handleLogout() {
        try {
            const response = await fetch('/api/logout', {
                method: 'POST',
                credentials: 'include'
            });

            if (response.ok) {
                this.currentUser = null;
                this.showAuth();
                this.clearForms();
            }
        } catch (error) {
            console.error('Logout error:', error);
        }
    }

    async checkAuthStatus() {
        try {
            const response = await fetch('/api/me', {
                credentials: 'include'
            });

            if (response.ok) {
                const data = await response.json();
                this.currentUser = data.user;
                this.showApp();
                this.app.updateUserDisplay();
                return true;
            } else {
                this.showAuth();
                return false;
            }
        } catch (error) {
            console.error('Auth check error:', error);
            this.showAuth();
            return false;
        }
    }

    showApp() {
        document.getElementById('auth-container').style.display = 'none';
        document.getElementById('app-container').style.display = 'block';
    }

    showAuth() {
        document.getElementById('app-container').style.display = 'none';
        document.getElementById('auth-container').style.display = 'flex';
    }

    showError(message) {
        this.clearMessages();
        const activeForm = document.querySelector('.auth-form.active form');
        const errorDiv = document.createElement('div');
        errorDiv.className = 'error-message';
        errorDiv.textContent = message;
        activeForm.insertBefore(errorDiv, activeForm.firstChild);
    }

    showSuccess(message) {
        this.clearMessages();
        const activeForm = document.querySelector('.auth-form.active form');
        const successDiv = document.createElement('div');
        successDiv.className = 'success-message';
        successDiv.textContent = message;
        activeForm.insertBefore(successDiv, activeForm.firstChild);
    }

    clearMessages() {
        document.querySelectorAll('.error-message, .success-message').forEach(el => el.remove());
    }

    clearForms() {
        document.getElementById('login-form-element').reset();
        document.getElementById('register-form-element').reset();
        this.clearMessages();
    }
}

// Daily Quest App JavaScript with Social Features
class DailyQuestApp {
    constructor() {
        this.dailyQuest = null;
        this.friends = [];
        this.votingOptions = [];
        this.userVotes = new Set();
        this.auth = new AuthManager(this);
        this.init();
    }

    async init() {
        // Check if user is already authenticated
        const isAuthenticated = await this.auth.checkAuthStatus();
        
        if (isAuthenticated) {
            await this.loadDailyQuest();
            await this.loadFriends();
            await this.loadVotingOptions();
            this.setupEventListeners();
            this.renderDailyQuest();
            this.renderFriends();
            this.renderVotingOptions();
            this.updateProgress();
            this.startVotingTimer();
            this.setupProfileListeners();
        }
    }

    updateUserDisplay() {
        if (this.auth.currentUser) {
            document.getElementById('user-level').textContent = this.auth.currentUser.level;
            document.getElementById('user-xp').textContent = this.auth.currentUser.xp;
            document.getElementById('user-streak').textContent = `${this.auth.currentUser.streak} days`;
        }
    }

    async loadDailyQuest() {
        try {
            const response = await fetch('/api/daily-quest', {
                credentials: 'include'
            });
            this.dailyQuest = await response.json();
        } catch (error) {
            console.error('Failed to load daily quest:', error);
            // Fallback daily quest
            this.dailyQuest = {
                id: 'daily-fallback',
                title: "Take a 15-minute walk",
                description: "Get outside and enjoy some fresh air and movement",
                difficulty: "Easy",
                xp: 50,
                completed: false,
                isDaily: true,
                communityParticipants: 127,
                type: "fitness",
                date: new Date().toISOString().split('T')[0]
            };
        }
    }

    renderDailyQuest() {
        if (!this.dailyQuest) return;

        // Update quest date
        const questDate = document.getElementById('quest-date');
        if (questDate) {
            const today = new Date();
            questDate.textContent = today.toLocaleDateString('en-US', {
                weekday: 'long',
                month: 'long',
                day: 'numeric'
            });
        }

        // Quest type icons
        const questIcons = {
            fitness: '🏃',
            health: '🍎',
            productivity: '📝',
            social: '👥',
            wellness: '🧘',
            organization: '📁',
            planning: '📅',
            kindness: '💝',
            skill_building: '🎓',
            mindfulness: '🌸',
            nutrition: '🥗',
            fun: '🎉'
        };

        const icon = questIcons[this.dailyQuest.type] || '⭐';
        
        // Render daily quest card
        const container = document.getElementById('daily-quest-container');
        container.innerHTML = `
            <div class="daily-quest-card ${this.dailyQuest.completed ? 'completed' : ''}" id="daily-quest-card">
                <div class="daily-quest-icon">${icon}</div>
                <h3 class="daily-quest-title">${this.dailyQuest.title}</h3>
                <p class="daily-quest-description">${this.dailyQuest.description}</p>
                
                <div class="daily-quest-meta">
                    <div class="quest-meta-item">
                        <span class="meta-value">${this.dailyQuest.difficulty}</span>
                        <span class="meta-label">Difficulty</span>
                    </div>
                    <div class="quest-meta-item">
                        <span class="meta-value">+${this.dailyQuest.xp}</span>
                        <span class="meta-label">XP Reward</span>
                    </div>
                </div>
                
                <div class="daily-quest-action">
                    <button class="complete-daily-btn ${this.dailyQuest.completed ? 'completed' : ''}" 
                            ${this.dailyQuest.completed ? 'disabled' : ''}>
                        ${this.dailyQuest.completed ? '✅ Completed!' : '🎯 Complete Quest'}
                    </button>
                </div>
            </div>
        `;

        // Update community stats
        this.renderCommunityStats();
    }

    renderCommunityStats() {
        if (!this.dailyQuest) return;

        const container = document.getElementById('community-stats');
        const completionRate = Math.floor(Math.random() * 40) + 60; // 60-100%
        
        container.innerHTML = `
            <h4>🌟 Community Progress</h4>
            <div class="participation-stats">
                <div class="participation-stat">
                    <span class="participation-number">${this.dailyQuest.communityParticipants}</span>
                    <span class="participation-label">Participating</span>
                </div>
                <div class="participation-stat">
                    <span class="participation-number">${completionRate}%</span>
                    <span class="participation-label">Completion Rate</span>
                </div>
                <div class="participation-stat">
                    <span class="participation-number">${Math.floor(this.dailyQuest.communityParticipants * completionRate / 100)}</span>
                    <span class="participation-label">Completed</span>
                </div>
            </div>
        `;
    }

    completeDailyQuest() {
        if (!this.dailyQuest || this.dailyQuest.completed) return;

        // Mark as completed
        this.dailyQuest.completed = true;

        // Update display
        this.renderDailyQuest();
        this.updateProgress();

        // Show success notification
        this.showNotification(`🎉 Daily quest completed! +${this.dailyQuest.xp} XP earned!`, 'success');

        // Update progress indicators
        this.updateDailyStatus(true);
    }

    updateProgress() {
        // Update daily status
        this.updateDailyStatus(this.dailyQuest?.completed || false);
    }

    updateDailyStatus(completed) {
        const statusIndicator = document.getElementById('status-indicator');
        const statusText = document.getElementById('status-text');

        if (statusIndicator && statusText) {
            if (completed) {
                statusIndicator.textContent = '✅';
                statusIndicator.className = 'status-indicator completed';
                statusText.textContent = 'Quest completed today!';
            } else {
                statusIndicator.textContent = '⏳';
                statusIndicator.className = 'status-indicator pending';
                statusText.textContent = 'Quest not completed yet';
            }
        }
    }

    async loadFriends() {
        // Mock friends data with user IDs for profile viewing
        this.friends = [
            { id: 1, userId: 'friend-1', name: 'Alice Johnson', status: 'online', progress: 85, avatar: 'AJ' },
            { id: 2, userId: 'friend-2', name: 'Bob Smith', status: 'offline', progress: 72, avatar: 'BS' },
            { id: 3, userId: 'friend-3', name: 'Charlie Brown', status: 'online', progress: 94, avatar: 'CB' },
            { id: 4, userId: 'friend-4', name: 'Diana Prince', status: 'online', progress: 68, avatar: 'DP' },
            { id: 5, userId: 'friend-5', name: 'Eve Wilson', status: 'offline', progress: 91, avatar: 'EW' },
            { id: 6, userId: 'friend-6', name: 'Frank Miller', status: 'online', progress: 77, avatar: 'FM' }
        ];
    }

    async loadVotingOptions() {
        try {
            const response = await fetch('/api/voting-options', {
                credentials: 'include'
            });
            this.votingOptions = await response.json();
        } catch (error) {
            console.error('Failed to load voting options:', error);
            // Mock simple voting data
            this.votingOptions = [
                {
                    id: 1,
                    title: "Go for a 15-minute bike ride",
                    description: "Get outside and enjoy a quick bike ride",
                    type: "fitness",
                    votes: 31,
                    totalVoters: 47,
                    difficulty: "Easy",
                    xp: 60
                },
                {
                    id: 2,
                    title: "Prepare a healthy snack",
                    description: "Make a quick nutritious snack using fresh ingredients",
                    type: "wellness",
                    votes: 28,
                    totalVoters: 47,
                    difficulty: "Easy",
                    xp: 50
                },
                {
                    id: 3,
                    title: "Tidy up one room for 15 minutes",
                    description: "Pick one room and spend a quick 15 minutes organizing",
                    type: "productivity",
                    votes: 35,
                    totalVoters: 47,
                    difficulty: "Easy",
                    xp: 60
                },
                {
                    id: 4,
                    title: "Take a 10-minute device break",
                    description: "Step away from all screens for 10 minutes",
                    type: "mindfulness",
                    votes: 22,
                    totalVoters: 47,
                    difficulty: "Easy",
                    xp: 40
                }
            ];
        }
    }

    setupEventListeners() {
        // Add Quest button
        const addQuestBtn = document.querySelector('.btn-primary');
        addQuestBtn.addEventListener('click', () => this.openModal('quest-modal'));

        // Daily quest completion
        const dailyQuestCard = document.getElementById('daily-quest-container');
        if (dailyQuestCard) {
            dailyQuestCard.addEventListener('click', (e) => {
                if (e.target.classList.contains('complete-daily-btn') && !this.dailyQuest.completed) {
                    this.completeDailyQuest();
                }
            });
        }

        // Social buttons
        const inviteBtn = document.getElementById('invite-friends-btn');
        const shareBtn = document.getElementById('share-quests-btn');
        
        if (inviteBtn) inviteBtn.addEventListener('click', () => this.openModal('invite-modal'));
        if (shareBtn) shareBtn.addEventListener('click', () => this.openModal('share-modal'));

        // Modal close events
        this.setupModalListeners('quest-modal');
        this.setupModalListeners('invite-modal');
        this.setupModalListeners('share-modal');
        this.setupModalListeners('complete-quest-modal');

        // Quest form submission
        const questForm = document.getElementById('quest-form');
        questForm.addEventListener('submit', (e) => this.handleQuestSubmit(e));

        // Quest completion form
        const completeQuestForm = document.getElementById('complete-quest-form');
        completeQuestForm.addEventListener('submit', (e) => this.handleQuestCompletion(e));

        // Social feature listeners
        this.setupSocialListeners();

        // Escape key to close modals
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.closeAllModals();
            }
        });
    }

    setupModalListeners(modalId) {
        const modal = document.getElementById(modalId);
        const closeBtn = modal.querySelector('.modal-close');
        const cancelBtn = modal.querySelector('.btn-secondary');

        if (closeBtn) closeBtn.addEventListener('click', () => this.closeModal(modalId));
        if (cancelBtn) cancelBtn.addEventListener('click', () => this.closeModal(modalId));
        
        // Close modal when clicking outside
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                this.closeModal(modalId);
            }
        });
    }

    setupSocialListeners() {
        // Copy invite link
        const copyBtn = document.getElementById('copy-link');
        if (copyBtn) {
            copyBtn.addEventListener('click', () => {
                const inviteLink = document.getElementById('invite-link');
                inviteLink.select();
                document.execCommand('copy');
                this.showNotification('Invite link copied to clipboard!', 'success');
            });
        }

        // Send invitation
        const sendInviteBtn = document.getElementById('send-invite');
        if (sendInviteBtn) {
            sendInviteBtn.addEventListener('click', () => {
                const email = document.getElementById('friend-email').value;
                if (email) {
                    this.sendInvitation(email);
                } else {
                    this.showNotification('Please enter an email address', 'error');
                }
            });
        }
    }

    openModal(modalId) {
        const modal = document.getElementById(modalId);
        modal.classList.add('active');
        document.body.style.overflow = 'hidden';

        // Special handling for share modal
        if (modalId === 'share-modal') {
            this.renderFriendSelector();
        }
    }

    closeModal(modalId) {
        const modal = document.getElementById(modalId);
        modal.classList.remove('active');
        document.body.style.overflow = '';
        
        // Reset forms
        if (modalId === 'quest-modal') {
            document.getElementById('quest-form').reset();
        }
        if (modalId === 'invite-modal') {
            document.getElementById('friend-email').value = '';
        }
    }

    closeAllModals() {
        document.querySelectorAll('.modal.active').forEach(modal => {
            modal.classList.remove('active');
        });
        document.body.style.overflow = '';
    }

    handleQuestSubmit(e) {
        e.preventDefault();
        
        const title = document.getElementById('quest-title').value;
        const description = document.getElementById('quest-description').value;
        const difficulty = document.getElementById('quest-difficulty').value;
        const isShared = document.getElementById('quest-social').checked;
        
        const xpMap = {
            'Easy': 50,
            'Medium': 100,
            'Hard': 200
        };

        const newQuest = {
            id: Date.now(),
            title,
            description,
            difficulty,
            xp: xpMap[difficulty],
            completed: false,
            isShared,
            participants: isShared ? ['You'] : []
        };

        this.quests.push(newQuest);
        this.renderQuests();
        this.updateProgress();
        this.closeModal('quest-modal');
        
        if (isShared) {
            this.showNotification(`Quest "${title}" created and shared with friends!`, 'success');
        } else {
            this.showNotification(`Quest "${title}" added successfully!`, 'success');
        }
    }

        // Method no longer needed - replaced by renderDailyQuest()

    createQuestCard(quest) {
        const card = document.createElement('div');
        card.className = `quest-card ${quest.completed ? 'completed' : ''}`;
        card.setAttribute('data-id', quest.id);

        // Simple completion hint for all quests
        const completionHint = !quest.completed ? 
            `<div style="margin-top: 12px; padding: 8px 12px; background: rgba(59, 130, 246, 0.1); border: 1px solid rgba(59, 130, 246, 0.2); border-radius: 8px; font-size: 0.875rem; color: #60a5fa;">
                ✅ Click to complete
            </div>` : '';

        const socialSection = quest.isShared ? `
            <div class="quest-social">
                <div class="quest-participants">
                    <span style="color: #94a3b8; font-size: 0.875rem;">
                        ${quest.participants.length} participant${quest.participants.length !== 1 ? 's' : ''}
                    </span>
                    <div class="participant-avatars">
                        ${quest.participants.slice(0, 3).map(name => `
                            <div class="participant-avatar">${name.charAt(0)}</div>
                        `).join('')}
                        ${quest.participants.length > 3 ? `<div class="participant-avatar">+${quest.participants.length - 3}</div>` : ''}
                    </div>
                </div>
                <div class="quest-actions">
                    <button class="action-btn" onclick="app.encourageFriend(${quest.id})">👋 Encourage</button>
                    <button class="action-btn" onclick="app.shareQuest(${quest.id})">📤 Share</button>
                </div>
            </div>
        ` : '';

        card.innerHTML = `
            <div class="quest-header">
                <div>
                    <h3 class="quest-title">${quest.title}</h3>
                </div>
                <span class="quest-difficulty ${quest.difficulty.toLowerCase()}">${quest.difficulty}</span>
            </div>
            <p class="quest-description">${quest.description}</p>
            <div class="quest-footer">
                <span class="quest-xp">+${quest.xp} XP</span>
                <span class="quest-status ${quest.completed ? 'completed' : 'pending'}">
                    ${quest.completed ? 'Completed' : 'Pending'}
                </span>
            </div>
            ${completionHint}
            ${socialSection}
        `;

        // Add click handler for quest completion
        if (!quest.completed) {
            card.addEventListener('click', (e) => {
                // Don't trigger completion if clicking on social buttons
                if (!e.target.closest('.quest-social')) {
                    this.toggleQuestCompletion(quest.id);
                }
            });
        }

        return card;
    }

    renderFriends() {
        const container = document.getElementById('friends-list');
        container.innerHTML = '';

        this.friends.slice(0, 6).forEach(friend => {
            const friendCard = this.createFriendCard(friend);
            container.appendChild(friendCard);
        });
    }

    createFriendCard(friend) {
        const card = document.createElement('div');
        card.className = 'friend-card';
        card.setAttribute('data-id', friend.id);

        card.innerHTML = `
            <div class="friend-header">
                <div class="friend-avatar" onclick="app.showUserProfile('${friend.userId}')">${friend.avatar}</div>
                <div class="friend-info">
                    <h4 class="friend-name" onclick="app.showUserProfile('${friend.userId}')">${friend.name}</h4>
                    <div class="friend-status ${friend.status}">${friend.status}</div>
                </div>
            </div>
            <div class="friend-progress">
                <div class="friend-progress-fill" style="width: ${friend.progress}%"></div>
            </div>
        `;

        card.addEventListener('click', () => {
            this.showUserProfile(friend.userId);
        });

        return card;
    }

    renderFriendSelector() {
        const container = document.getElementById('friend-selector');
        container.innerHTML = '';

        this.friends.forEach(friend => {
            const friendCard = document.createElement('div');
            friendCard.className = 'friend-card';
            friendCard.style.cursor = 'pointer';
            
            friendCard.innerHTML = `
                <div class="friend-header">
                    <input type="checkbox" id="friend-${friend.id}" style="margin-right: 12px;">
                    <div class="friend-avatar">${friend.avatar}</div>
                    <div class="friend-info">
                        <h4>${friend.name}</h4>
                        <div class="friend-status ${friend.status}">${friend.status}</div>
                    </div>
                </div>
            `;

            friendCard.addEventListener('click', (e) => {
                if (e.target.type !== 'checkbox') {
                    const checkbox = friendCard.querySelector('input[type="checkbox"]');
                    checkbox.checked = !checkbox.checked;
                }
            });

            container.appendChild(friendCard);
        });
    }

    toggleQuestCompletion(questId) {
        const quest = this.quests.find(q => q.id === questId);
        if (quest) {
            quest.completed = !quest.completed;
            this.renderQuests();
            this.updateProgress();
            
            if (quest.completed) {
                this.showNotification(`Quest completed! +${quest.xp} XP earned!`, 'success');
                this.playCompletionAnimation(questId);
                
                if (quest.isShared) {
                    this.notifyFriends(quest);
                }
            }
        }
    }

    renderVotingOptions() {
        const container = document.getElementById('voting-container');
        container.innerHTML = '';

        this.votingOptions.forEach(option => {
            const voteCard = this.createVoteCard(option);
            container.appendChild(voteCard);
        });
    }

    createVoteCard(option) {
        const card = document.createElement('div');
        const isVoted = this.userVotes.has(option.id);
        card.className = `vote-card ${isVoted ? 'voted' : ''}`;
        card.setAttribute('data-vote-id', option.id);

        const votePercentage = (option.votes / option.totalVoters) * 100;

        card.innerHTML = `
            <div class="vote-header">
                <div>
                    <h3 class="vote-title">${option.title}</h3>
                </div>
                <span class="vote-type">${option.type}</span>
            </div>
            <p class="vote-description">${option.description}</p>
            <div class="vote-footer">
                <div class="vote-progress">
                    <div class="vote-progress-bar">
                        <div class="vote-progress-fill" style="width: ${votePercentage}%"></div>
                    </div>
                    <div class="vote-count">${option.votes} votes (${Math.round(votePercentage)}%)</div>
                </div>
                <button class="vote-button ${isVoted ? 'voted' : ''}" 
                        onclick="app.toggleVote(${option.id})" 
                        ${isVoted ? 'disabled' : ''}>
                    ${isVoted ? 'Voted' : 'Vote'}
                </button>
            </div>
        `;

        return card;
    }

    async toggleVote(optionId) {
        const option = this.votingOptions.find(o => o.id === optionId);
        if (!option || this.userVotes.has(optionId)) return;

        try {
            // Simulate API call
            const response = await fetch('/api/vote', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify({ optionId })
            });

            if (response.ok) {
                // Update local state
                option.votes += 1;
                this.userVotes.add(optionId);
                
                // Re-render voting section
                this.renderVotingOptions();
                
                this.showNotification(`Vote cast for "${option.title}"! 🗳️`, 'success');
            }
        } catch (error) {
            // Fallback for mock data
            option.votes += 1;
            this.userVotes.add(optionId);
            this.renderVotingOptions();
            this.showNotification(`Vote cast for "${option.title}"! 🗳️`, 'success');
        }
    }

    startVotingTimer() {
        // Mock countdown timer
        let hours = 8;
        let minutes = 32;
        
        const updateTimer = () => {
            const timerElement = document.getElementById('voting-timer');
            if (timerElement) {
                timerElement.textContent = `Voting closes in ${hours}h ${minutes}m`;
            }
            
            minutes--;
            if (minutes < 0) {
                minutes = 59;
                hours--;
            }
            
            if (hours < 0) {
                if (timerElement) {
                    timerElement.textContent = 'Voting has ended!';
                    timerElement.style.background = 'rgba(239, 68, 68, 0.2)';
                    timerElement.style.borderColor = 'rgba(239, 68, 68, 0.3)';
                    timerElement.style.color = '#ef4444';
                }
                return;
            }
            
            setTimeout(updateTimer, 60000); // Update every minute
        };
        
        updateTimer();
    }

    encourageFriend(questId) {
        const quest = this.quests.find(q => q.id === questId);
        if (quest) {
            this.showNotification(`Encouragement sent to ${quest.participants.join(', ')}! 💪`, 'success');
        }
    }

    shareQuest(questId = null) {
        // Use the daily quest for sharing
        const quest = this.dailyQuest;
        if (!quest) {
            this.showNotification('No quest available to share', 'error');
            return;
        }
        
        // Store the quest being shared
        this.currentShareQuest = quest;
        
        // Populate the share modal
        this.populateShareModal(quest);
        
        // Reset the modal state
        this.resetShareModal();
        
        // Open the modal
        this.openModal('share-modal');
    }

    sendInvitation(email) {
        // Simulate sending invitation
        this.showNotification(`Invitation sent to ${email}! 📧`, 'success');
        document.getElementById('friend-email').value = '';
    }

    notifyFriends(quest) {
        // Simulate notifying friends about quest completion
        setTimeout(() => {
            this.showNotification(`Friends have been notified about your "${quest.title}" completion! 🎉`, 'info');
        }, 1000);
    }

    // Method no longer needed with single daily quest approach

    openAccountabilityCompletion(questId) {
        const quest = this.quests.find(q => q.id === questId);
        if (!quest) return;

        // Set up the modal
        document.getElementById('complete-quest-title').textContent = quest.title;
        const content = document.getElementById('quest-completion-content');
        
        // Generate accountability verification based on quest type
        let inputHTML = `<p style="color: #94a3b8; margin-bottom: 20px;">${quest.description}</p>`;
        
        if (quest.requiresWitness) {
            inputHTML += `
                <div class="form-group">
                    <label for="witness-name">Who can confirm you completed this?</label>
                    <input type="text" id="witness-name" placeholder="Enter friend's name or choose from your friends" required>
                </div>
                <div class="form-group">
                    <label for="completion-note">Brief note about completion:</label>
                    <textarea id="completion-note" rows="3" placeholder="Quick note about how it went..." required></textarea>
                </div>
            `;
        }
        
        if (quest.requiresContact) {
            inputHTML += `
                <div class="form-group">
                    <label for="contact-name">Who did you contact?</label>
                    <input type="text" id="contact-name" placeholder="Name of person you contacted" required>
                </div>
                <div class="form-group">
                    <label for="contact-method">How did you contact them?</label>
                    <select id="contact-method" required>
                        <option value="">Choose method...</option>
                        <option value="phone">Phone call</option>
                        <option value="video">Video call</option>
                        <option value="in-person">In person</option>
                        <option value="text">Text/Message</option>
                    </select>
                </div>
            `;
        }
        
        if (quest.requiresPhoto) {
            inputHTML += `
                <div class="form-group">
                    <label for="completion-photo">Upload photo proof (optional):</label>
                    <input type="file" id="completion-photo" accept="image/*">
                    <small style="color: #94a3b8;">Or describe what you accomplished:</small>
                    <textarea id="photo-description" rows="3" placeholder="Describe what you accomplished..." required></textarea>
                </div>
            `;
        }
        
        if (quest.requiresTimer) {
            const duration = quest.duration || quest.minDuration || 30;
            inputHTML += `
                <div class="form-group">
                    <label>Timer Verification:</label>
                    <div style="background: rgba(139, 69, 219, 0.1); border: 1px solid rgba(139, 69, 219, 0.2); border-radius: 12px; padding: 16px; margin-top: 8px;">
                        <p style="color: #e2e8f0; margin-bottom: 12px;">Start your ${duration}-minute timer and complete the task!</p>
                        <button type="button" id="start-timer" class="btn btn-secondary" style="margin-right: 12px;">Start Timer</button>
                        <span id="timer-display" style="color: #8b45db; font-weight: 600;">00:00</span>
                    </div>
                    <textarea id="timer-completion" rows="3" placeholder="What did you accomplish during this time?" required style="margin-top: 12px;"></textarea>
                </div>
            `;
        }

        content.innerHTML = inputHTML;

        // Set up timer functionality if needed
        if (quest.requiresTimer) {
            this.setupTimer(quest.duration || quest.minDuration || 30);
        }

        this.currentQuestId = questId;
        this.openModal('complete-quest-modal');
    }

    setupTimer(minutes) {
        const startBtn = document.getElementById('start-timer');
        const display = document.getElementById('timer-display');
        let timeLeft = minutes * 60;
        let timerInterval;

        startBtn.addEventListener('click', () => {
            startBtn.disabled = true;
            startBtn.textContent = 'Timer Running...';
            
            timerInterval = setInterval(() => {
                timeLeft--;
                const mins = Math.floor(timeLeft / 60);
                const secs = timeLeft % 60;
                display.textContent = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
                
                if (timeLeft <= 0) {
                    clearInterval(timerInterval);
                    display.textContent = 'Time\'s up! ✅';
                    display.style.color = '#10b981';
                    startBtn.textContent = 'Completed!';
                    this.showNotification('Timer completed! Great job! ⏰', 'success');
                }
            }, 1000);
        });
    }

    openQuestCompletion(questId) {
        const quest = this.quests.find(q => q.id === questId);
        if (!quest) return;

        // Set up the modal
        document.getElementById('complete-quest-title').textContent = quest.title;
        const content = document.getElementById('quest-completion-content');
        
        // Generate appropriate input based on quest type
        let inputHTML = `<p style="color: #94a3b8; margin-bottom: 20px;">${quest.description}</p>`;
        
        if (quest.requiresText || quest.requiresDescription || quest.requiresStory || quest.requiresReflection) {
            const placeholder = this.getPlaceholderText(quest);
            const minWords = quest.minWords || 30;
            const maxWords = quest.maxWords || 500;
            
            inputHTML += `
                <div class="form-group">
                    <label for="quest-response">Your Response:</label>
                    <textarea 
                        id="quest-response" 
                        rows="6" 
                        placeholder="${placeholder}"
                        required
                        style="resize: vertical;"
                    ></textarea>
                    <div style="display: flex; justify-content: space-between; margin-top: 8px; font-size: 0.875rem; color: #94a3b8;">
                        <span id="word-count">0 words</span>
                        <span>Minimum: ${minWords} words${maxWords < 500 ? `, Maximum: ${maxWords} words` : ''}</span>
                    </div>
                </div>
            `;
        }

        if (quest.examples) {
            inputHTML += `
                <div style="margin-top: 16px; padding: 16px; background: rgba(139, 69, 219, 0.1); border-radius: 12px; border: 1px solid rgba(139, 69, 219, 0.2);">
                    <h4 style="color: #e2e8f0; margin-bottom: 8px;">Ideas to get you started:</h4>
                    <ul style="color: #94a3b8; margin-left: 20px;">
                        ${quest.examples.map(example => `<li>${example}</li>`).join('')}
                    </ul>
                </div>
            `;
        }

        content.innerHTML = inputHTML;

        // Set up word counting
        const textarea = document.getElementById('quest-response');
        const wordCount = document.getElementById('word-count');
        if (textarea && wordCount) {
            textarea.addEventListener('input', () => {
                const words = textarea.value.trim().split(/\s+/).filter(word => word.length > 0);
                wordCount.textContent = `${words.length} words`;
                
                // Color coding for word count
                const minWords = quest.minWords || 30;
                const maxWords = quest.maxWords || 500;
                if (words.length < minWords) {
                    wordCount.style.color = '#ef4444';
                } else if (maxWords < 500 && words.length > maxWords) {
                    wordCount.style.color = '#ef4444';
                } else {
                    wordCount.style.color = '#10b981';
                }
            });
        }

        this.currentQuestId = questId;
        this.openModal('complete-quest-modal');
    }

    getPlaceholderText(quest) {
        const placeholders = {
            reflection: "Take your time to reflect deeply on this question. What thoughts and feelings come up?",
            creative: "Let your creativity flow! There's no wrong answer here - just express yourself authentically.",
            social: "Describe your interactions in detail. How did it feel? What did you notice?",
            learning: "What did you learn? How will you apply this new knowledge?",
            kindness: "Tell the story of your act of kindness. How did it impact both you and the other person?",
            problem_solving: "Walk through your thinking process. What problem did you choose and how would you solve it?",
            mindfulness: "What insights came to you during your reflection? What did you discover?"
        };
        return placeholders[quest.type] || "Share your thoughts and experience with this quest...";
    }

    handleQuestCompletion(e) {
        e.preventDefault();
        
        const quest = this.quests.find(q => q.id === this.currentQuestId);
        if (!quest) return;

        const response = document.getElementById('quest-response').value.trim();
        const words = response.split(/\s+/).filter(word => word.length > 0);
        
        // Validate response
        const minWords = quest.minWords || 30;
        const maxWords = quest.maxWords || 500;
        
        if (words.length < minWords) {
            this.showNotification(`Please write at least ${minWords} words to complete this quest.`, 'error');
            return;
        }
        
        if (maxWords < 500 && words.length > maxWords) {
            this.showNotification(`Please keep your response under ${maxWords} words.`, 'error');
            return;
        }

        // Mark quest as completed
        quest.completed = true;
        quest.response = response;
        quest.completedAt = new Date().toISOString();

        this.renderQuests();
        this.updateProgress();
        this.closeModal('complete-quest-modal');
        
        this.showNotification(`Quest completed! +${quest.xp} XP earned! 🎉`, 'success');
        this.playCompletionAnimation(quest.id);
        
        if (quest.isShared) {
            this.notifyFriends(quest);
        }
    }

    // Old updateProgress method removed - replaced by single quest version

    playCompletionAnimation(questId) {
        const questCard = document.querySelector(`[data-id="${questId}"]`);
        if (questCard) {
            questCard.style.transform = 'scale(1.05)';
            questCard.style.transition = 'transform 0.3s ease';
            
            // Add sparkle effect
            this.createSparkles(questCard);
            
            setTimeout(() => {
                questCard.style.transform = 'scale(1)';
            }, 300);
        }
    }

    createSparkles(element) {
        const rect = element.getBoundingClientRect();
        for (let i = 0; i < 6; i++) {
            const sparkle = document.createElement('div');
            sparkle.style.cssText = `
                position: fixed;
                top: ${rect.top + Math.random() * rect.height}px;
                left: ${rect.left + Math.random() * rect.width}px;
                width: 10px;
                height: 10px;
                background: linear-gradient(135deg, #8b45db, #3b82f6, #ec4899);
                border-radius: 50%;
                pointer-events: none;
                z-index: 1000;
                animation: sparkle 1s ease-out forwards;
            `;
            
            document.body.appendChild(sparkle);
            
            setTimeout(() => {
                if (sparkle.parentNode) {
                    sparkle.parentNode.removeChild(sparkle);
                }
            }, 1000);
        }
    }

    showNotification(message, type = 'info') {
        // Create notification element
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.textContent = message;
        
        // Style the notification
        const colors = {
            success: '#10b981',
            error: '#ef4444',
            info: '#3b82f6',
            warning: '#f59e0b'
        };

        Object.assign(notification.style, {
            position: 'fixed',
            top: '20px',
            right: '20px',
            background: colors[type] || colors.info,
            color: 'white',
            padding: '16px 24px',
            borderRadius: '12px',
            boxShadow: '0 8px 32px rgba(0, 0, 0, 0.3)',
            zIndex: '1001',
            transform: 'translateX(100%)',
            transition: 'transform 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
            maxWidth: '350px',
            fontSize: '14px',
            fontWeight: '500',
            backdropFilter: 'blur(10px)',
            border: `1px solid ${colors[type]}40`
        });

        document.body.appendChild(notification);

        // Animate in
        requestAnimationFrame(() => {
            notification.style.transform = 'translateX(0)';
        });

        // Remove after 4 seconds
        setTimeout(() => {
            notification.style.transform = 'translateX(100%)';
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.parentNode.removeChild(notification);
                }
            }, 400);
        }, 4000);
    }

    // Profile Management Methods
    setupProfileListeners() {
        // Setup modal listeners for profile modal and challenge modal
        this.setupModalListeners('profile-modal');
        this.setupModalListeners('challenge-modal');
        
        // Profile action buttons
        const encouragementBtn = document.getElementById('send-encouragement-btn');
        const challengeBtn = document.getElementById('challenge-friend-btn');
        
        if (encouragementBtn) {
            encouragementBtn.addEventListener('click', () => this.sendEncouragement());
        }
        
        if (challengeBtn) {
            challengeBtn.addEventListener('click', () => this.openChallengeModal());
        }
        
        // Challenge modal listeners
        this.setupChallengeModalListeners();
        
        // Share modal listeners
        this.setupShareModalListeners();
    }

    setupChallengeModalListeners() {
        // Message character counter
        const messageTextarea = document.getElementById('challenge-message');
        const charCount = document.getElementById('message-char-count');
        
        if (messageTextarea && charCount) {
            messageTextarea.addEventListener('input', () => {
                const count = messageTextarea.value.length;
                charCount.textContent = count;
                
                // Change color when near limit
                if (count > 180) {
                    charCount.style.color = '#ef4444';
                } else if (count > 150) {
                    charCount.style.color = '#f59e0b';
                } else {
                    charCount.style.color = '#94a3b8';
                }
            });
        }
        
        // Send challenge button
        const sendChallengeBtn = document.getElementById('send-challenge-btn');
        if (sendChallengeBtn) {
            sendChallengeBtn.addEventListener('click', () => this.sendQuestChallenge());
        }
        
        // Generate new quest for challenge
        const generateChallengeBtn = document.getElementById('generate-challenge-quest');
        if (generateChallengeBtn) {
            generateChallengeBtn.addEventListener('click', () => this.generateChallengeQuest());
        }
    }

    setupShareModalListeners() {
        // Setup modal listeners for share modal
        this.setupModalListeners('share-modal');
        
        // Share message character counter
        const shareMessageTextarea = document.getElementById('share-message');
        const shareCharCount = document.getElementById('share-char-count');
        
        if (shareMessageTextarea && shareCharCount) {
            shareMessageTextarea.addEventListener('input', () => {
                const count = shareMessageTextarea.value.length;
                shareCharCount.textContent = count;
                
                // Change color when near limit
                if (count > 180) {
                    shareCharCount.style.color = '#ef4444';
                } else if (count > 150) {
                    shareCharCount.style.color = '#f59e0b';
                } else {
                    shareCharCount.style.color = '#94a3b8';
                }
            });
        }
        
        // Send share button
        const sendShareBtn = document.getElementById('send-share-btn');
        if (sendShareBtn) {
            sendShareBtn.addEventListener('click', () => this.sendQuestShare());
        }
    }

    async showUserProfile(userId) {
        try {
            // For demo purposes, create mock profile data for friends
            let profileData;
            
            if (userId.startsWith('friend-')) {
                // Mock friend profile data
                const friend = this.friends.find(f => f.userId === userId);
                if (!friend) return;
                
                profileData = {
                    username: friend.name,
                    status: friend.status,
                    level: Math.floor(Math.random() * 10) + 1,
                    xp: Math.floor(Math.random() * 2000) + 500,
                    streak: Math.floor(Math.random() * 30) + 1,
                    completedQuests: Math.floor(Math.random() * 50) + 10,
                    joinDate: new Date(Date.now() - Math.random() * 365 * 24 * 60 * 60 * 1000).toISOString(),
                    recentActivity: [
                        {
                            id: 1,
                            type: 'quest_completed',
                            title: 'Completed "Drink a glass of water"',
                            time: '1 hour ago',
                            icon: '✅'
                        },
                        {
                            id: 2,
                            type: 'streak',
                            title: `Maintained ${Math.floor(Math.random() * 10) + 1} day streak`,
                            time: '2 hours ago',
                            icon: '🔥'
                        },
                        {
                            id: 3,
                            type: 'social',
                            title: 'Encouraged a friend',
                            time: '1 day ago',
                            icon: '💪'
                        }
                    ],
                    achievements: [
                        { id: 1, name: 'First Steps', icon: '👶', earned: true },
                        { id: 2, name: 'Week Warrior', icon: '⚡', earned: Math.random() > 0.5 },
                        { id: 3, name: 'Social Butterfly', icon: '🦋', earned: true },
                        { id: 4, name: 'Quest Master', icon: '🎯', earned: false },
                        { id: 5, name: 'Level Up', icon: '🚀', earned: Math.random() > 0.3 },
                        { id: 6, name: 'Consistent', icon: '📅', earned: Math.random() > 0.7 }
                    ]
                };
            } else {
                // For real users, fetch from API
                const response = await fetch(`/api/profile/${userId}`, {
                    credentials: 'include'
                });
                
                if (!response.ok) {
                    throw new Error('Failed to load profile');
                }
                
                const data = await response.json();
                profileData = data.profile;
            }
            
            this.populateProfileModal(profileData);
            this.openModal('profile-modal');
            
        } catch (error) {
            console.error('Failed to load profile:', error);
            this.showNotification('Failed to load user profile', 'error');
        }
    }

    populateProfileModal(profile) {
        // Set basic info
        document.getElementById('profile-username').textContent = profile.username;
        document.getElementById('profile-status').textContent = profile.status;
        document.getElementById('profile-status').className = `profile-status ${profile.status}`;
        
        // Set avatar
        const avatar = document.getElementById('profile-avatar-large');
        avatar.textContent = profile.username.split(' ').map(n => n[0]).join('').toUpperCase();
        
        // Set join date
        const joinDate = new Date(profile.joinDate || profile.createdAt).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long'
        });
        document.getElementById('profile-join-date').textContent = joinDate;
        
        // Set stats
        document.getElementById('profile-level').textContent = profile.level;
        document.getElementById('profile-xp').textContent = profile.xp?.toLocaleString() || '0';
        document.getElementById('profile-streak').textContent = profile.streak;
        document.getElementById('profile-completed').textContent = profile.completedQuests || '0';
        
        // Populate recent activity
        this.populateRecentActivity(profile.recentActivity || []);
        
        // Populate achievements
        this.populateAchievements(profile.achievements || []);
    }

    populateRecentActivity(activities) {
        const container = document.getElementById('profile-recent-activity');
        container.innerHTML = '';
        
        if (activities.length === 0) {
            container.innerHTML = '<p style="color: #94a3b8; text-align: center;">No recent activity</p>';
            return;
        }
        
        activities.slice(0, 5).forEach(activity => {
            const item = document.createElement('div');
            item.className = 'activity-item';
            item.innerHTML = `
                <div class="activity-icon">${activity.icon}</div>
                <div class="activity-content">
                    <div class="activity-title">${activity.title}</div>
                    <div class="activity-time">${activity.time}</div>
                </div>
            `;
            container.appendChild(item);
        });
    }

    populateAchievements(achievements) {
        const container = document.getElementById('profile-achievements');
        container.innerHTML = '';
        
        if (achievements.length === 0) {
            container.innerHTML = '<p style="color: #94a3b8; text-align: center;">No achievements yet</p>';
            return;
        }
        
        achievements.forEach(achievement => {
            const badge = document.createElement('div');
            badge.className = `achievement-badge ${achievement.earned ? 'earned' : 'locked'}`;
            badge.title = achievement.description || achievement.name;
            badge.innerHTML = `
                <div class="achievement-icon">${achievement.icon}</div>
                <div class="achievement-name">${achievement.name}</div>
            `;
            container.appendChild(badge);
        });
    }

    sendEncouragement() {
        this.showNotification('Encouragement sent! 💪', 'success');
        this.closeModal('profile-modal');
    }

    challengeFriend() {
        this.openChallengeModal();
    }

    openChallengeModal() {
        // Store the current friend being challenged
        const profileUsername = document.getElementById('profile-username').textContent;
        this.currentChallengeTarget = profileUsername;
        
        // Set friend name in challenge modal
        document.getElementById('challenge-friend-name').textContent = profileUsername;
        
        // Populate current quests
        this.populateChallengeQuests();
        
        // Reset selections and form
        this.resetChallengeModal();
        
        // Close profile modal and open challenge modal
        this.closeModal('profile-modal');
        this.openModal('challenge-modal');
    }

    populateChallengeQuests() {
        const container = document.getElementById('challenge-current-quests');
        container.innerHTML = '';
        
        if (!this.dailyQuest) {
            container.innerHTML = '<p style="color: #94a3b8; text-align: center; padding: 20px;">No daily quest available</p>';
            return;
        }
        
        // Show today's daily quest as challenge option
        const quest = this.dailyQuest;
        const questCard = document.createElement('div');
        questCard.className = 'quest-option-card';
        questCard.setAttribute('data-quest-id', quest.id);
        questCard.setAttribute('data-quest-type', 'daily');
        
        // Determine quest icon based on type
        const questIcons = {
            fitness: '🏃',
            health: '🍎',
            productivity: '📝',
            social: '👥',
            wellness: '🧘',
            organization: '📁',
            planning: '📅',
            kindness: '💝',
            skill_building: '🎓',
            mindfulness: '🌸',
            nutrition: '🥗',
            fun: '🎉'
        };
        
        const icon = questIcons[quest.type] || '⭐';
        
        questCard.innerHTML = `
            <div class="quest-option-icon">${icon}</div>
            <div class="quest-option-content">
                <div class="quest-option-title">${quest.title} (Today's Community Quest)</div>
                <div class="quest-option-description">${quest.description}</div>
                <div class="quest-option-meta">
                    <span class="quest-difficulty">${quest.difficulty}</span>
                    <span class="quest-xp">+${quest.xp} XP</span>
                </div>
            </div>
        `;
        
        questCard.addEventListener('click', () => this.selectChallengeQuest(questCard, quest));
        container.appendChild(questCard);
    }

    selectChallengeQuest(questCard, quest) {
        // Remove selection from all quest cards
        document.querySelectorAll('.quest-option-card').forEach(card => {
            card.classList.remove('selected');
        });
        
        // Select this quest card
        questCard.classList.add('selected');
        
        // Store selected quest
        this.selectedChallengeQuest = quest;
        
        // Enable send button
        document.getElementById('send-challenge-btn').disabled = false;
    }

    async generateChallengeQuest() {
        try {
            const response = await fetch('/api/generate-quest', {
                credentials: 'include'
            });
            const newQuest = await response.json();
            
            // Remove selection from all other cards
            document.querySelectorAll('.quest-option-card').forEach(card => {
                card.classList.remove('selected');
            });
            
            // Select the generate button
            document.getElementById('generate-challenge-quest').classList.add('selected');
            
            // Store the generated quest
            this.selectedChallengeQuest = {
                ...newQuest,
                isGenerated: true
            };
            
            // Update the generate button to show the generated quest
            const generateBtn = document.getElementById('generate-challenge-quest');
            const content = generateBtn.querySelector('.quest-option-content');
            content.innerHTML = `
                <div class="quest-option-title">${newQuest.title}</div>
                <div class="quest-option-description">${newQuest.description}</div>
                <div class="quest-option-meta">
                    <span class="quest-difficulty">${newQuest.difficulty}</span>
                    <span class="quest-xp">+${newQuest.xp} XP</span>
                </div>
            `;
            
            // Enable send button
            document.getElementById('send-challenge-btn').disabled = false;
            
        } catch (error) {
            console.error('Failed to generate challenge quest:', error);
            this.showNotification('Failed to generate quest', 'error');
        }
    }

    sendQuestChallenge() {
        if (!this.selectedChallengeQuest) return;
        
        const message = document.getElementById('challenge-message').value.trim();
        const questTitle = this.selectedChallengeQuest.title;
        
        // Create challenge notification
        let challengeText = `Challenge sent to ${this.currentChallengeTarget}! ⚔️\nQuest: "${questTitle}"`;
        
        if (message) {
            challengeText += `\nMessage: "${message}"`;
        }
        
        this.showNotification(challengeText, 'success');
        
        // Close modal
        this.closeModal('challenge-modal');
    }

    resetChallengeModal() {
        // Clear selections
        document.querySelectorAll('.quest-option-card').forEach(card => {
            card.classList.remove('selected');
        });
        
        // Clear message
        document.getElementById('challenge-message').value = '';
        document.getElementById('message-char-count').textContent = '0';
        
        // Reset generate button
        const generateBtn = document.getElementById('generate-challenge-quest');
        const content = generateBtn.querySelector('.quest-option-content');
        content.innerHTML = `
            <div class="quest-option-title">Generate Random Quest</div>
            <div class="quest-option-description">Create a new quest to challenge your friend with</div>
        `;
        
        // Disable send button
        document.getElementById('send-challenge-btn').disabled = true;
        
        // Clear selected quest
        this.selectedChallengeQuest = null;
        this.currentChallengeTarget = null;
    }

    // Share Quest Methods
    populateShareModal(quest) {
        // Populate quest preview
        const previewContainer = document.getElementById('share-quest-preview');
        
        // Determine quest icon based on type
        const questIcons = {
            fitness: '🏃',
            health: '🍎',
            productivity: '📝',
            social: '👥',
            wellness: '🧘',
            organization: '📁',
            planning: '📅',
            kindness: '💝',
            skill_building: '🎓',
            mindfulness: '🌸',
            nutrition: '🥗',
            fun: '🎉'
        };
        
        const icon = questIcons[quest.type] || '⭐';
        
        previewContainer.innerHTML = `
            <div class="quest-preview-icon">${icon}</div>
            <div class="quest-preview-content">
                <div class="quest-preview-title">${quest.title}</div>
                <div class="quest-preview-description">${quest.description}</div>
                <div class="quest-preview-meta">
                    <span class="quest-difficulty">${quest.difficulty}</span>
                    <span class="quest-xp">+${quest.xp} XP</span>
                </div>
            </div>
        `;
        
        // Populate friends list
        this.populateShareFriends();
    }

    populateShareFriends() {
        const container = document.getElementById('share-friend-selector');
        container.innerHTML = '';
        
        this.friends.forEach(friend => {
            const friendItem = document.createElement('div');
            friendItem.className = 'share-friend-item';
            friendItem.setAttribute('data-friend-id', friend.id);
            
            friendItem.innerHTML = `
                <input type="checkbox" class="share-friend-checkbox" id="share-friend-${friend.id}" value="${friend.id}">
                <div class="share-friend-avatar">${friend.avatar}</div>
                <div class="share-friend-name">${friend.name}</div>
            `;
            
            // Add click handler for the entire item
            friendItem.addEventListener('click', (e) => {
                if (e.target.type !== 'checkbox') {
                    const checkbox = friendItem.querySelector('.share-friend-checkbox');
                    checkbox.checked = !checkbox.checked;
                }
                this.updateShareFriendSelection(friendItem);
            });
            
            // Add checkbox change handler
            const checkbox = friendItem.querySelector('.share-friend-checkbox');
            checkbox.addEventListener('change', () => {
                this.updateShareFriendSelection(friendItem);
            });
            
            container.appendChild(friendItem);
        });
    }

    updateShareFriendSelection(friendItem) {
        const checkbox = friendItem.querySelector('.share-friend-checkbox');
        const isSelected = checkbox.checked;
        
        // Update visual state
        if (isSelected) {
            friendItem.classList.add('selected');
        } else {
            friendItem.classList.remove('selected');
        }
        
        // Update send button state
        this.updateShareButtonState();
    }

    updateShareButtonState() {
        const selectedFriends = document.querySelectorAll('.share-friend-checkbox:checked');
        const sendBtn = document.getElementById('send-share-btn');
        
        if (sendBtn) {
            sendBtn.disabled = selectedFriends.length === 0;
        }
    }

    sendQuestShare() {
        const selectedFriends = document.querySelectorAll('.share-friend-checkbox:checked');
        const message = document.getElementById('share-message').value.trim();
        
        if (selectedFriends.length === 0) {
            this.showNotification('Please select at least one friend to share with', 'error');
            return;
        }
        
        // Get friend names
        const friendNames = Array.from(selectedFriends).map(checkbox => {
            const friendItem = checkbox.closest('.share-friend-item');
            return friendItem.querySelector('.share-friend-name').textContent;
        });
        
        // Create share notification
        let shareText = `Quest "${this.currentShareQuest.title}" shared with ${friendNames.join(', ')}! 📤`;
        
        if (message) {
            shareText += `\nMessage: "${message}"`;
        }
        
        this.showNotification(shareText, 'success');
        
        // Close modal
        this.closeModal('share-modal');
    }

    resetShareModal() {
        // Clear friend selections
        document.querySelectorAll('.share-friend-checkbox').forEach(checkbox => {
            checkbox.checked = false;
        });
        
        document.querySelectorAll('.share-friend-item').forEach(item => {
            item.classList.remove('selected');
        });
        
        // Clear message
        document.getElementById('share-message').value = '';
        document.getElementById('share-char-count').textContent = '0';
        
        // Disable send button
        document.getElementById('send-share-btn').disabled = true;
        
        // Clear current share quest
        this.currentShareQuest = null;
    }
}

// Initialize the app when DOM is loaded
let app;
document.addEventListener('DOMContentLoaded', () => {
    app = new DailyQuestApp();
});

// Add CSS animations dynamically
const style = document.createElement('style');
style.textContent = `
    @keyframes fadeInUp {
        from {
            opacity: 0;
            transform: translateY(30px);
        }
        to {
            opacity: 1;
            transform: translateY(0);
        }
    }

    @keyframes sparkle {
        0% {
            opacity: 0;
            transform: scale(0) rotate(0deg);
        }
        50% {
            opacity: 1;
            transform: scale(1) rotate(180deg);
        }
        100% {
            opacity: 0;
            transform: scale(0) rotate(360deg);
        }
    }

    .quest-card {
        opacity: 0;
    }

    .quest-card.observed {
        animation: fadeInUp 0.6s ease forwards;
    }

    .friend-card {
        opacity: 0;
    }

    .friend-card.observed {
        animation: fadeInUp 0.6s ease forwards;
    }

    /* Checkbox styling */
    input[type="checkbox"] {
        appearance: none;
        width: 18px;
        height: 18px;
        border: 2px solid rgba(139, 69, 219, 0.3);
        border-radius: 4px;
        background: rgba(15, 15, 35, 0.8);
        cursor: pointer;
        position: relative;
        transition: all 0.3s ease;
    }

    input[type="checkbox"]:checked {
        background: linear-gradient(135deg, #8b45db, #3b82f6);
        border-color: #8b45db;
    }

    input[type="checkbox"]:checked::after {
        content: '✓';
        position: absolute;
        color: white;
        font-size: 12px;
        font-weight: bold;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
    }
`;
document.head.appendChild(style);

// Add floating animation observer
document.addEventListener('DOMContentLoaded', () => {
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    };

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.style.animation = 'fadeInUp 0.6s ease forwards';
            }
        });
    }, observerOptions);

    // Observe cards when they're created
    const checkForCards = () => {
        const cards = document.querySelectorAll('.quest-card:not(.observed), .friend-card:not(.observed), .reward-card:not(.observed)');
        cards.forEach(card => {
            card.classList.add('observed');
            observer.observe(card);
        });
    };

    // Check periodically for new cards
    setInterval(checkForCards, 500);
});