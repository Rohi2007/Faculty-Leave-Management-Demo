// Stores the currently logged-in employee's details
let currentUser = { name: '', role: '', email: '', gender: '', joiningDate: '', photoUrl: '' };


// Theme Management
function toggleTheme() {
    const html = document.documentElement;
    const currentTheme = html.getAttribute('data-theme');
    const newTheme = currentTheme === 'light' ? 'dark' : 'light';
    
    html.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
    
    document.querySelectorAll('.theme-icon').forEach(icon => {
        icon.className = newTheme === 'light' ? 'fas fa-sun theme-icon' : 'fas fa-moon theme-icon';
    });
}

// Load saved theme preference
function initializeTheme() {
    const savedTheme = localStorage.getItem('theme') || 'dark';
    document.documentElement.setAttribute('data-theme', savedTheme);
    
    document.querySelectorAll('.theme-icon').forEach(icon => {
        icon.className = savedTheme === 'light' ? 'fas fa-sun theme-icon' : 'fas fa-moon theme-icon';
    });
}

// Initialize theme on page load
initializeTheme();

/**
 * Shows or hides error notification with message
 */
function showErrorNotification(message) {
    const notification = document.getElementById('error-notification');
    const messageEl = document.getElementById('error-message');
    if (notification && messageEl) {
        messageEl.textContent = message;
        notification.style.display = 'flex';
        notification.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
}

function closeErrorNotification() {
    const notification = document.getElementById('error-notification');
    if (notification) {
        notification.style.display = 'none';
    }
}

/**
 * Date validation - disable previous dates and show error if needed
 */
function validateDates() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const fromDateInput = document.getElementById('from-date');
    const toDateInput = document.getElementById('to-date');
    const isHalfDay = document.getElementById('half-day').checked;
    const leaveType = document.getElementById('leave-type').value;
    
    // Set minimum date to today
    const todayStr = demoToday();
    fromDateInput.min = todayStr;
    toDateInput.min = todayStr;
    
    if (fromDateInput.value) {
        const fromDate = new Date(fromDateInput.value);
        if (fromDateInput.value < demoToday()) {
            showErrorNotification('❌ Invalid date! Cannot apply leave for past dates. Please select today or a future date.');
            fromDateInput.value = '';
            toDateInput.value = '';
            return false;
        }
    }
    
    if (toDateInput.value && !isHalfDay) {
        const toDate = new Date(toDateInput.value);
        if (toDateInput.value < demoToday()) {
            showErrorNotification('❌ Invalid date! Cannot apply leave for past dates. Please select today or a future date.');
            toDateInput.value = '';
            return false;
        }
    }
    
    // Validate max duration for Maternity Leave (8 months = ~240 days)
    if (leaveType === 'Maternity Leave' && fromDateInput.value && toDateInput.value) {
        const fromDate = new Date(fromDateInput.value);
        const toDate = new Date(toDateInput.value);
        const diffDays = Math.ceil((toDate - fromDate) / (1000 * 60 * 60 * 24)) + 1;
        
        if (diffDays > 240) {
            showErrorNotification('❌ Maternity Leave duration cannot exceed 8 months (~240 days).');
            toDateInput.value = '';
            return false;
        }
    }
    
    // Validate max duration for Summer Leave (14 days)
    if (leaveType === 'Summer Leave' && fromDateInput.value && toDateInput.value) {
        const fromDate = new Date(fromDateInput.value);
        const toDate = new Date(toDateInput.value);
        const diffDays = Math.ceil((toDate - fromDate) / (1000 * 60 * 60 * 24)) + 1;
        
        if (diffDays > 14) {
            showErrorNotification('❌ Summer Leave duration cannot exceed 2 weeks (14 days).');
            toDateInput.value = '';
            return false;
        }
    }
    
    closeErrorNotification();
    return true;
}

/**
 * Handle leave type change for special validations
 */
function handleLeaveTypeChange() {
    const leaveType = document.getElementById('leave-type').value;
    const oneHourSection = document.getElementById('one-hour-section');
    const halfDayCheckbox = document.getElementById('half-day');
    const clBalanceBar = document.getElementById('cl-balance-bar');
    
    closeErrorNotification();
    
    // Reset date min attribute to today
    const todayStr = demoToday();
    document.getElementById('from-date').min = todayStr;
    document.getElementById('to-date').min = todayStr;
    
    if (leaveType === '1-Hour Permission') {
        oneHourSection.style.display = 'block';
        halfDayCheckbox.checked = false;
        halfDayCheckbox.disabled = true;
        toggleHalfDay();
        checkMonthlyPermissionUsage();
        clBalanceBar.style.display = 'none';
    } else {
        oneHourSection.style.display = 'none';
        halfDayCheckbox.disabled = false;
    }
    
    if (leaveType === 'Casual Leave') {
        clBalanceBar.style.display = 'block';
        fetchCLBalance();
    } else {
        clBalanceBar.style.display = 'none';
    }
}

/**
 * Fetch and display CL balance for the current half-year
 */
async function fetchCLBalance() {
    const fromDate = document.getElementById('from-date').value || demoToday();
    const balanceText = document.getElementById('cl-balance-text');
    if (!currentUser.email) { balanceText.textContent = 'Login to see balance.'; return; }
    try {
        const res = await demoRequest('/get-cl-balance', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: currentUser.email, date: fromDate })
        });
        const data = await res.json();
        const bar = document.getElementById('cl-balance-bar');
        if (data.remaining === 0) {
            bar.style.background = 'rgba(239,68,68,0.1)';
            bar.style.borderColor = '#ef4444';
            bar.style.color = '#fca5a5';
            balanceText.innerHTML = `<strong>CL Balance: ${data.used}/${data.total} used — EXHAUSTED.</strong> Any further Casual Leave will incur Loss of Pay (₹2000/day). Period: ${data.period}`;
        } else if (data.remaining <= 2) {
            bar.style.background = 'rgba(245,158,11,0.1)';
            bar.style.borderColor = '#f59e0b';
            bar.style.color = '#fcd34d';
            balanceText.innerHTML = `⚠️ CL Balance: <strong>${data.remaining} day${data.remaining !== 1 ? 's' : ''} remaining</strong> out of ${data.total} for this half-year (${data.period}). Used: ${data.used}`;
        } else {
            bar.style.background = 'rgba(59,130,246,0.08)';
            bar.style.borderColor = 'rgba(59,130,246,0.3)';
            bar.style.color = '#93c5fd';
            balanceText.innerHTML = `✅ CL Balance: <strong>${data.remaining} day${data.remaining !== 1 ? 's' : ''} remaining</strong> out of ${data.total} for this half-year (${data.period}). Used: ${data.used}`;
        }
    } catch(e) {
        document.getElementById('cl-balance-text').textContent = 'Could not load CL balance.';
    }
}

/**
 * Validate leave type eligibility based on user profile
 */
function validateLeaveTypeEligibility() {
    const leaveType = document.getElementById('leave-type').value;
    const maternityAlert = document.getElementById('maternity-alert');
    const academicAlert = document.getElementById('academic-alert');
    const summerAlert = document.getElementById('summer-alert');
    
    // Hide all alerts first
    maternityAlert.style.display = 'none';
    academicAlert.style.display = 'none';
    summerAlert.style.display = 'none';
    
    if (leaveType === 'Maternity Leave') {
        maternityAlert.style.display = 'block';
        
        // Check if female
        if (currentUser.gender && currentUser.gender.toLowerCase() !== 'female') {
            showErrorNotification('❌ Maternity Leave is restricted to female staff only.');
        }
    } else if (leaveType === 'Academic') {
        academicAlert.style.display = 'block';
 ``   } else if (leaveType === 'Summer Leave') {
        summerAlert.style.display = 'block';
        
        // Check if joining date is more than 2 years
        if (currentUser.joiningDate) {
            const joiningDate = new Date(currentUser.joiningDate);
            const today = new Date();
            const yearsWorked = (today - joiningDate) / (1000 * 60 * 60 * 24 * 365.25);
            
            if (yearsWorked < 2) {
                showErrorNotification(`❌ Summer Leave is available only after 2 years of service. You have ${yearsWorked.toFixed(1)} years of service.`);
                document.getElementById('summer-alert-text').textContent = `Summer Leave: Available after 2 years of joining (you are eligible in ${(2 - yearsWorked).toFixed(1)} years)`;
            }
        }
    }
}


