 let users = [];
        let currentUser = null;
        let sessions = [];

        // Initialize with demo data
        function initializeData() {
            const stored = localStorage.getItem('timeTrackingData');
            if (stored) {
                const data = JSON.parse(stored);
                users = data.users || [];
                sessions = data.sessions || [];
            } else {
                // Create default admin account
                users = [{
                    id: 1,
                    name: 'Admin User',
                    email: 'admin@example.com',
                    password: 'admin123',
                    role: 'admin'
                }];
                saveData();
            }
        }

        function saveData() {
            localStorage.setItem('timeTrackingData', JSON.stringify({ users, sessions }));
        }

        function showError(elementId, message) {
            const el = document.getElementById(elementId);
            el.textContent = message;
            el.classList.remove('hidden');
            setTimeout(() => el.classList.add('hidden'), 3000);
        }

        function signUp() {
            const name = document.getElementById('signupName').value.trim();
            const email = document.getElementById('signupEmail').value.trim();
            const password = document.getElementById('signupPassword').value;
            const role = document.getElementById('signupRole').value;

            if (!name || !email || !password) {
                showError('signupError', 'Please fill in all fields');
                return;
            }

            if (users.find(u => u.email === email)) {
                showError('signupError', 'Email already exists');
                return;
            }

            const newUser = {
                id: users.length + 1,
                name,
                email,
                password,
                role
            };

            users.push(newUser);
            saveData();
            currentUser = newUser;

            document.getElementById('signupName').value = '';
            document.getElementById('signupEmail').value = '';
            document.getElementById('signupPassword').value = '';

            showDashboard();
        }

        function login() {
            const email = document.getElementById('loginEmail').value.trim();
            const password = document.getElementById('loginPassword').value;

            const user = users.find(u => u.email === email && u.password === password);

            if (!user) {
                showError('loginError', 'Invalid email or password');
                return;
            }

            currentUser = user;
            document.getElementById('loginEmail').value = '';
            document.getElementById('loginPassword').value = '';

            showDashboard();
        }

        function showDashboard() {
            document.getElementById('signupForm').classList.add('hidden');
            document.getElementById('loginForm').classList.add('hidden');

            if (currentUser.role === 'admin') {
                document.getElementById('adminWelcomeMessage').textContent = `Hello, ${currentUser.name}! Welcome to Admin Dashboard`;
                document.getElementById('adminDashboard').classList.remove('hidden');
                loadAdminData();
            } else {
                document.getElementById('welcomeMessage').textContent = `Hello, ${currentUser.name}! Welcome Back`;
                document.getElementById('employeeDashboard').classList.remove('hidden');
                loadEmployeeData();
            }
        }

        function clockIn() {
            const now = new Date();
            const session = {
                userId: currentUser.id,
                userName: currentUser.name,
                clockIn: now.toISOString(),
                clockOut: null
            };

            sessions.push(session);
            saveData();

            document.getElementById('clockInBtn').disabled = true;
            document.getElementById('clockOutBtn').disabled = false;

            loadEmployeeData();
        }

        function clockOut() {
            const now = new Date();
            const activeSession = sessions.find(s => s.userId === currentUser.id && !s.clockOut);

            if (activeSession) {
                activeSession.clockOut = now.toISOString();
                saveData();

                document.getElementById('clockInBtn').disabled = false;
                document.getElementById('clockOutBtn').disabled = true;

                loadEmployeeData();
            }
        }

        function loadEmployeeData() {
            const userSessions = sessions.filter(s => s.userId === currentUser.id);
            const activeSession = userSessions.find(s => !s.clockOut);

            if (activeSession) {
                const clockInTime = new Date(activeSession.clockIn);
                document.getElementById('clockStatus').innerHTML = `
                    <p><strong>Status:</strong> <span class="status-badge status-active">Clocked In</span></p>
                    <p class="time-display">Clock In: ${clockInTime.toLocaleString()}</p>
                `;
                document.getElementById('clockInBtn').disabled = true;
                document.getElementById('clockOutBtn').disabled = false;
            } else {
                document.getElementById('clockStatus').innerHTML = `
                    <p><strong>Status:</strong> <span class="status-badge status-inactive">Clocked Out</span></p>
                `;
                document.getElementById('clockInBtn').disabled = false;
                document.getElementById('clockOutBtn').disabled = true;
            }

            // Calculate today's hours
            const today = new Date().toDateString();
            const todaySessions = userSessions.filter(s => {
                const sessionDate = new Date(s.clockIn).toDateString();
                return sessionDate === today && s.clockOut;
            });

            let todayHours = 0;
            todaySessions.forEach(s => {
                const hours = (new Date(s.clockOut) - new Date(s.clockIn)) / (1000 * 60 * 60);
                todayHours += hours;
            });

            document.getElementById('todayHours').textContent = todayHours.toFixed(2);
            document.getElementById('totalSessions').textContent = userSessions.length;

            // Display work history
            const historyHTML = userSessions.slice().reverse().map(s => {
                const clockIn = new Date(s.clockIn);
                const clockOut = s.clockOut ? new Date(s.clockOut) : null;
                const hours = clockOut ? ((clockOut - clockIn) / (1000 * 60 * 60)).toFixed(2) : 'In Progress';

                return `
                    <tr>
                        <td>${clockIn.toLocaleDateString()}</td>
                        <td>${clockIn.toLocaleTimeString()}</td>
                        <td>${clockOut ? clockOut.toLocaleTimeString() : '-'}</td>
                        <td>${hours}${hours !== 'In Progress' ? ' hrs' : ''}</td>
                    </tr>
                `;
            }).join('');

            document.getElementById('workHistory').innerHTML = historyHTML || '<tr><td colspan="4" style="text-align: center;">No work history yet</td></tr>';
        }

        function loadAdminData() {
            const employees = users.filter(u => u.role === 'employee');
            const activeCount = employees.filter(emp => {
                return sessions.find(s => s.userId === emp.id && !s.clockOut);
            }).length;

            document.getElementById('activeEmployees').textContent = activeCount;
            document.getElementById('totalEmployees').textContent = employees.length;

            const employeeHTML = employees.map(emp => {
                const empSessions = sessions.filter(s => s.userId === emp.id);
                const activeSession = empSessions.find(s => !s.clockOut);
                const lastSession = empSessions[empSessions.length - 1];

                const status = activeSession ? 
                    '<span class="status-badge status-active">Clocked In</span>' : 
                    '<span class="status-badge status-inactive">Clocked Out</span>';

                const lastClockIn = lastSession ? new Date(lastSession.clockIn).toLocaleString() : 'Never';
                const lastClockOut = lastSession && lastSession.clockOut ? 
                    new Date(lastSession.clockOut).toLocaleString() : 
                    (lastSession ? 'Still In' : 'Never');

                return `
                    <tr>
                        <td>${emp.name}</td>
                        <td>${emp.email}</td>
                        <td>${status}</td>
                        <td>${lastClockIn}</td>
                        <td>${lastClockOut}</td>
                    </tr>
                `;
            }).join('');

            document.getElementById('employeeList').innerHTML = employeeHTML || '<tr><td colspan="5" style="text-align: center;">No employees registered</td></tr>';
        }

        function signOut() {
            currentUser = null;
            document.getElementById('employeeDashboard').classList.add('hidden');
            document.getElementById('adminDashboard').classList.add('hidden');
            document.getElementById('loginForm').classList.remove('hidden');
        }

        function showLogin() {
            document.getElementById('signupForm').classList.add('hidden');
            document.getElementById('loginForm').classList.remove('hidden');
        }

        function showSignup() {
            document.getElementById('loginForm').classList.add('hidden');
            document.getElementById('signupForm').classList.remove('hidden');
        }

        // Initialize app
        initializeData();