let tabCounter = 0;
let tabs = new Map(); // Map to store tab data: tabId -> { url, title, element, webview }

// Initialize menu items
document.addEventListener('DOMContentLoaded', () => {
    const menuItems = document.querySelectorAll('.menu-item');
    
    menuItems.forEach((item, index) => {
        item.addEventListener('click', () => {
            // Remove active class from all menu items
            menuItems.forEach(mi => mi.classList.remove('active'));
            // Add active class to clicked item
            item.classList.add('active');
            
            // Get the URL from data attribute
            const url = item.getAttribute('data-url');
            const title = item.querySelector('.menu-text').textContent;
            
            // Open or focus tab for this webview
            openTab(title, url);
        });
    });
});

function openTab(title, url) {
    // Check if tab already exists for this URL
    let existingTab = null;
    tabs.forEach((tabData, tabId) => {
        if (tabData.url === url) {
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
    
    // Create tab panel with webview
    const tabPanel = document.createElement('div');
    tabPanel.className = 'tab-panel';
    tabPanel.id = `tab-panel-${tabId}`;
    
    // Create webview element
    const webview = document.createElement('webview');
    webview.id = `webview-${tabId}`;
    webview.src = url;
    webview.setAttribute('allowpopups', 'true');
    webview.setAttribute('webpreferences', 'contextIsolation=no,nodeIntegration=yes');
    webview.style.width = '100%';
    webview.style.height = '100%';
    
    // Create loading indicator
    const loadingDiv = document.createElement('div');
    loadingDiv.className = 'webview-loading';
    loadingDiv.innerHTML = `
        <div class="program-status loading">
            <div class="status-icon">⏳</div>
            <div class="status-message">Loading ${title}...</div>
        </div>
    `;
    
    tabPanel.appendChild(loadingDiv);
    tabPanel.appendChild(webview);
    
    // Add to DOM
    tabBar.appendChild(tabButton);
    tabContent.appendChild(tabPanel);
    
    // Store tab data
    tabs.set(tabId, {
        url: url,
        title: title,
        element: tabButton,
        panel: tabPanel,
        webview: webview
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
    
    // Handle webview events
    webview.addEventListener('did-finish-load', () => {
        const loadingDiv = tabPanel.querySelector('.webview-loading');
        if (loadingDiv) {
            loadingDiv.style.display = 'none';
        }
    });
    
    webview.addEventListener('did-fail-load', (event) => {
        const loadingDiv = tabPanel.querySelector('.webview-loading');
        if (loadingDiv) {
            loadingDiv.innerHTML = `
                <div class="program-status error">
                    <div class="status-icon">✗</div>
                    <div class="status-message">Failed to load ${title}</div>
                    <div style="margin-top: 10px; font-size: 12px; color: #7f8c8d;">
                        Error: ${event.errorDescription || 'Unknown error'}
                    </div>
                </div>
            `;
        }
    });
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
        
        // Focus the webview when tab becomes active
        const tabData = tabs.get(tabId);
        if (tabData && tabData.webview) {
            tabData.webview.focus();
        }
    }
}

function closeTab(tabId) {
    const tabData = tabs.get(tabId);
    if (!tabData) return;
    
    // Destroy webview before removing
    if (tabData.webview) {
        try {
            tabData.webview.remove();
        } catch (e) {
            console.error('Error removing webview:', e);
        }
    }
    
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
