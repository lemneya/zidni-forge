/**
 * Memory Export/Import Service
 * Allows users to export and import agent memory (conversations, preferences, context)
 */

export interface ExportedConversation {
  id: string;
  sessionId: string;
  role: 'user' | 'agent' | 'system';
  content: string;
  timestamp: number;
  metadata?: Record<string, unknown>;
}

export interface ExportedPreference {
  id: string;
  category: string;
  key: string;
  value: string;
  confidence: number;
  learnedFrom: string;
  usageCount: number;
  lastUsed: number;
}

export interface ExportedProjectContext {
  id: string;
  projectId: string;
  projectName: string;
  contextType: string;
  contextData: Record<string, unknown>;
  importance: number;
  createdAt: number;
  updatedAt: number;
}

export interface MemoryExport {
  version: string;
  exportedAt: number;
  exportedBy: string;
  
  // Statistics
  stats: {
    totalConversations: number;
    totalPreferences: number;
    totalProjectContexts: number;
    dateRange: {
      earliest: number;
      latest: number;
    };
  };
  
  // Data
  conversations: ExportedConversation[];
  preferences: ExportedPreference[];
  projectContexts: ExportedProjectContext[];
  
  // Metadata
  metadata: {
    agentVersion: string;
    platformVersion: string;
    exportOptions: ExportOptions;
  };
}

export interface ExportOptions {
  includeConversations: boolean;
  includePreferences: boolean;
  includeProjectContexts: boolean;
  dateRange?: {
    start: number;
    end: number;
  };
  projectIds?: string[];
  anonymize: boolean;
}

export interface ImportOptions {
  mergeStrategy: 'replace' | 'merge' | 'skip_existing';
  importConversations: boolean;
  importPreferences: boolean;
  importProjectContexts: boolean;
  mapProjectIds?: Record<string, string>; // old ID -> new ID
}

export interface ImportResult {
  success: boolean;
  imported: {
    conversations: number;
    preferences: number;
    projectContexts: number;
  };
  skipped: {
    conversations: number;
    preferences: number;
    projectContexts: number;
  };
  errors: string[];
  warnings: string[];
}

export interface ValidationResult {
  valid: boolean;
  version: string;
  stats: MemoryExport['stats'];
  errors: string[];
  warnings: string[];
}

const CURRENT_VERSION = '1.0.0';

export class MemoryExportService {
  
  /**
   * Create a memory export from raw data
   */
  createExport(
    conversations: ExportedConversation[],
    preferences: ExportedPreference[],
    projectContexts: ExportedProjectContext[],
    options: ExportOptions,
    userId: string
  ): MemoryExport {
    // Filter by options
    let filteredConversations = options.includeConversations ? conversations : [];
    let filteredPreferences = options.includePreferences ? preferences : [];
    let filteredContexts = options.includeProjectContexts ? projectContexts : [];
    
    // Apply date range filter
    if (options.dateRange) {
      const { start, end } = options.dateRange;
      filteredConversations = filteredConversations.filter(
        c => c.timestamp >= start && c.timestamp <= end
      );
      filteredPreferences = filteredPreferences.filter(
        p => p.lastUsed >= start && p.lastUsed <= end
      );
      filteredContexts = filteredContexts.filter(
        c => c.updatedAt >= start && c.updatedAt <= end
      );
    }
    
    // Apply project filter
    if (options.projectIds && options.projectIds.length > 0) {
      filteredContexts = filteredContexts.filter(
        c => options.projectIds!.includes(c.projectId)
      );
    }
    
    // Anonymize if requested
    if (options.anonymize) {
      filteredConversations = this.anonymizeConversations(filteredConversations);
      filteredPreferences = this.anonymizePreferences(filteredPreferences);
      filteredContexts = this.anonymizeContexts(filteredContexts);
    }
    
    // Calculate date range
    const allTimestamps = [
      ...filteredConversations.map(c => c.timestamp),
      ...filteredPreferences.map(p => p.lastUsed),
      ...filteredContexts.map(c => c.updatedAt)
    ];
    
    const dateRange = allTimestamps.length > 0 
      ? { earliest: Math.min(...allTimestamps), latest: Math.max(...allTimestamps) }
      : { earliest: 0, latest: 0 };
    
    return {
      version: CURRENT_VERSION,
      exportedAt: Date.now(),
      exportedBy: options.anonymize ? 'anonymous' : userId,
      stats: {
        totalConversations: filteredConversations.length,
        totalPreferences: filteredPreferences.length,
        totalProjectContexts: filteredContexts.length,
        dateRange
      },
      conversations: filteredConversations,
      preferences: filteredPreferences,
      projectContexts: filteredContexts,
      metadata: {
        agentVersion: '1.0.0',
        platformVersion: 'Zidni Forge 1.0',
        exportOptions: options
      }
    };
  }
  