/**
 * Check monthly 1-hour permission usage
 */
async function checkMonthlyPermissionUsage() {
    const currentMonth = new Date().toISOString().split('-').slice(0, 2).join('-');
    const usageEl = document.getElementById('monthly-permission-count');
    
    if (!usageEl) return;
    
    try {
        // Count fictional records in this tab.
        const count = demoPermissionCount(currentUser.email);
        usageEl.innerHTML = `<i class="fas fa-clock"></i> This month: ${count}/3 permissions used`;
        
        if (count >= 3) {
            showErrorNotification('⚠️ You have already used 3 one-hour permissions this month. Hourly payroll deductions are not simulated in this demo.');
        }
    } catch (e) {
        console.warn('Could not fetch permission usage');
    }
}

/**
 * Toggles the visibility of the authentication modal
 * @param {boolean} show - Whether to show or hide
 */
function toggleModal(show) {
    const modal = document.getElementById('auth-modal');
    const home = document.getElementById('home-view');
    
    if(show) {
        modal.classList.add('active');
        home.classList.add('shifted');
        document.querySelector('.demo-role').focus();
    } else {
        modal.classList.remove('active');
        home.classList.remove('shifted');
        document.getElementById('error-msg').innerText = '';
    }
}

/**
 * Validates credentials and handles transition to dashboard
 */
async function handleLogin(role) {
    const error = document.getElementById('error-msg');
    if (!Object.hasOwn(demoRoles,role) || currentUser.email) return;
    try {
        const data = demoRoles[role];
        {
            // Store logged-in user globally with gender and joining date
            currentUser = { name: data.name, role: data.role, email: data.email, gender: data.gender || 'Not Specified', joiningDate: data.joiningDate || '', photoUrl: data.photoUrl || '' };

            toggleModal(false);
            
            const home = document.getElementById('home-view');
            home.classList.add('hidden'); 

            const hrs = new Date().getHours();
            const wish = hrs < 12 ? "Good Morning" : hrs < 17 ? "Good Afternoon" : "Good Evening";

            setTimeout(() => {
                const welcome = document.getElementById('welcome-screen');
                welcome.classList.add('active');
                document.getElementById('greeting-text').innerText = `${wish}, ${data.name}`;
            }, 500);

            setTimeout(() => {
                const welcome = document.getElementById('welcome-screen');
                welcome.classList.remove('active'); 
                
                setTimeout(() => {
                    const photoUrl = data.photoUrl || '';
                    const fallback = demoAvatar(data.role);
                    const resolvedPhoto = photoUrl || fallback;

                    if (data.role === 'Admin') {
                        const adminDash = document.getElementById('admin-view');
                        adminDash.classList.add('active');
                        document.getElementById('admin-display-name').innerText = data.name;
                        loadAdminDashboard();
                    } else if (data.role === 'HOD' || data.role === 'Dy.HOD') {
                        const hodDash = document.getElementById('hod-view');
                        hodDash.classList.add('active');
                        document.getElementById('hod-display-name').innerText = data.name;
                        if (data.role === 'Dy.HOD') {
                            document.getElementById('hod-badge').innerText = "Dy. HOD";
                        } else {
                            document.getElementById('hod-badge').innerText = "HOD";
                        }
                        // Set HOD profile photo
                        const hodAvatarSm = document.getElementById('hod-avatar-sm');
                        if (hodAvatarSm) { hodAvatarSm.src = resolvedPhoto; }
                        const hodBanner = document.getElementById('hod-profile-banner');
                        if (hodBanner) {
                            const hodPhoto = document.getElementById('hod-profile-photo');
                            const hodBannerName = document.getElementById('hod-banner-name');
                            const hodBannerRole = document.getElementById('hod-banner-role');
                            const hodBannerEmail = document.getElementById('hod-banner-email');
                            if (hodPhoto) hodPhoto.src = resolvedPhoto;
                            if (hodBannerName) hodBannerName.textContent = data.name;
                            if (hodBannerRole) hodBannerRole.textContent = data.role === 'Dy.HOD' ? 'Deputy Head of Department' : 'Head of Department';
                            if (hodBannerEmail) hodBannerEmail.textContent = data.email;
                        }
                        loadHodStats();
                    } else {
                        const empDash = document.getElementById('dashboard-view');
                        empDash.classList.add('active');
                        document.getElementById('user-display-name').innerText = data.name;
                        // Set employee profile photo
                        const empAvatarSm = document.getElementById('emp-avatar-sm');
                        if (empAvatarSm) { empAvatarSm.src = resolvedPhoto; }
                        const empPhoto = document.getElementById('emp-profile-photo');
                        if (empPhoto) empPhoto.src = resolvedPhoto;
                        const empBannerName = document.getElementById('emp-banner-name');
                        const empBannerRole = document.getElementById('emp-banner-role');
                        const empBannerEmail = document.getElementById('emp-banner-email');
                        if (empBannerName) empBannerName.textContent = data.name;
                        if (empBannerRole) empBannerRole.textContent = data.role;
                        if (empBannerEmail) empBannerEmail.textContent = data.email;
                        resetSubstitutionSlots();
                        handleLeaveTypeChange();
                    }
                }, 500);
            }, 1000);

        }
    } catch (e) {
        console.error(e);
        error.innerText = "Could not open demo. Reload and try again.";
        const card = document.querySelector('.login-card');
        card.animate([
            { transform: 'translateX(0)' },
            { transform: 'translateX(-10px)' },
            { transform: 'translateX(10px)' },
            { transform: 'translateX(0)' }
        ], { duration: 300 });
    }
}

/* --- TAB SWITCHING LOGIC --- */

