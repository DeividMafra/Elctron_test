const { ipcRenderer } = require('electron');

let tabCounter = 0;
let tabs = new Map(); // Map to store tab data: tabId -> { exePath, args, title, element }

// Initialize menu items
document.addEventListener('DOMContentLoaded', () => {
    const menuItems = document.querySelectorAll('.menu-item');
    
    menuItems.forEach((item, index) => {
        item.addEventListener('click', () => {
            // Remove active class from all menu items
            menuItems.forEach(mi => mi.classList.remove('active'));
            // Add active class to clicked item
            item.classList.add('active');
            
            // Get the executable path and arguments from data attributes
            const exePath = item.getAttribute('data-exe');
            const argsJson = item.getAttribute('data-args') || '[]';
            let args = [];
            try {
                args = JSON.parse(argsJson);
            } catch (e) {
                console.error('Error parsing args:', e);
            }
            const title = item.querySelector('.menu-text').textContent;
            
            // Open or focus tab for this program
            openTab(title, exePath, args);
        });
    });
});

function openTab(title, exePath, args = []) {
    // Check if tab already exists for this program
    let existingTab = null;
    tabs.forEach((tabData, tabId) => {
        if (tabData.exePath === exePath && JSON.stringify(tabData.args) === JSON.stringify(args)) {
            existingTab = tabId;
        }
    });
    
    if (existingTab) {
        // Focus existing tab
        switchToTab(existingTab);
        return;
    }
    
    // Create new tab
    const tabId = `tab-${++tabCounter}`;
    const tabBar = document.getElementById('tabBar');
    const tabContent = document.getElementById('tabContent');
    
    // Hide welcome message if it exists
    const welcomeMsg = tabContent.querySelector('.welcome-message');
    if (welcomeMsg) {
        welcomeMsg.style.display = 'none';
    }
    
    // Create tab button
    const tabButton = document.createElement('div');
    tabButton.className = 'tab';
    tabButton.id = `tab-btn-${tabId}`;
    tabButton.innerHTML = `
        <span class="tab-title">${title}</span>
        <span class="tab-close" data-tab-id="${tabId}">×</span>
    `;
    
    // Create tab panel
    const tabPanel = document.createElement('div');
    tabPanel.className = 'tab-panel';
    tabPanel.id = `tab-panel-${tabId}`;
    tabPanel.innerHTML = `
        <div class="tab-panel-content">
            <div class="program-status loading">
                <div class="status-icon">⏳</div>
                <div class="status-message">Launching ${title}...</div>
            </div>
        </div>
    `;
    
    // Add to DOM
    tabBar.appendChild(tabButton);
    tabContent.appendChild(tabPanel);
    
    // Store tab data
    tabs.set(tabId, {
        exePath: exePath,
        args: args,
        title: title,
        element: tabButton,
        panel: tabPanel
    });
    
    // Set as active
    switchToTab(tabId);
    
    // Add click handlers
    tabButton.addEventListener('click', (e) => {
        if (e.target.classList.contains('tab-close')) {
            e.stopPropagation();
            closeTab(e.target.getAttribute('data-tab-id'));
        } else {
            switchToTab(tabId);
        }
    });
    
    // Launch the executable
    launchExecutable(exePath, args, tabId, title);
}

function switchToTab(tabId) {
    // Remove active class from all tabs
    document.querySelectorAll('.tab').forEach(tab => tab.classList.remove('active'));
    document.querySelectorAll('.tab-panel').forEach(panel => panel.classList.remove('active'));
    
    // Add active class to selected tab
    const tabButton = document.getElementById(`tab-btn-${tabId}`);
    const tabPanel = document.getElementById(`tab-panel-${tabId}`);
    
    if (tabButton && tabPanel) {
        tabButton.classList.add('active');
        tabPanel.classList.add('active');
    }
}

function closeTab(tabId) {
    const tabData = tabs.get(tabId);
    if (!tabData) return;
    
    // Remove from DOM
    tabData.element.remove();
    tabData.panel.remove();
    
    // Remove from map
    tabs.delete(tabId);
    
    // If no tabs left, show welcome message
    if (tabs.size === 0) {
        const tabContent = document.getElementById('tabContent');
        const welcomeMsg = tabContent.querySelector('.welcome-message');
        if (welcomeMsg) {
            welcomeMsg.style.display = 'flex';
        }
    } else {
        // Switch to another tab if available
        const remainingTabs = Array.from(tabs.keys());
        if (remainingTabs.length > 0) {
            switchToTab(remainingTabs[remainingTabs.length - 1]);
        }
    }
}

function launchExecutable(exePath, args, tabId, title) {
    // Launch via IPC with predefined path and arguments
    ipcRenderer.send('launch-exe', { exePath: exePath, args: args, tabId: tabId });
}

function updateTabStatus(tabId, status, message) {
    const tabData = tabs.get(tabId);
    if (!tabData) return;
    
    const panelContent = tabData.panel.querySelector('.tab-panel-content');
    let statusClass = 'loading';
    let icon = '⏳';
    
    if (status === 'success') {
        statusClass = 'success';
        icon = '✓';
    } else if (status === 'error') {
        statusClass = 'error';
        icon = '✗';
    }
    
    panelContent.innerHTML = `
        <div class="program-status ${statusClass}">
            <div class="status-icon">${icon}</div>
            <div class="status-message">${message}</div>
            <div style="margin-top: 20px; font-size: 14px; color: #7f8c8d;">
                Program: ${tabData.exePath}
                ${tabData.args && tabData.args.length > 0 ? '<br>Arguments: ' + tabData.args.join(' ') : ''}
            </div>
        </div>
    `;
}

// Listen for IPC responses
ipcRenderer.on('exe-launched', (event, { tabId, success, error }) => {
    const tabData = tabs.get(tabId);
    if (!tabData) return;
    
    if (success) {
        updateTabStatus(tabId, 'success', `${tabData.title} launched successfully`);
    } else {
        updateTabStatus(tabId, 'error', `Failed to launch: ${error || 'Unknown error'}`);
    }
});