  /**
   * Validate an import file
   */
  validateImport(data: unknown): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];
    
    // Check if it's an object
    if (!data || typeof data !== 'object') {
      return {
        valid: false,
        version: 'unknown',
        stats: { totalConversations: 0, totalPreferences: 0, totalProjectContexts: 0, dateRange: { earliest: 0, latest: 0 } },
        errors: ['Invalid file format: expected JSON object'],
        warnings: []
      };
    }
    
    const exportData = data as Partial<MemoryExport>;
    
    // Check version
    if (!exportData.version) {
      errors.push('Missing version field');
    } else if (!this.isVersionCompatible(exportData.version)) {
      warnings.push(`Version ${exportData.version} may not be fully compatible with current version ${CURRENT_VERSION}`);
    }
    
    // Check required fields
    if (!exportData.exportedAt) errors.push('Missing exportedAt timestamp');
    if (!exportData.stats) errors.push('Missing stats object');
    
    // Validate conversations
    if (exportData.conversations) {
      if (!Array.isArray(exportData.conversations)) {
        errors.push('conversations must be an array');
      } else {
        exportData.conversations.forEach((c, i) => {
          if (!c.id) warnings.push(`Conversation ${i} missing id`);
          if (!c.content) warnings.push(`Conversation ${i} missing content`);
          if (!c.role) errors.push(`Conversation ${i} missing role`);
        });
      }
    }
    
    // Validate preferences
    if (exportData.preferences) {
      if (!Array.isArray(exportData.preferences)) {
        errors.push('preferences must be an array');
      } else {
        exportData.preferences.forEach((p, i) => {
          if (!p.category) errors.push(`Preference ${i} missing category`);
          if (!p.key) errors.push(`Preference ${i} missing key`);
          if (p.confidence === undefined) warnings.push(`Preference ${i} missing confidence`);
        });
      }
    }
    
    // Validate project contexts
    if (exportData.projectContexts) {
      if (!Array.isArray(exportData.projectContexts)) {
        errors.push('projectContexts must be an array');
      }
    }
    
    return {
      valid: errors.length === 0,
      version: exportData.version || 'unknown',
      stats: exportData.stats || { totalConversations: 0, totalPreferences: 0, totalProjectContexts: 0, dateRange: { earliest: 0, latest: 0 } },
      errors,
      warnings
    };
  }
  
  /**
   * Process import with merge strategy
   */
  processImport(
    exportData: MemoryExport,
    existingData: {
      conversations: ExportedConversation[];
      preferences: ExportedPreference[];
      projectContexts: ExportedProjectContext[];
    },
    options: ImportOptions
  ): { 
    result: ImportResult; 
    data: {
      conversations: ExportedConversation[];
      preferences: ExportedPreference[];
      projectContexts: ExportedProjectContext[];
    }
  } {
    const result: ImportResult = {
      success: true,
      imported: { conversations: 0, preferences: 0, projectContexts: 0 },
      skipped: { conversations: 0, preferences: 0, projectContexts: 0 },
      errors: [],
      warnings: []
    };
    
    let finalConversations = [...existingData.conversations];
    let finalPreferences = [...existingData.preferences];
    let finalContexts = [...existingData.projectContexts];
    
    // Process conversations
    if (options.importConversations && exportData.conversations) {
      const { merged, imported, skipped } = this.mergeItems(
        existingData.conversations,
        exportData.conversations,
        options.mergeStrategy,
        'id'
      );
      finalConversations = merged;
      result.imported.conversations = imported;
      result.skipped.conversations = skipped;
    }
    
    // Process preferences
    if (options.importPreferences && exportData.preferences) {
      const { merged, imported, skipped } = this.mergeItems(
        existingData.preferences,
        exportData.preferences,
        options.mergeStrategy,
        'id',
        (existing, incoming) => ({
          ...incoming,
          confidence: Math.max(existing.confidence, incoming.confidence),
          usageCount: existing.usageCount + incoming.usageCount
        })
      );
      finalPreferences = merged;
      result.imported.preferences = imported;
      result.skipped.preferences = skipped;
    }
    
    // Process project contexts
    if (options.importProjectContexts && exportData.projectContexts) {
      // Map project IDs if provided
      let contextsToImport = exportData.projectContexts;
      if (options.mapProjectIds) {
        contextsToImport = contextsToImport.map(c => ({
          ...c,
          projectId: options.mapProjectIds![c.projectId] || c.projectId
        }));
      }
      
      const { merged, imported, skipped } = this.mergeItems(
        existingData.projectContexts,
        contextsToImport,
        options.mergeStrategy,
        'id'
      );
      finalContexts = merged;
      result.imported.projectContexts = imported;
      result.skipped.projectContexts = skipped;
    }
    
    return {
      result,
      data: {
        conversations: finalConversations,
        preferences: finalPreferences,
        projectContexts: finalContexts
      }
    };
  }
  
  /**
   * Export to downloadable JSON file
   */
  downloadExport(exportData: MemoryExport, filename?: string): void {
    const json = JSON.stringify(exportData, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = filename || `zidni-memory-export-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }
  
  /**
   * Read import file from user selection
   */
  async readImportFile(file: File): Promise<MemoryExport> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const data = JSON.parse(e.target?.result as string);
          resolve(data);
        } catch (err) {
          reject(new Error('Invalid JSON file'));
        }
      };
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsText(file);
    });
  }
  
  // Private helpers
  
  private isVersionCompatible(version: string): boolean {
    const [major] = version.split('.').map(Number);
    const [currentMajor] = CURRENT_VERSION.split('.').map(Number);
    return major === currentMajor;
  }
  
  private anonymizeConversations(conversations: ExportedConversation[]): ExportedConversation[] {
    return conversations.map(c => ({
      ...c,
      id: this.hashId(c.id),
      sessionId: this.hashId(c.sessionId),
      // Remove potentially identifying content patterns
      content: c.role === 'system' ? c.content : this.anonymizeText(c.content)
    }));
  }
  
  private anonymizePreferences(preferences: ExportedPreference[]): ExportedPreference[] {
    return preferences.map(p => ({
      ...p,
      id: this.hashId(p.id),
      learnedFrom: 'anonymized'
    }));
  }
  
  private anonymizeContexts(contexts: ExportedProjectContext[]): ExportedProjectContext[] {
    return contexts.map(c => ({
      ...c,
      id: this.hashId(c.id),
      projectId: this.hashId(c.projectId),
      projectName: `Project ${c.projectId.slice(0, 6)}`
    }));
  }
  
  private hashId(id: string): string {
    // Simple hash for anonymization
    let hash = 0;
    for (let i = 0; i < id.length; i++) {
      const char = id.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return `anon_${Math.abs(hash).toString(16)}`;
  }
  
  private anonymizeText(text: string): string {
    // Remove emails, URLs, and potential names
    return text
      .replace(/[\w.-]+@[\w.-]+\.\w+/g, '[email]')
      .replace(/https?:\/\/[^\s]+/g, '[url]')
      .replace(/\b[A-Z][a-z]+ [A-Z][a-z]+\b/g, '[name]');
  }
  
  private mergeItems<T extends { id: string }>(
    existing: T[],
    incoming: T[],
    strategy: 'replace' | 'merge' | 'skip_existing',
    keyField: keyof T,
    mergeFn?: (existing: T, incoming: T) => T
  ): { merged: T[]; imported: number; skipped: number } {
    const existingMap = new Map(existing.map(item => [item[keyField], item]));
    let imported = 0;
    let skipped = 0;
    
    if (strategy === 'replace') {
      // Replace all with incoming
      return { merged: incoming, imported: incoming.length, skipped: 0 };
    }
    
    for (const item of incoming) {
      const key = item[keyField];
      const existingItem = existingMap.get(key);
      
      if (existingItem) {
        if (strategy === 'skip_existing') {
          skipped++;
        } else if (strategy === 'merge' && mergeFn) {
          existingMap.set(key, mergeFn(existingItem, item));
          imported++;
        } else {
          existingMap.set(key, item);
          imported++;
        }
      } else {
        existingMap.set(key, item);
        imported++;
      }
    }
    
    return {
      merged: Array.from(existingMap.values()),
      imported,
      skipped
    };
  }
}

// Singleton instance
let memoryExportInstance: MemoryExportService | null = null;

export function getMemoryExportService(): MemoryExportService {
  if (!memoryExportInstance) {
    memoryExportInstance = new MemoryExportService();
  }
  return memoryExportInstance;
}