// Employee Dashboard Tabs
function switchEmpTab(tabName) {
    document.querySelectorAll('.emp-tab').forEach(btn => btn.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(content => content.classList.remove('active'));
    
    if(tabName === 'apply') {
        document.querySelector('.emp-tab:nth-child(1)').classList.add('active');
        document.getElementById('emp-apply-content').classList.add('active');
    } else if(tabName === 'status') {
        document.querySelector('.emp-tab:nth-child(2)').classList.add('active');
        document.getElementById('emp-status-content').classList.add('active');
        loadMyLeaves();
    } else if(tabName === 'history') {
        document.querySelector('.emp-tab:nth-child(3)').classList.add('active');
        document.getElementById('emp-history-content').classList.add('active');
        loadLeaveHistory('emp-balance-grid', 'emp-history-list');
    }
}

// Admin Dashboard Navigation
function switchAdminView(viewName) {
    document.querySelectorAll('#admin-view .admin-nav .nav-item').forEach(btn => btn.classList.remove('active'));
    document.querySelectorAll('#admin-view .admin-view-content').forEach(content => content.classList.remove('active'));

    if(viewName === 'requests') {
        document.querySelector('#admin-view .admin-nav .nav-item:nth-child(1)').classList.add('active');
        document.getElementById('admin-requests-content').classList.add('active');
        loadAdminDashboard();
    } else if (viewName === 'add-user') {
        document.querySelector('#admin-view .admin-nav .nav-item:nth-child(2)').classList.add('active');
        document.getElementById('admin-add-user-content').classList.add('active');
    } else if (viewName === 'employees') {
        document.querySelector('#admin-view .admin-nav .nav-item:nth-child(3)').classList.add('active');
        document.getElementById('admin-employees-content').classList.add('active');
        loadEmployees();
    } else if (viewName === 'testing') {
        document.querySelector('#admin-view .admin-nav .nav-item:nth-child(4)').classList.add('active');
        document.getElementById('admin-testing-content').classList.add('active');
        loadTestingPanel();
    }
}

async function loadTestingPanel() {
    const tbody = document.getElementById('testing-leaves-tbody');
    tbody.innerHTML = '<tr><td colspan="7" style="padding:20px;color:#64748b;text-align:center;">Loading...</td></tr>';
    try {
        const res = await demoRequest('/get-all-leaves');
        const leaves = await res.json();
        if (!leaves.length) {
            tbody.innerHTML = '<tr><td colspan="7" style="padding:20px;color:#64748b;text-align:center;">No leave records found.</td></tr>';
            return;
        }
        tbody.innerHTML = leaves.map(l => {
            const statusColor = l.status === 'Approved' ? '#10b981' : l.status === 'Rejected' ? '#ef4444' : '#f59e0b';
            return `<tr style="border-bottom:1px solid #1e293b;">
                <td style="padding:10px 8px;color:#f1f5f9;font-weight:600;">${escapeHTML(l.emp_name)}</td>
                <td style="padding:10px 8px;color:#94a3b8;">${escapeHTML(l.type)}</td>
                <td style="padding:10px 8px;color:#94a3b8;">${l.from ? l.from.substring(0,10) : '—'}</td>
                <td style="padding:10px 8px;color:#94a3b8;">${l.to ? l.to.substring(0,10) : '—'}</td>
                <td style="padding:10px 8px;"><span style="color:${statusColor};font-weight:600;">${l.status}</span></td>
                <td style="padding:10px 8px;">${l.isLOP ? `<span style="color:#f87171;">Yes (${l.lopDays}d)</span>` : '<span style="color:#64748b;">No</span>'}</td>
                <td style="padding:10px 8px;text-align:center;">
                    <button onclick="deleteLeaveRecord('${l._id}')" style="background:#7f1d1d;border:1px solid #ef4444;color:#fca5a5;padding:5px 12px;border-radius:6px;cursor:pointer;font-size:0.82em;">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            </tr>`;
        }).join('');
    } catch(err) {
        tbody.innerHTML = '<tr><td colspan="7" style="padding:20px;color:#ef4444;text-align:center;">Error loading records.</td></tr>';
    }
}

async function deleteLeaveRecord(leaveId) {
    if (!confirm('Delete this leave record? This cannot be undone.')) return;
    try {
        const res = await demoRequest('/delete-leave', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ leaveId })
        });
        const data = await res.json();
        if (res.ok) {
            alert('Demo leave record deleted.');
            loadTestingPanel();
        } else {
            alert('Error: ' + data.message);
        }
    } catch(err) { alert('Network error'); }
}

async function resetAllLeaves() {
    if (!confirm('⚠️ DELETE ALL leave records?\n\nThis clears leave applications in this demo tab only. This cannot be undone.')) return;
    try {
        const res = await demoRequest('/reset-leaves', { method: 'POST' });
        const data = await res.json();
        if (res.ok) {
            alert('All demo leave records have been cleared.');
            loadTestingPanel();
        } else {
            alert('Error: ' + data.message);
        }
    } catch(err) { alert('Network error'); }
}

async function loadEmployees() {
    const tbody = document.getElementById('employees-tbody');
    tbody.innerHTML = '<tr><td colspan="6" style="padding:20px; color:#64748b;">Loading...</td></tr>';
    try {
        const res = await demoRequest('/get-employees');
        window._employeesCache = await res.json();
        tbody.innerHTML = window._employeesCache.map(emp => `
            <tr style="border-bottom:1px solid #1e293b;" id="emp-row-${emp.emp_id}">
                <td style="padding:10px 8px; color:#64748b;">${emp.emp_id}</td>
                <td style="padding:10px 8px; font-weight:600; color:white;">${escapeHTML(emp.name)}</td>
                <td style="padding:10px 8px;">
                    <span style="background:#1e293b; border:1px solid #334155; padding:3px 8px; border-radius:4px; font-size:0.8em;">${escapeHTML(emp.role)}</span>
                </td>
                <td style="padding:10px 8px; color:#60a5fa; font-size:0.9em;">${escapeHTML(emp.email || '—')}</td>
                <td style="padding:10px 8px;">
                    <span style="font-size:0.85em; color:${emp.gender === 'Female' ? '#f472b6' : '#60a5fa'};">${escapeHTML(emp.gender || '—')}</span>
                </td>
                <td style="padding:10px 8px;">
                    <button onclick="openEmpEdit(${emp.emp_id})"
                        style="background:none; border:1px solid #334155; color:#94a3b8; padding:5px 10px; border-radius:6px; cursor:pointer; font-size:0.85em;">
                        <i class="fas fa-pencil-alt"></i> Edit
                    </button>
                </td>
            </tr>
        `).join('');
    } catch(err) {
        tbody.innerHTML = '<tr><td colspan="7" style="padding:20px; color:#ef4444;">Error loading demo employees.</td></tr>';
    }
}

function openEmpEdit(emp_id) {
    const emp = (window._employeesCache || []).find(e => e.emp_id === emp_id);
    if (!emp) return;
    document.getElementById('edit-emp-id').value     = emp.emp_id;
    document.getElementById('edit-name').value       = emp.name || '';
    document.getElementById('edit-email').value      = emp.email || '';
    if (Object.values(demoRoles).some(r=>r.email===emp.email)) { alert('Built-in demo profiles are fixed. Edit Demo Faculty Two or add a fictional staff member.'); return; }
    document.getElementById('edit-joining').value    = emp.joiningDate || '';
    document.getElementById('edit-phone').value      = emp.phone || '';
    document.getElementById('edit-reports-to').value = emp.reportsTo || '';
    const setSelect = (id, val) => {
        const sel = document.getElementById(id);
        for (let opt of sel.options) opt.selected = (opt.value === val);
    };
    setSelect('edit-role', emp.role);
    setSelect('edit-gender', emp.gender || '');
    setSelect('edit-department', emp.department || 'Computer Science (CSE)');
    document.getElementById('emp-edit-modal').style.display = 'flex';
}

function closeEmpEdit() {
    document.getElementById('emp-edit-modal').style.display = 'none';
}

