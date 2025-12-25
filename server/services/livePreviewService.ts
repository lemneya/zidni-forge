/**
 * LIVE PREVIEW SERVICE
 * 
 * Manages live preview sessions for web applications using WebContainers.
 * Provides hot reload, device frame selection, and error overlay.
 */

import * as db from "../db";

// Types
export interface PreviewFile {
  path: string;
  content: string;
}

export interface PreviewConfig {
  framework: "react" | "vue" | "vanilla" | "nextjs";
  deviceType: "desktop" | "tablet" | "mobile";
  viewportWidth?: number;
  viewportHeight?: number;
}

export interface DeviceFrame {
  name: string;
  type: "desktop" | "tablet" | "mobile";
  width: number;
  height: number;
  userAgent?: string;
}

export interface PreviewSession {
  id: number;
  userId: number;
  status: "initializing" | "installing" | "building" | "running" | "error" | "stopped";
  containerId?: string;
  containerUrl?: string;
  framework: string;
  deviceType: string;
  viewportWidth: number;
  viewportHeight: number;
  hasErrors: boolean;
  errorOverlay?: string;
}

// Device presets
export const DEVICE_FRAMES: DeviceFrame[] = [
  // Desktop
  { name: "Desktop HD", type: "desktop", width: 1920, height: 1080 },
  { name: "Desktop", type: "desktop", width: 1440, height: 900 },
  { name: "Laptop", type: "desktop", width: 1280, height: 800 },
  
  // Tablet
  { name: "iPad Pro 12.9\"", type: "tablet", width: 1024, height: 1366 },
  { name: "iPad", type: "tablet", width: 768, height: 1024 },
  { name: "iPad Mini", type: "tablet", width: 744, height: 1133 },
  { name: "Surface Pro", type: "tablet", width: 912, height: 1368 },
  
  // Mobile
  { name: "iPhone 15 Pro Max", type: "mobile", width: 430, height: 932, userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)" },
  { name: "iPhone 15 Pro", type: "mobile", width: 393, height: 852, userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)" },
  { name: "iPhone SE", type: "mobile", width: 375, height: 667, userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)" },
  { name: "Samsung Galaxy S23", type: "mobile", width: 360, height: 780, userAgent: "Mozilla/5.0 (Linux; Android 13; SM-S911B)" },
  { name: "Pixel 7", type: "mobile", width: 412, height: 915, userAgent: "Mozilla/5.0 (Linux; Android 13; Pixel 7)" },
];

// Framework templates for preview
const FRAMEWORK_TEMPLATES: Record<string, { 
  packageJson: string; 
  indexHtml: string;
  entryFile: string;
  buildCommand: string;
  devCommand: string;
}> = {
  react: {
    packageJson: JSON.stringify({
      name: "preview-app",
      private: true,
      version: "0.0.0",
      type: "module",
      scripts: {
        dev: "vite",
        build: "vite build",
        preview: "vite preview"
      },
      dependencies: {
        react: "^18.2.0",
        "react-dom": "^18.2.0"
      },
      devDependencies: {
        "@vitejs/plugin-react": "^4.0.0",
        vite: "^5.0.0"
      }
    }, null, 2),
    indexHtml: `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Preview</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.jsx"></script>
  </body>
</html>`,
    entryFile: "src/main.jsx",
    buildCommand: "npm run build",
    devCommand: "npm run dev"
  },
  vue: {
    packageJson: JSON.stringify({
      name: "preview-app",
      private: true,
      version: "0.0.0",
      type: "module",
      scripts: {
        dev: "vite",
        build: "vite build"
      },
      dependencies: {
        vue: "^3.3.0"
      },
      devDependencies: {
        "@vitejs/plugin-vue": "^4.0.0",
        vite: "^5.0.0"
      }
    }, null, 2),
    indexHtml: `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Preview</title>
  </head>
  <body>
    <div id="app"></div>
    <script type="module" src="/src/main.js"></script>
  </body>
</html>`,
    entryFile: "src/main.js",
    buildCommand: "npm run build",
    devCommand: "npm run dev"
  },
  vanilla: {
    packageJson: JSON.stringify({
      name: "preview-app",
      private: true,
      version: "0.0.0",
      type: "module",
      scripts: {
        dev: "vite",
        build: "vite build"
      },
      devDependencies: {
        vite: "^5.0.0"
      }
    }, null, 2),
    indexHtml: `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Preview</title>
  </head>
  <body>
    <div id="app"></div>
    <script type="module" src="/main.js"></script>
  </body>
</html>`,
    entryFile: "main.js",
    buildCommand: "npm run build",
    devCommand: "npm run dev"
  },
  nextjs: {
    packageJson: JSON.stringify({
      name: "preview-app",
      private: true,
      version: "0.0.0",
      scripts: {
        dev: "next dev",
        build: "next build",
        start: "next start"
      },
      dependencies: {
        next: "^14.0.0",
        react: "^18.2.0",
        "react-dom": "^18.2.0"
      }
    }, null, 2),
    indexHtml: "",
    entryFile: "pages/index.js",
    buildCommand: "npm run build",
    devCommand: "npm run dev"
  }
};

