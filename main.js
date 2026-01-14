const { app, BrowserWindow, ipcMain } = require('electron');
const { spawn } = require('child_process');
const path = require('path');

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false
    }
  });

  mainWindow.loadFile('index.html');

  // Open DevTools in development (optional)
  // mainWindow.webContents.openDevTools();
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// Handle executable launch requests from renderer
ipcMain.on('launch-exe', (event, { exePath, args = [], tabId }) => {
  try {
    // Launch the executable with arguments
    const process = spawn(exePath, args, {
      detached: true,
      stdio: 'ignore'
    });
    
    process.unref();
    
    // Send success response back to renderer
    event.reply('exe-launched', { tabId, success: true });
  } catch (error) {
    console.error('Error launching executable:', error);
    event.reply('exe-launched', { tabId, success: false, error: error.message });
  }
});