async function saveEmpEdit() {
    const payload = {
        emp_id:      parseInt(document.getElementById('edit-emp-id').value),
        name:        document.getElementById('edit-name').value,
        role:        document.getElementById('edit-role').value,
        email:       document.getElementById('edit-email').value,
        gender:      document.getElementById('edit-gender').value,
        joiningDate: document.getElementById('edit-joining').value,
        department:  document.getElementById('edit-department').value,
        phone:       document.getElementById('edit-phone').value,
        reportsTo:   document.getElementById('edit-reports-to').value
    };
    try {
        const res = await demoRequest('/update-employee', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        if (res.ok) {
            closeEmpEdit();
            loadEmployees();
        } else {
            alert((await res.json()).message);
        }
    } catch(err) {
        alert('Error connecting to server.');
    }
}

// HOD Dashboard Navigation (Dashboard & Approvals)
function switchHodView(viewName) {
    document.querySelectorAll('#hod-view .admin-nav .nav-item').forEach(btn => btn.classList.remove('active'));
    document.querySelectorAll('#hod-view .hod-view-content').forEach(content => content.classList.remove('active'));

    if(viewName === 'dashboard') {
        document.querySelector('#hod-view .admin-nav .nav-item:nth-child(1)').classList.add('active');
        document.getElementById('hod-dashboard-content').classList.add('active');
        loadHodStats();
    } else if (viewName === 'approvals') {
        document.querySelector('#hod-view .admin-nav .nav-item:nth-child(2)').classList.add('active');
        document.getElementById('hod-approvals-content').classList.add('active');
        loadHodApprovals();
    } else if (viewName === 'apply-leave') {
        document.querySelector('#hod-view .admin-nav .nav-item:nth-child(3)').classList.add('active');
        document.getElementById('hod-apply-content').classList.add('active');
        // Set min date to today
        const todayStr = demoToday();
        document.getElementById('hod-from-date').min = todayStr;
        document.getElementById('hod-to-date').min = todayStr;
            resetHodSubstitutionSlots();
    } else if (viewName === 'my-leaves') {
        document.querySelector('#hod-view .admin-nav .nav-item:nth-child(4)').classList.add('active');
        document.getElementById('hod-history-content').classList.add('active');
        loadLeaveHistory('hod-balance-grid', 'hod-history-list');
    }
}

function handleHodLeaveTypeChange() {
    const type = document.getElementById('hod-leave-type').value;
    document.getElementById('hod-summer-alert').style.display      = type === 'Summer Leave'       ? 'block' : 'none';
    // Hide substitution for 1-hour permission
    document.getElementById('hod-substitution-group').style.display = type === '1-Hour Permission' ? 'none' : '';
    document.getElementById('hod-one-hour-section').style.display = type === '1-Hour Permission' ? 'block' : 'none';
}

function toggleHodHalfDay() {
    const isHalfDay = document.getElementById('hod-half-day').checked;
    const optionsRow = document.getElementById('hod-half-day-options');
    const toDate = document.getElementById('hod-to-date');
    if (isHalfDay) {
        optionsRow.classList.add('visible');
        if (document.getElementById('hod-from-date').value) {
            toDate.value = document.getElementById('hod-from-date').value;
            toDate.readOnly = true;
        }
    } else {
        optionsRow.classList.remove('visible');
        toDate.readOnly = false;
    }
    calcHodDuration();
}

function calcHodDuration() {
    const from = document.getElementById('hod-from-date').value;
    const isHalfDay = document.getElementById('hod-half-day').checked;
    const errBox = document.getElementById('hod-error-notification');
    if (isHalfDay && from) {
        document.getElementById('hod-to-date').value = from;
    }
    if (document.getElementById('hod-leave-type').value === '1-Hour Permission' && from) { document.getElementById('hod-to-date').value=from; document.getElementById('hod-duration').value='1 Hour'; return; }
    const to = document.getElementById('hod-to-date').value;
    if (from && to) {
        const f = new Date(from), t = new Date(to);
        const today = new Date(); today.setHours(0,0,0,0);
        if (from < demoToday() || to < demoToday() || to < from) {
            document.getElementById('hod-error-message').textContent = '❌ Cannot apply leave for past dates.';
            errBox.style.display = 'flex';
            return;
        }
        errBox.style.display = 'none';
        if (isHalfDay) {
            document.getElementById('hod-duration').value = '0.5 Days';
        } else {
            const diff = Math.round((t - f) / (1000 * 60 * 60 * 24)) + 1;
            document.getElementById('hod-duration').value = diff > 0 ? diff + ' Day' + (diff > 1 ? 's' : '') : '0 Days';
        }
    }
}

function buildHodSubSlotHTML(removable = true) {
    const facultyOpts = SUB_FACULTY_OPTIONS.map(n => `<option value="${n}">${n}</option>`).join('');
    const classOpts   = CLASS_OPTIONS.map(c => `<option value="${c}">${c}</option>`).join('');
    const hourOpts    = [1,2,3,4,5,6,7].map(h => `<option value="${h}">Hour ${h}</option>`).join('');
    return `
    <div class="sub-slot" style="background:#0f172a;border:1px solid #334155;border-radius:10px;padding:12px;position:relative;">
        ${removable ? `<button type="button" onclick="this.closest('.sub-slot').remove()" style="position:absolute;top:8px;right:8px;background:none;border:none;color:#ef4444;cursor:pointer;font-size:0.85rem;"><i class="fas fa-times"></i></button>` : ''}
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
            <div>
                <label style="font-size:0.78em;color:#94a3b8;">Faculty</label>
                <select class="input-field select-field substitution-select" style="width:100%;margin-top:3px;">
                    <option value="" disabled selected>Select Faculty</option>
                    ${facultyOpts}
                </select>
            </div>
            <div>
                <label style="font-size:0.78em;color:#94a3b8;">From Date</label>
                <input type="date" class="input-field sub-date" style="width:100%;margin-top:3px;">
            </div>
            <div>
                <label style="font-size:0.78em;color:#94a3b8;">Class</label>
                <select class="input-field select-field sub-class" style="width:100%;margin-top:3px;">
                    <option value="" disabled selected>Select Class</option>
                    ${classOpts}
                </select>
            </div>
            <div>
                <label style="font-size:0.78em;color:#94a3b8;">Hour</label>
                <select class="input-field select-field sub-hour" style="width:100%;margin-top:3px;">
                    <option value="" disabled selected>Select Hour</option>
                    ${hourOpts}
                </select>
            </div>
        </div>
    </div>`;
}

function addHodSubstitutionSlot() {
    document.getElementById('hod-substitution-slots').insertAdjacentHTML('beforeend', buildHodSubSlotHTML(true));
}

function resetHodSubstitutionSlots() {
    const container = document.getElementById('hod-substitution-slots');
    if (container) container.innerHTML = buildHodSubSlotHTML(false);
}

function getHodSubstitutions() {
    const slots = document.querySelectorAll('#hod-substitution-slots .sub-slot');
    return Array.from(slots).map(slot => ({
        faculty: slot.querySelector('.substitution-select').value,
        date:    slot.querySelector('.sub-date').value,
        class:   slot.querySelector('.sub-class').value,
        hour:    slot.querySelector('.sub-hour').value
    })).filter(s => s.faculty);
}

async function submitHodLeave(event) {
    event.preventDefault();
    const btn = document.querySelector('#hod-leave-form .submit-btn');
    const originalText = btn.innerHTML;
    btn.innerHTML = '<i class="fas fa-circle-notch fa-spin"></i> Submitting...';
    btn.style.opacity = '0.8';

    const fromDate  = document.getElementById('hod-from-date').value;
    const toDate    = document.getElementById('hod-to-date').value;
    const leaveType = document.getElementById('hod-leave-type').value;
    const isHalfDay = document.getElementById('hod-half-day').checked;
    const errBox    = document.getElementById('hod-error-notification');

    const today = new Date(); today.setHours(0,0,0,0);
    if (!fromDate || (!toDate && !isHalfDay) || fromDate < demoToday() || (toDate && toDate < fromDate)) {
        document.getElementById('hod-error-message').textContent = '❌ Cannot apply leave for past dates.';
        errBox.style.display = 'flex';
        btn.innerHTML = originalText;
        btn.style.opacity = '1';
        return;
    }

    let session = 'Full Day';
    if (isHalfDay) {
        const sessions = document.getElementsByName('hod-session');
        for (let s of sessions) { if (s.checked) session = s.value; }
    }

    const substitutions = getHodSubstitutions();
    const substitutionText = substitutions.map(s =>
        `${escapeHTML(s.faculty)}${s.date ? ' on '+s.date : ''}${s.class ? ' | '+s.class : ''}${s.hour ? ' | Hour '+s.hour : ''}`
    ).join('; ');

    const formData = {
        user: currentUser.name,
        email: currentUser.email,
        type: leaveType,
        isHalfDay: isHalfDay,
        session: session,
        from: fromDate,
        to: toDate,
        duration: document.getElementById('hod-duration').value,
        substitutions: substitutions,
        reason: document.getElementById('hod-reason').value,
        gender: currentUser.gender,
        joiningDate: currentUser.joiningDate
    };

    try {
        const res = await demoRequest('/apply-leave', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(formData)
        });
        if (res.ok) {
            const resData = await res.json();
            // Demo: no external notifications are sent.

            let msg = `Application Submitted!\nDuration: ${formData.duration}`;
            if (leaveType === 'Academic') {
                msg += `\n\n✅ Academic Leave: NO LOSS OF PAY applies.`;
            } else if (leaveType === '1-Hour Permission') {
                msg += `\n\n⚠️ 1-Hour Permission: Sample limit: 3 per month. Hourly payroll deductions are not simulated.`;
            } else if (resData.isLOP) {
                msg += `\n\n⚠️ LOSS OF PAY\nLOP Days: ${resData.lopDays}\nDeduction: ₹${resData.lopAmount.toLocaleString('en-IN')}`;
            }
            alert(msg);
            document.getElementById('hod-leave-form').reset();
            document.getElementById('hod-duration').value = '0 Days';
            errBox.style.display = 'none';
            resetHodSubstitutionSlots();
            document.getElementById('hod-half-day-options').classList.remove('visible');
        } else {
            throw new Error((await res.json()).message);
        }
    } catch(err) {
        alert(err.message || "Could not submit demo application.");
    }
    btn.innerHTML = originalText;
    btn.style.opacity = '1';
}