/**
 * Create a new preview session
 */
export async function createPreviewSession(
  userId: number,
  config: PreviewConfig,
  historyId?: number,
  sessionId?: number
): Promise<number> {
  const device = DEVICE_FRAMES.find(d => d.type === config.deviceType) || DEVICE_FRAMES[0];
  
  const previewId = await db.createPreviewSession({
    userId,
    historyId,
    sessionId,
    framework: config.framework,
    deviceType: config.deviceType,
    viewportWidth: config.viewportWidth || device.width,
    viewportHeight: config.viewportHeight || device.height,
    status: "initializing",
    hasErrors: false
  });

  return previewId;
}

/**
 * Get preview session by ID
 */
export async function getPreviewSession(sessionId: number): Promise<PreviewSession | null> {
  const session = await db.getPreviewSession(sessionId);
  if (!session) return null;
  
  return {
    id: session.id,
    userId: session.userId,
    status: session.status as PreviewSession["status"],
    containerId: session.containerId || undefined,
    containerUrl: session.containerUrl || undefined,
    framework: session.framework,
    deviceType: session.deviceType,
    viewportWidth: session.viewportWidth,
    viewportHeight: session.viewportHeight,
    hasErrors: session.hasErrors,
    errorOverlay: session.errorOverlay || undefined
  };
}

/**
 * Update preview session status
 */
export async function updatePreviewStatus(
  sessionId: number,
  status: PreviewSession["status"],
  containerUrl?: string,
  containerId?: string
): Promise<void> {
  await db.updatePreviewSession(sessionId, {
    status,
    containerUrl,
    containerId,
    lastReloadAt: new Date()
  });
}

/**
 * Set error overlay for preview
 */
export async function setErrorOverlay(
  sessionId: number,
  errors: Array<{ message: string; file?: string; line?: number }>
): Promise<void> {
  const errorHtml = generateErrorOverlay(errors);
  
  await db.updatePreviewSession(sessionId, {
    hasErrors: errors.length > 0,
    errorOverlay: errorHtml
  });
}

/**
 * Clear error overlay
 */
export async function clearErrorOverlay(sessionId: number): Promise<void> {
  await db.updatePreviewSession(sessionId, {
    hasErrors: false,
    errorOverlay: null
  });
}

/**
 * Increment reload count
 */
export async function recordReload(sessionId: number): Promise<void> {
  const session = await db.getPreviewSession(sessionId);
  if (!session) return;
  
  await db.updatePreviewSession(sessionId, {
    reloadCount: (session.reloadCount || 0) + 1,
    lastReloadAt: new Date()
  });
}

/**
 * Change device frame
 */
export async function changeDeviceFrame(
  sessionId: number,
  deviceName: string
): Promise<DeviceFrame | null> {
  const device = DEVICE_FRAMES.find(d => d.name === deviceName);
  if (!device) return null;
  
  await db.updatePreviewSession(sessionId, {
    deviceType: device.type,
    viewportWidth: device.width,
    viewportHeight: device.height
  });
  
  return device;
}

/**
 * Get active preview sessions for user
 */
export async function getActivePreviewSessions(userId: number): Promise<PreviewSession[]> {
  const sessions = await db.getActivePreviewSessions(userId);
  
  return sessions.map(s => ({
    id: s.id,
    userId: s.userId,
    status: s.status as PreviewSession["status"],
    containerId: s.containerId || undefined,
    containerUrl: s.containerUrl || undefined,
    framework: s.framework,
    deviceType: s.deviceType,
    viewportWidth: s.viewportWidth,
    viewportHeight: s.viewportHeight,
    hasErrors: s.hasErrors,
    errorOverlay: s.errorOverlay || undefined
  }));
}

/**
 * Stop preview session
 */
export async function stopPreviewSession(sessionId: number): Promise<void> {
  await db.updatePreviewSession(sessionId, {
    status: "stopped"
  });
}

