window.visitorData = {
    role: '',
    context: '',
    name: '',
    email: ''
};

// Extract redirect param or default to /home
const urlParams = new URLSearchParams(window.location.search);
const redirectTarget = urlParams.get('redirect') || '/home';

window.proceedToTarget = function() {
    const transitionOverlay = document.getElementById('page-transition');
    if(transitionOverlay) transitionOverlay.classList.add('active');
    setTimeout(() => {
        window.location.href = redirectTarget;
    }, 800);
};

const skipTerminalBtn = document.getElementById('skip-terminal-btn');
if (skipTerminalBtn) {
    skipTerminalBtn.addEventListener('click', () => {
        // Remember that they skipped so they aren't bothered again
        localStorage.setItem('visitorAuth', JSON.stringify({ role: 'Guest', name: '', context: '', email: '' }));
        window.proceedToTarget();
    });
}

window.handleRoleChange = function() {
    const roleSelect = document.getElementById('visitor-role');
    const contextInput = document.getElementById('visitor-context');
    const dynamicQText = document.getElementById('dynamic-q-text');
    const container = document.getElementById('dynamic-context-container');
    
    const role = roleSelect.value;
    
    if (role === 'recruiter') {
        dynamicQText.innerHTML = '<span class="prompt-symbol">root@keven:~$</span> Which company are you hiring for?';
        contextInput.placeholder = "e.g., Google, Tesla...";
        container.style.display = 'block';
    } else if (role === 'student') {
        dynamicQText.innerHTML = '<span class="prompt-symbol">root@keven:~$</span> Which university/college do you attend?';
        contextInput.placeholder = "e.g., MIT, Stanford...";
        container.style.display = 'block';
    } else if (role === 'developer') {
        dynamicQText.innerHTML = '<span class="prompt-symbol">root@keven:~$</span> What is your primary tech stack?';
        contextInput.placeholder = "e.g., React & Node.js...";
        container.style.display = 'block';
    } else {
        container.style.display = 'none';
        contextInput.value = '';
    }
};

window.submitTerminalForm = function() {
    const role = document.getElementById('visitor-role').value;
    
    if (!role) {
        alert("Please select a role to proceed, or click Skip.");
        return;
    }
    
    window.visitorData.role = role;
    window.visitorData.context = document.getElementById('visitor-context').value || 'Not provided';
    window.visitorData.name = document.getElementById('visitor-name').value || ""; // leave empty if not provided
    window.visitorData.email = document.getElementById('visitor-email').value || "Not provided";
    
    document.getElementById('single-page-form').style.display = 'none';
    document.getElementById('terminal-loading').style.display = 'block';
    
    localStorage.setItem('visitorAuth', JSON.stringify(window.visitorData));
    
    fetch('https://formspree.io/f/xqejpvol', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            subject: "New Visitor Authentication",
            role: window.visitorData.role,
            context: window.visitorData.context,
            name: window.visitorData.name || "Anonymous",
            email: window.visitorData.email,
            _replyto: window.visitorData.email !== "Not provided" ? window.visitorData.email : "visitor@kevenportfolio.com"
        })
    }).catch(e => console.log(e));
    
    setTimeout(() => {
        window.proceedToTarget();
    }, 1500);
};