/* --- SUBSTITUTION SLOT LOGIC --- */
const SUB_FACULTY_OPTIONS = ['Demo Faculty','Demo Faculty Two','Demo HOD','Demo Deputy HOD'];

const CLASS_OPTIONS = [
    '2nd CSE 1','2nd CSE 2','2nd CSE 3','2nd CSE 4','2nd CSE 5',
    '2nd CSE 6','2nd CSE 7','2nd CSE 8','2nd CSE 9','2nd CSE 10',
    '3rd CSE A','3rd CSE B','3rd CSE C'
];

function buildSubSlotHTML(removable = true) {
    const facultyOpts = SUB_FACULTY_OPTIONS.map(n => `<option value="${n}">${n}</option>`).join('');
    const classOpts   = CLASS_OPTIONS.map(c => `<option value="${c}">${c}</option>`).join('');
    const hourOpts    = [1,2,3,4,5,6,7].map(h => `<option value="${h}">Hour ${h}</option>`).join('');
    return `
    <div class="sub-slot" style="background:#0f172a;border:1px solid #334155;border-radius:10px;padding:12px;position:relative;">
        ${removable ? `<button type="button" onclick="this.closest('.sub-slot').remove()" style="position:absolute;top:8px;right:8px;background:none;border:none;color:#ef4444;cursor:pointer;font-size:0.85rem;"><i class="fas fa-times"></i></button>` : ''}
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
            <div>
                <label style="font-size:0.78em;color:#94a3b8;">Faculty</label>
                <select class="input-field select-field substitution-select" style="width:100%;margin-top:3px;">
                    <option value="" disabled selected>Select Faculty</option>
                    ${facultyOpts}
                </select>
            </div>
            <div>
                <label style="font-size:0.78em;color:#94a3b8;">From Date</label>
                <input type="date" class="input-field sub-date" style="width:100%;margin-top:3px;">
            </div>
            <div>
                <label style="font-size:0.78em;color:#94a3b8;">Class</label>
                <select class="input-field select-field sub-class" style="width:100%;margin-top:3px;">
                    <option value="" disabled selected>Select Class</option>
                    ${classOpts}
                </select>
            </div>
            <div>
                <label style="font-size:0.78em;color:#94a3b8;">Hour</label>
                <select class="input-field select-field sub-hour" style="width:100%;margin-top:3px;">
                    <option value="" disabled selected>Select Hour</option>
                    ${hourOpts}
                </select>
            </div>
        </div>
    </div>`;
}

function addSubstitutionSlot() {
    document.getElementById('substitution-slots').insertAdjacentHTML('beforeend', buildSubSlotHTML(true));
}

function resetSubstitutionSlots() {
    const container = document.getElementById('substitution-slots');
    container.innerHTML = buildSubSlotHTML(false);
}

function getSubstitutions() {
    const slots = document.querySelectorAll('#substitution-slots .sub-slot');
    return Array.from(slots).map(slot => ({
        faculty: slot.querySelector('.substitution-select').value,
        date:    slot.querySelector('.sub-date').value,
        class:   slot.querySelector('.sub-class').value,
        hour:    slot.querySelector('.sub-hour').value
    })).filter(s => s.faculty);
}

/* --- EXISTING LOGIC --- */

function toggleHalfDay() {
    const isHalfDay = document.getElementById('half-day').checked;
    const optionsRow = document.getElementById('half-day-options');
    const toDateInput = document.getElementById('to-date');

    if (isHalfDay) {
        optionsRow.classList.add('visible');
        if(document.getElementById('from-date').value) {
            toDateInput.value = document.getElementById('from-date').value;
            toDateInput.readOnly = true; 
        }
    } else {
        optionsRow.classList.remove('visible');
        toDateInput.readOnly = false;
    }
    calculateDuration();
}

function calculateDuration() {
    const from = document.getElementById('from-date').value;
    const to = document.getElementById('to-date').value;
    const isHalfDay = document.getElementById('half-day').checked;
    
    const durationInput = document.getElementById('duration');
    if (document.getElementById('leave-type').value === '1-Hour Permission' && from) { document.getElementById('to-date').value=from; durationInput.value='1 Hour'; return; }

    if(isHalfDay && from) {
         document.getElementById('to-date').value = from;
    }

    if(from && (to || isHalfDay)) {
        const d1 = new Date(from);
        const d2 = isHalfDay ? new Date(from) : new Date(to);
        
        const diffTime = Math.abs(d2 - d1);
        let diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1; 

        if (isHalfDay) diffDays = 0.5;

        if(d2 < d1) {
            durationInput.value = "Invalid Date";
            durationInput.style.color = "#ef4444";
        } else {
            durationInput.value = `${diffDays} Days`;
            durationInput.style.color = "#ff6a00";
        }
    }
}