/**
 * Get framework template
 */
export function getFrameworkTemplate(framework: string) {
  return FRAMEWORK_TEMPLATES[framework] || FRAMEWORK_TEMPLATES.vanilla;
}

/**
 * Get all device frames
 */
export function getDeviceFrames(): DeviceFrame[] {
  return DEVICE_FRAMES;
}

/**
 * Get device frames by type
 */
export function getDeviceFramesByType(type: "desktop" | "tablet" | "mobile"): DeviceFrame[] {
  return DEVICE_FRAMES.filter(d => d.type === type);
}

/**
 * Generate error overlay HTML
 */
function generateErrorOverlay(errors: Array<{ message: string; file?: string; line?: number }>): string {
  if (errors.length === 0) return "";
  
  const errorItems = errors.map(e => `
    <div class="error-item">
      <div class="error-message">${escapeHtml(e.message)}</div>
      ${e.file ? `<div class="error-location">${escapeHtml(e.file)}${e.line ? `:${e.line}` : ''}</div>` : ''}
    </div>
  `).join("");

  return `
    <div id="error-overlay" style="
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(0, 0, 0, 0.9);
      color: #ff6b6b;
      font-family: 'SF Mono', Monaco, Consolas, monospace;
      font-size: 14px;
      padding: 20px;
      overflow: auto;
      z-index: 99999;
    ">
      <div style="
        max-width: 800px;
        margin: 0 auto;
      ">
        <div style="
          display: flex;
          align-items: center;
          gap: 10px;
          margin-bottom: 20px;
          color: #ff6b6b;
        ">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="10"/>
            <line x1="12" y1="8" x2="12" y2="12"/>
            <line x1="12" y1="16" x2="12.01" y2="16"/>
          </svg>
          <span style="font-size: 18px; font-weight: bold;">
            ${errors.length} Error${errors.length > 1 ? 's' : ''} Found
          </span>
        </div>
        
        <div style="display: flex; flex-direction: column; gap: 15px;">
          ${errors.map(e => `
            <div style="
              background: rgba(255, 107, 107, 0.1);
              border: 1px solid rgba(255, 107, 107, 0.3);
              border-radius: 8px;
              padding: 15px;
            ">
              <div style="color: #fff; margin-bottom: 8px;">
                ${escapeHtml(e.message)}
              </div>
              ${e.file ? `
                <div style="color: #888; font-size: 12px;">
                  📁 ${escapeHtml(e.file)}${e.line ? `:${e.line}` : ''}
                </div>
              ` : ''}
            </div>
          `).join("")}
        </div>
        
        <div style="
          margin-top: 20px;
          padding-top: 20px;
          border-top: 1px solid rgba(255, 255, 255, 0.1);
          color: #888;
          font-size: 12px;
        ">
          Fix the errors above and save to see changes.
        </div>
      </div>
    </div>
  `;
}

/**
 * Escape HTML special characters
 */
function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

/**
 * Generate preview HTML wrapper with device frame
 */
export function generatePreviewWrapper(
  previewUrl: string,
  device: DeviceFrame,
  showFrame: boolean = true
): string {
  if (!showFrame) {
    return `<iframe src="${previewUrl}" style="width: 100%; height: 100%; border: none;"></iframe>`;
  }

  const frameStyles = device.type === "mobile" ? `
    border-radius: 40px;
    border: 12px solid #1a1a1a;
    box-shadow: 0 0 0 3px #333, 0 20px 50px rgba(0,0,0,0.5);
  ` : device.type === "tablet" ? `
    border-radius: 20px;
    border: 16px solid #1a1a1a;
    box-shadow: 0 0 0 2px #333, 0 20px 50px rgba(0,0,0,0.5);
  ` : `
    border-radius: 8px;
    border: 2px solid #333;
    box-shadow: 0 10px 40px rgba(0,0,0,0.3);
  `;

  return `
    <div style="
      display: flex;
      align-items: center;
      justify-content: center;
      width: 100%;
      height: 100%;
      background: #0a0a0a;
      padding: 20px;
    ">
      <div style="
        width: ${device.width}px;
        height: ${device.height}px;
        ${frameStyles}
        overflow: hidden;
        transform: scale(var(--preview-scale, 1));
        transform-origin: center center;
      ">
        <iframe 
          src="${previewUrl}" 
          style="width: 100%; height: 100%; border: none; background: white;"
          allow="accelerometer; camera; encrypted-media; geolocation; gyroscope; microphone"
        ></iframe>
      </div>
    </div>
  `;
}