async function submitLeave(event) {
    event.preventDefault();
    
    const leaveType = document.getElementById('leave-type').value;
    const fromDate = document.getElementById('from-date').value;
    const toDate = document.getElementById('to-date').value;
    const isHalfDay = document.getElementById('half-day').checked;
    
    // ===== MANDATORY DATES =====
    if (!fromDate) {
        showErrorNotification('❌ From Date is required. Please select a start date.');
        document.getElementById('from-date').focus();
        return;
    }
    if (!toDate && !isHalfDay) {
        showErrorNotification('❌ To Date is required. Please select an end date.');
        document.getElementById('to-date').focus();
        return;
    }
    
    if (!validateDates() || (toDate && toDate < fromDate)) { showErrorNotification("Please select a valid date range."); return; }
    // ===== SPECIAL LEAVE TYPE VALIDATIONS =====
    
    // Maternity Leave - Female only restriction
    if (leaveType === 'Maternity Leave') {
        if (currentUser.gender && currentUser.gender.toLowerCase() !== 'female') {
            showErrorNotification('❌ Maternity Leave is restricted to female staff only. You do not have access to this leave type.');
            return;
        }
    }
    
    // Summer Leave - 2 years service requirement
    if (leaveType === 'Summer Leave') {
        if (currentUser.joiningDate) {
            const joiningDate = new Date(currentUser.joiningDate);
            const today = new Date();
            const yearsWorked = (today - joiningDate) / (1000 * 60 * 60 * 24 * 365.25);
            if (yearsWorked < 2) {
                showErrorNotification(`❌ Summer Leave is available only after 2 years of service. You have ${yearsWorked.toFixed(1)} years of service.`);
                return;
            }
        }
    }
    
    // CL balance pre-check warning
    if (leaveType === 'Casual Leave') {
        try {
            const res = await demoRequest('/get-cl-balance', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: currentUser.email, date: fromDate })
            });
            const bal = await res.json();
            const durationDays = isHalfDay ? 0.5 : (() => {
                const d1 = new Date(fromDate), d2 = new Date(toDate);
                return Math.ceil(Math.abs(d2 - d1) / (1000*60*60*24)) + 1;
            })();
            const lopDays = Math.max(0, durationDays - bal.remaining);
            if (lopDays > 0) {
                const proceed = window.confirm(
                    `⚠️ LOSS OF PAY WARNING\n\n` +
                    `You have ${bal.remaining} CL day(s) remaining for this half-year (${bal.period}).\n` +
                    `This application is for ${durationDays} day(s).\n` +
                    `${lopDays} day(s) will be marked as Loss of Pay.\n\n` +
                    `Do you want to proceed?`
                );
                if (!proceed) return;
            }
        } catch(e) { /* proceed anyway if balance check fails */ }
    }
    
    const btn = document.querySelector('.submit-btn');
    const originalText = btn.innerHTML;
    
    btn.innerHTML = '<i class="fas fa-circle-notch fa-spin"></i> Processing...';
    btn.style.opacity = '0.8';

    let session = "Full Day";
    if (document.getElementById('half-day').checked) {
        const sessions = document.getElementsByName('session');
        for(let s of sessions) {
            if(s.checked) session = s.value;
        }
    }

    // Collect all substitution slots
    const substitutions = getSubstitutions();
    const substitutionText = substitutions.map(s =>
        `${escapeHTML(s.faculty)}${s.date ? ' on '+s.date : ''}${s.class ? ' | '+s.class : ''}${s.hour ? ' | Hour '+s.hour : ''}`
    ).join('; ');

    const formData = {
        user: currentUser.name,
        email: currentUser.email,
        type: leaveType,
        isHalfDay: document.getElementById('half-day').checked,
        session: session,
        from: fromDate,
        to: toDate,
        duration: document.getElementById('duration').value,
        substitutions: substitutions,
        reason: document.getElementById('reason').value,
        gender: currentUser.gender,
        joiningDate: currentUser.joiningDate
    };

    try {
        const res = await demoRequest("/apply-leave", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(formData)
        });

        if(res.ok) {
            const resData = await res.json();
            // Demo: no external notifications are sent.

            let msg = `Application Submitted!\nDuration: ${formData.duration}`;
            
            // Academic leave has NO loss of pay
            if (leaveType === 'Academic') {
                msg += `\n\n✅ Academic Leave: NO LOSS OF PAY applies to this leave type.`;
            }
            // 1-Hour Permission salary cut info
            else if (leaveType === '1-Hour Permission') {
                msg += `\n\n⚠️ 1-HOUR PERMISSION: Sample limit: 3 per month. Hourly payroll deductions are not simulated.`;
            }
            // Regular LOP check
            else if (resData.isLOP) {
                msg += `\n\n⚠️ LOSS OF PAY NOTICE\nLOP Days: ${resData.lopDays}\nDeduction: ₹${resData.lopAmount.toLocaleString('en-IN')}\n(Simulated six-day half-year CL allowance exceeded)`;
            }

            setTimeout(() => {
                alert(msg);
                document.getElementById('leave-form').reset();
                document.getElementById('half-day').checked = false;
                toggleHalfDay();
                document.getElementById('duration').value = "0 Days";
                resetSubstitutionSlots();
                btn.innerHTML = originalText;
                btn.style.opacity = '1';
                switchEmpTab('status');
                closeErrorNotification();
            }, 1000);
        } else {
            throw new Error((await res.json()).message);
        }
    } catch(err) {
        console.error(err);
        showErrorNotification(err.message || "Could not submit demo application.");
        btn.innerHTML = originalText;
        btn.style.opacity = '1';
    }
}

/**
 * Validate email format - must end with @example.test
 */
function validateAdminEmail(email) {
    const validDomain = '@example.test';
    return email.endsWith(validDomain);
}

/**
 * Validate phone number - must be exactly 10 digits
 */
function validatePhoneNumber(phone) {
    const phoneDigits = phone.replace(/\D/g, ''); // Remove all non-digit characters
    return phoneDigits.length === 10;
}

/**
 * Real-time email field validation
 */
function validateEmailField() {
    const emailInput = document.getElementById('new-email');
    const emailError = document.getElementById('email-error');
    const email = emailInput.value.trim();
    
    if (email && !validateAdminEmail(email)) {
        emailError.style.display = 'block';
        emailInput.style.borderColor = '#ef4444';
    } else {
        emailError.style.display = 'none';
        emailInput.style.borderColor = '';
    }
}

/**
 * Real-time phone field validation
 */
function validatePhoneField() {
    const phoneInput = document.getElementById('new-phone');
    const phoneError = document.getElementById('phone-error');
    const phone = phoneInput.value.trim();
    
    if (phone && !validatePhoneNumber(phone)) {
        phoneError.style.display = 'block';
        phoneInput.style.borderColor = '#ef4444';
    } else {
        phoneError.style.display = 'none';
        phoneInput.style.borderColor = '';
    }
}

/**
 * Show error notification for admin form
 */
function showAdminFormError(message) {
    const notification = document.createElement('div');
    notification.className = 'error-notification';
    notification.style.cssText = `
        display: flex;
        align-items: center;
        gap: 10px;
        background: rgba(239, 68, 68, 0.1);
        border: 1px solid #ef4444;
        border-radius: 8px;
        padding: 12px 16px;
        margin-bottom: 16px;
        color: #fca5a5;
        font-size: 0.9em;
    `;
    notification.innerHTML = `
        <i class="fas fa-exclamation-circle"></i>
        <span>${escapeHTML(message)}</span>
        <button type="button" onclick="this.parentElement.remove()" style="background:none;border:none;color:#fca5a5;cursor:pointer;font-size:1.2em;margin-left:auto;">&times;</button>
    `;
    
    const formContainer = document.querySelector('.add-user-form-container');
    const existingError = formContainer.querySelector('.error-notification');
    if (existingError) {
        existingError.remove();
    }
    formContainer.insertBefore(notification, formContainer.firstChild);
    notification.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

async function submitAddUser(event) {
    event.preventDefault();
    
    const email = document.getElementById('new-email').value.trim();
    const phone = document.getElementById('new-phone').value.trim();
    
    // Validate email
    if (email && !validateAdminEmail(email)) {
        showAdminFormError('❌ Invalid email! Email must end with @example.test');
        return;
    }
    
    // Validate phone number
    if (phone && !validatePhoneNumber(phone)) {
        showAdminFormError('❌ Invalid phone number! Phone number must be exactly 10 digits.');
        return;
    }
    
    const btn = document.querySelector('#add-user-form .submit-btn');
    const originalText = btn.innerHTML;
    btn.innerHTML = '<i class="fas fa-circle-notch fa-spin"></i> Adding...';

    const payload = {
        name:        document.getElementById('new-name').value,
        email:       email,
        role:        document.getElementById('new-designation').value,
        designation: document.getElementById('new-designation').value,
        department:  document.getElementById('new-dept').value,
        gender:      document.getElementById('new-gender').value,
        reportsTo:   document.getElementById('new-reports-to').value,
        phone:       phone,
        joiningDate: document.getElementById('new-joining').value,
    };

    try {
        const res = await demoRequest('/add-employee', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        const data = await res.json();
        if (res.ok) {
            alert(`Faculty added successfully!\nEmployee ID: ${data.emp_id}\nDemo email: ${payload.email}`);
            document.getElementById('add-user-form').reset();
            // Clear error states
            const errorNotif = document.querySelector('.add-user-form-container .error-notification');
            if (errorNotif) errorNotif.remove();
            document.getElementById('email-error').style.display = 'none';
            document.getElementById('phone-error').style.display = 'none';
            document.getElementById('new-email').style.borderColor = '';
            document.getElementById('new-phone').style.borderColor = '';
        } else {
            showAdminFormError('Error: ' + data.message);
        }
    } catch(err) {
        showAdminFormError('Could not save fictional staff.');
    }
    btn.innerHTML = originalText;
}

function handleLogout() {
    currentUser = { name: '', role: '', email: '' };
    window.location.reload();
}

/* --- DYNAMIC DATA LOADERS --- */

async function loadLeaveHistory(balanceGridId, listId) {
    const balanceGrid = document.getElementById(balanceGridId);
    const listEl = document.getElementById(listId);
    balanceGrid.innerHTML = '<div style="padding:16px;color:#64748b;text-align:center;">Loading balances...</div>';
    listEl.innerHTML = '<div style="padding:30px;color:#64748b;text-align:center;">Loading history...</div>';

    try {
        const [summaryRes, historyRes] = await Promise.all([
            demoRequest('/get-leave-summary', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: currentUser.email })
            }),
            demoRequest('/get-my-leaves', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: currentUser.email })
            })
        ]);
        const summary = await summaryRes.json();
        const leaves  = await historyRes.json();

        // --- Balance Grid ---
        const typeMap = {};
        (summary.byType || []).forEach(t => { typeMap[t._id] = { days: t.days, count: t.count }; });
        const clPct = Math.min(100, Math.round((summary.cl.used / summary.cl.total) * 100));
        const clColor = summary.cl.remaining === 0 ? '#ef4444' : summary.cl.remaining <= 2 ? '#f59e0b' : '#10b981';

        balanceGrid.innerHTML = `
        <div class="balance-summary-grid-inner">
            <!-- CL Balance card -->
            <div class="bal-card bal-card-cl">
                <div class="bal-card-icon"><i class="fas fa-calendar-check"></i></div>
                <div class="bal-card-body">
                    <div class="bal-card-title">Casual Leave</div>
                    <div class="bal-card-sub">This half-year (${summary.cl.period})</div>
                    <div class="bal-progress-track">
                        <div class="bal-progress-fill" style="width:${clPct}%;background:${clColor};"></div>
                    </div>
                    <div class="bal-card-nums">
                        <span style="color:${clColor};font-size:1.5rem;font-weight:700;">${summary.cl.remaining}</span>
                        <span style="color:#64748b;font-size:0.82rem;"> / ${summary.cl.total} remaining</span>
                        <span style="color:#475569;font-size:0.78rem;margin-left:8px;">(${summary.cl.used} used)</span>
                    </div>
                </div>
            </div>
            <!-- Status summary -->
            <div class="bal-card bal-card-status">
                <div class="bal-card-icon"><i class="fas fa-layer-group"></i></div>
                <div class="bal-card-body">
                    <div class="bal-card-title">All Leaves</div>
                    <div class="bal-card-sub">Overall summary</div>
                    <div class="bal-status-row">
                        <div class="bal-status-chip approved"><i class="fas fa-check"></i> ${summary.status.approved} Approved</div>
                        <div class="bal-status-chip pending"><i class="fas fa-clock"></i> ${summary.status.pending} Pending</div>
                        <div class="bal-status-chip rejected"><i class="fas fa-times"></i> ${summary.status.rejected} Rejected</div>
                    </div>
                </div>
            </div>
            <!-- Leave type breakdown -->
            ${ Object.entries(typeMap).map(([type, info]) => `
            <div class="bal-card bal-card-type">
                <div class="bal-card-icon" style="font-size:0.9rem;color:#818cf8;"><i class="fas fa-tag"></i></div>
                <div class="bal-card-body">
                    <div class="bal-card-title">${escapeHTML(type)}</div>
                    <div class="bal-card-sub">${info.count} application${info.count !== 1 ? 's' : ''}</div>
                    <div class="bal-card-nums"><span style="color:#818cf8;font-size:1.4rem;font-weight:700;">${info.days}</span><span style="color:#64748b;font-size:0.82rem;"> days used</span></div>
                </div>
            </div>`).join('') }
        </div>`;

        // --- History List ---
        if (!leaves.length) {
            listEl.innerHTML = '<div style="padding:30px;color:#64748b;text-align:center;">No leave applications yet.</div>';
            return;
        }
        listEl.innerHTML = leaves.map(l => {
            const statusClass = l.status === 'Approved' ? 'approved' : l.status === 'Rejected' ? 'rejected' : 'pending';
            const badgeLabel  = l.status === 'Pending' ? 'In Progress' : l.status;
            const subText = l.substitutions && l.substitutions.length
                ? l.substitutions.map(s => `${escapeHTML(s.faculty)}${s.class?' | '+escapeHTML(s.class):''}${s.hour?' | Hr '+escapeHTML(s.hour):''}`).join('<br>')
                : 'None';
            const lopBadge = l.isLOP ? `<span style="background:#7f1d1d;color:#fca5a5;padding:2px 7px;border-radius:4px;font-size:0.75em;margin-left:6px;">LOP ₹${l.lopAmount.toLocaleString('en-IN')}</span>` : '';
            return `<div class="status-card ${statusClass}">
                <div class="sc-header">
                    <span class="sc-type">${escapeHTML(l.type)}${lopBadge}</span>
                    <span class="sc-badge ${statusClass}">${badgeLabel}</span>
                </div>
                <div class="sc-dates"><i class="far fa-calendar"></i> ${escapeHTML(l.from)}${l.from !== l.to ? ' — '+escapeHTML(l.to) : ''} (${escapeHTML(l.duration)})</div>
                <div class="sc-reason">"${escapeHTML(l.reason)}"</div>
                ${l.substitutions && l.substitutions.length ? `<div style="font-size:0.8em;color:#94a3b8;margin-top:6px;"><i class="fas fa-user-friends" style="margin-right:4px;"></i>${subText}</div>` : ''}
            </div>`;
        }).join('');
    } catch(err) {
        balanceGrid.innerHTML = '';
        listEl.innerHTML = '<div style="padding:20px;color:#ef4444;">Error loading data.</div>';
    }
}

async function loadMyLeaves() {
    const container = document.getElementById('my-leaves-list');
    container.innerHTML = '<div style="padding:30px;color:#64748b;text-align:center;">Loading...</div>';
    try {
        const res = await demoRequest('/get-my-leaves', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: currentUser.email })
        });
        const leaves = await res.json();
        if (!leaves.length) {
            container.innerHTML = '<div style="padding:30px;color:#64748b;text-align:center;">No leave applications yet.</div>';
            return;
        }
        container.innerHTML = leaves.map(l => {
            const statusClass = l.status === 'Approved' ? 'approved' : l.status === 'Rejected' ? 'rejected' : 'pending';
            const badgeLabel  = l.status === 'Pending' ? 'In Progress' : l.status;
            const subText = l.substitutions && l.substitutions.length
                ? l.substitutions.map(s => `${escapeHTML(s.faculty)}${s.class?' | '+escapeHTML(s.class):''}${s.hour?' | Hr '+escapeHTML(s.hour):''}`).join('<br>')
                : 'None';
            const lopBadge = l.isLOP ? `<span style="background:#7f1d1d;color:#fca5a5;padding:2px 7px;border-radius:4px;font-size:0.75em;margin-left:6px;">LOP ₹${l.lopAmount.toLocaleString('en-IN')}</span>` : '';
            return `<div class="status-card ${statusClass}">
                <div class="sc-header">
                    <span class="sc-type">${escapeHTML(l.type)}${lopBadge}</span>
                    <span class="sc-badge ${statusClass}">${badgeLabel}</span>
                </div>
                <div class="sc-dates"><i class="far fa-calendar"></i> ${escapeHTML(l.from)}${l.from !== l.to ? ' — '+escapeHTML(l.to) : ''} (${escapeHTML(l.duration)})</div>
                <div class="sc-reason">"${escapeHTML(l.reason)}"</div>
                ${l.substitutions && l.substitutions.length ? `<div style="font-size:0.8em;color:#94a3b8;margin-top:6px;"><i class="fas fa-user-friends" style="margin-right:4px;"></i>${subText}</div>` : ''}
            </div>`;
        }).join('');
    } catch(err) {
        container.innerHTML = '<div style="padding:20px;color:#ef4444;">Error loading leaves.</div>';
    }
}

async function loadHodApprovals() {
    const grid = document.getElementById('hod-approvals-grid');
    grid.innerHTML = '<div style="padding:30px;color:#64748b;text-align:center;">Loading...</div>';
    try {
        const res = await demoRequest(`/get-pending-leaves?excludeEmail=${encodeURIComponent(currentUser.email)}`);
        const leaves = await res.json();
        if (!leaves.length) {
            grid.innerHTML = '<div style="padding:30px;color:#64748b;text-align:center;">No pending approvals.</div>';
            return;
        }
        grid.innerHTML = leaves.map(l => {
            const initials = l.emp_name.split(' ').map(w=>w[0]).join('').substring(0,2).toUpperCase();
            const typeShort = { 'Casual Leave':'CL','Medical Leave':'ML','On Duty':'OD','Earned Leave':'EL' }[l.type] || l.type.substring(0,2).toUpperCase();
            const subText = l.substitutions && l.substitutions.length
                ? l.substitutions.map(s=>`<div style="font-size:0.8em;color:#94a3b8;">${escapeHTML(s.faculty)}${s.class?' | '+escapeHTML(s.class):''}${s.hour?' | Hr '+escapeHTML(s.hour):''}</div>`).join('')
                : '<div style="font-size:0.8em;color:#475569;">None specified</div>';
            const lopBadge = l.isLOP ? `<div style="background:#7f1d1d;color:#fca5a5;padding:3px 8px;border-radius:4px;font-size:0.78em;margin-top:4px;">⚠️ LOP: ₹${l.lopAmount.toLocaleString('en-IN')}</div>` : '';
            return `<div class="request-card" id="req-${l._id}">
                <div class="req-header">
                    <div class="user-info">
                        <div class="avatar">${escapeHTML(initials)}</div>
                        <div><h3>${escapeHTML(l.emp_name)}</h3><span class="dept">${escapeHTML(l.emp_email)}</span></div>
                    </div>
                    <div class="req-badge ${typeShort.toLowerCase()}">${typeShort}</div>
                </div>
                <div class="req-body">
                    <div class="date-row"><i class="far fa-calendar-alt"></i><span>${escapeHTML(l.from)}${l.from!==l.to?' — '+escapeHTML(l.to):''} (${escapeHTML(l.duration)})</span></div>
                    <p class="reason-text">"${escapeHTML(l.reason)}"</p>
                    <div style="margin-top:6px;"><strong style="font-size:0.82em;color:#94a3b8;">Substitution:</strong>${subText}</div>
                    ${lopBadge}
                </div>
                <div class="req-actions">
                    <button class="action-btn reject" onclick="hodAction('${l._id}','Rejected')"><i class="fas fa-times"></i> Reject</button>
                    <button class="action-btn approve" onclick="hodAction('${l._id}','Approved')"><i class="fas fa-check"></i> Approve</button>
                </div>
            </div>`;
        }).join('');
    } catch(err) {
        grid.innerHTML = '<div style="padding:20px;color:#ef4444;">Error loading approvals.</div>';
    }
}

async function hodAction(leaveId, status) {
    try {
        const response = await demoRequest('/update-leave-status', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ leaveId, status })
        });
        if (!response.ok) throw new Error((await response.json()).message);
        document.getElementById(`req-${leaveId}`).remove();
        loadHodStats();
        const remaining = document.querySelectorAll('#hod-approvals-grid .request-card').length;
        if (!remaining) document.getElementById('hod-approvals-grid').innerHTML = '<div style="padding:30px;color:#64748b;text-align:center;">No pending approvals.</div>';
    } catch(err) { alert('Error updating status.'); }
}

async function loadHodStats() {
    try {
        const res = await demoRequest('/get-hod-stats');
        const stats = await res.json();
        const vals = document.querySelectorAll('#hod-dashboard-content .stat-value');
        if (vals[0]) vals[0].innerText = stats.pending;
        if (vals[1]) vals[1].innerText = stats.approvedMonth;
        if (vals[2]) vals[2].innerText = stats.onLeaveToday;
    } catch(err) { console.warn('Stats load failed'); }
}

async function loadAdminDashboard() {
    const today = new Date();
    const label = document.getElementById('today-date-label');
    if (label) label.innerText = today.toDateString();

    // Today absent
    const aTbody = document.getElementById('today-absent-tbody');
    try {
        const res = await demoRequest('/get-today-absent');
        const absent = await res.json();
        if (!absent.length) {
            aTbody.innerHTML = '<tr><td colspan="5" style="padding:16px;color:#64748b;text-align:center;">No faculty on leave today.</td></tr>';
        } else {
            aTbody.innerHTML = absent.map(l => {
                const subText = l.substitutions && l.substitutions.length
                    ? l.substitutions.map(s=>`${escapeHTML(s.faculty)}${s.class?' | '+escapeHTML(s.class):''}${s.hour?' | Hr '+escapeHTML(s.hour):''}`).join('<br>')
                    : '—';
                const lopCell = l.isLOP
                    ? `<span style="color:#fca5a5;">₹${l.lopAmount.toLocaleString('en-IN')}</span>`
                    : '<span style="color:#10b981;">—</span>';
                return `<tr style="border-bottom:1px solid #1e293b;">
                    <td style="padding:10px 8px;font-weight:600;color:white;">${escapeHTML(l.emp_name)}</td>
                    <td style="padding:10px 8px;">${escapeHTML(l.type)}</td>
                    <td style="padding:10px 8px;">${escapeHTML(l.from)}${l.from!==l.to?' — '+escapeHTML(l.to):''}</td>
                    <td style="padding:10px 8px;font-size:0.85em;color:#94a3b8;">${subText}</td>
                    <td style="padding:10px 8px;">${lopCell}</td>
                </tr>`;
            }).join('');
        }
    } catch(err) {
        aTbody.innerHTML = '<tr><td colspan="5" style="padding:16px;color:#ef4444;">Error loading data.</td></tr>';
    }

    // LOP records
    const lTbody = document.getElementById('lop-tbody');
    try {
        const res2 = await demoRequest('/get-lop-records');
        const lops = await res2.json();
        if (!lops.length) {
            lTbody.innerHTML = '<tr><td colspan="5" style="padding:16px;color:#64748b;text-align:center;">No LOP records.</td></tr>';
        } else {
            lTbody.innerHTML = lops.map(l => `
                <tr style="border-bottom:1px solid #1e293b;">
                    <td style="padding:10px 8px;font-weight:600;color:white;">${escapeHTML(l.emp_name)}</td>
                    <td style="padding:10px 8px;">${escapeHTML(l.from)}${l.from!==l.to?' — '+escapeHTML(l.to):''}</td>
                    <td style="padding:10px 8px;color:#f59e0b;">${l.lopDays}</td>
                    <td style="padding:10px 8px;color:#fca5a5;font-weight:600;">₹${l.lopAmount.toLocaleString('en-IN')}</td>
                    <td style="padding:10px 8px;"><span style="background:${l.status==='Approved'?'#14532d':'#1e3a5f'};color:${l.status==='Approved'?'#4ade80':'#60a5fa'};padding:2px 8px;border-radius:4px;font-size:0.8em;">${l.status}</span></td>
                </tr>`).join('');
        }
    } catch(err) {
        lTbody.innerHTML = '<tr><td colspan="5" style="padding:16px;color:#ef4444;">Error loading LOP data.</td></tr>';
    }
}

document.getElementById('auth-modal').addEventListener('click', (e) => {
    if(e.target.id === 'auth-modal') toggleModal(false);
});
