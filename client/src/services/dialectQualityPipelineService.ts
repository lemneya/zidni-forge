/**
 * Dialect Quality Pipeline Service
 * Orchestrates the complete flow from data collection to fine-tuning dataset
 */

import { dialectCouncilService, type ValidationResult, type SyntheticGenerationResult } from './dialectCouncilService';
import { dialectBrowserAgentService, type CollectedItem } from './dialectBrowserAgentService';

// ============================================================================
// TYPES
// ============================================================================

export type PipelineStage = 
  | 'collection'      // Stage 1: Raw data collection
  | 'council_review'  // Stage 2: Council debate for authenticity
  | 'validated'       // Stage 3: Validated data storage
  | 'synthetic'       // Stage 4: Synthetic generation
  | 'synthetic_review'// Stage 5: Council review of synthetic
  | 'ready'           // Stage 6: Ready for fine-tuning
  | 'exported';       // Final: Exported to JSONL

export type PipelineItemStatus = 'pending' | 'processing' | 'passed' | 'failed' | 'skipped';

export interface PipelineItem {
  id: string;
  text: string;
  originalText?: string;
  source: 'manual' | 'voice' | 'scrape' | 'synthetic';
  sourceId?: string;
  currentStage: PipelineStage;
  stageHistory: Array<{
    stage: PipelineStage;
    status: PipelineItemStatus;
    timestamp: Date;
    details?: string;
  }>;
  councilSessionId?: string;
  validationResult?: ValidationResult;
  syntheticParentId?: string;
  dialectConfidence: number;
  markers: string[];
  metadata: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

export interface PipelineRun {
  id: string;
  status: 'idle' | 'running' | 'paused' | 'completed' | 'failed';
  currentStage: PipelineStage;
  itemsProcessed: number;
  itemsPassed: number;
  itemsFailed: number;
  startedAt: Date;
  completedAt?: Date;
  errors: string[];
}

export interface PipelineStats {
  totalItems: number;
  byStage: Record<PipelineStage, number>;
  bySource: Record<PipelineItem['source'], number>;
  passRate: number;
  averageConfidence: number;
  councilApprovalRate: number;
  syntheticGenerationRate: number;
}

export interface FineTuningDataset {
  id: string;
  name: string;
  dialectId: string;
  itemCount: number;
  format: 'jsonl' | 'csv' | 'json';
  items: Array<{
    messages: Array<{
      role: 'system' | 'user' | 'assistant';
      content: string;
    }>;
  }>;
  metadata: {
    createdAt: Date;
    sources: Record<string, number>;
    averageConfidence: number;
    councilApproved: number;
  };
}

export interface PipelineConfig {
  minConfidenceThreshold: number;
  requireCouncilApproval: boolean;
  councilConsensusThreshold: number;
  enableSyntheticGeneration: boolean;
  syntheticMultiplier: number;
  autoAdvance: boolean;
}

// ============================================================================
// DEFAULT CONFIG
// ============================================================================

const DEFAULT_CONFIG: PipelineConfig = {
  minConfidenceThreshold: 0.7,
  requireCouncilApproval: true,
  councilConsensusThreshold: 0.6,
  enableSyntheticGeneration: true,
  syntheticMultiplier: 3,
  autoAdvance: true,
};

// ============================================================================
// PIPELINE SERVICE
// ============================================================================

class DialectQualityPipelineService {
  private items: Map<string, PipelineItem> = new Map();
  private runs: Map<string, PipelineRun> = new Map();
  private datasets: Map<string, FineTuningDataset> = new Map();
  private config: PipelineConfig = { ...DEFAULT_CONFIG };
  private currentRun: PipelineRun | null = null;
  
  // -------------------------------------------------------------------------
  // CONFIGURATION
  // -------------------------------------------------------------------------
  
  getConfig(): PipelineConfig {
    return { ...this.config };
  }
  
  updateConfig(updates: Partial<PipelineConfig>): void {
    this.config = { ...this.config, ...updates };
  }
  
  // -------------------------------------------------------------------------
  // ITEM MANAGEMENT
  // -------------------------------------------------------------------------
  
  addItem(
    text: string,
    source: PipelineItem['source'],
    sourceId?: string,
    metadata: Record<string, unknown> = {}
  ): PipelineItem {
    const item: PipelineItem = {
      id: `pipe_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      text,
      source,
      sourceId,
      currentStage: 'collection',
      stageHistory: [{
        stage: 'collection',
        status: 'passed',
        timestamp: new Date(),
        details: `Added from ${source}`,
      }],
      dialectConfidence: 0,
      markers: [],
      metadata,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    
    this.items.set(item.id, item);
    return item;
  }
  
  importFromBrowserAgent(collectedItems: CollectedItem[]): PipelineItem[] {
    const pipelineItems: PipelineItem[] = [];
    
    for (const collected of collectedItems) {
      const item = this.addItem(
        collected.text,
        'scrape',
        collected.id,
        {
          sourceUrl: collected.sourceUrl,
          author: collected.author,
          originalConfidence: collected.dialectConfidence,
        }
      );
      
      item.dialectConfidence = collected.dialectConfidence;
      item.markers = collected.detectedMarkers;
      
      pipelineItems.push(item);
    }
    
    return pipelineItems;
  }
  
  getItem(itemId: string): PipelineItem | undefined {
    return this.items.get(itemId);
  }
  
  getItems(filters?: {
    stage?: PipelineStage;
    source?: PipelineItem['source'];
    minConfidence?: number;
    status?: PipelineItemStatus;
  }): PipelineItem[] {
    let items = Array.from(this.items.values());
    
    if (filters) {
      if (filters.stage) {
        items = items.filter(i => i.currentStage === filters.stage);
      }
      if (filters.source) {
        items = items.filter(i => i.source === filters.source);
      }
      if (filters.minConfidence !== undefined) {
        const minConf = filters.minConfidence;
        items = items.filter(i => i.dialectConfidence >= minConf);
      }
      if (filters.status) {
        const status = filters.status;
        items = items.filter(i => {
          const lastHistory = i.stageHistory[i.stageHistory.length - 1];
          return lastHistory?.status === status;
        });
      }
    }
    
    return items.sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());
  }
  
  // -------------------------------------------------------------------------
  // PIPELINE EXECUTION
  // -------------------------------------------------------------------------
  
  startRun(): PipelineRun {
    this.currentRun = {
      id: `run_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      status: 'running',
      currentStage: 'collection',
      itemsProcessed: 0,
      itemsPassed: 0,
      itemsFailed: 0,
      startedAt: new Date(),
      errors: [],
    };
    
    this.runs.set(this.currentRun.id, this.currentRun);
    return this.currentRun;
  }
  
  getCurrentRun(): PipelineRun | null {
    return this.currentRun;
  }
  
  pauseRun(): void {
    if (this.currentRun) {
      this.currentRun.status = 'paused';
    }
  }
  
  resumeRun(): void {
    if (this.currentRun && this.currentRun.status === 'paused') {
      this.currentRun.status = 'running';
    }
  }
  
  async processItem(itemId: string): Promise<PipelineItem> {
    const item = this.items.get(itemId);
    if (!item) throw new Error(`Item ${itemId} not found`);
    
    const nextStage = this.getNextStage(item.currentStage);
    if (!nextStage) {
      return item; // Already at final stage
    }
    
    item.stageHistory.push({
      stage: nextStage,
      status: 'processing',
      timestamp: new Date(),
    });
    
    try {
      switch (nextStage) {
        case 'council_review':
          await this.processCouncilReview(item);
          break;
        case 'validated':
          this.processValidation(item);
          break;
        case 'synthetic':
          await this.processSyntheticGeneration(item);
          break;
        case 'synthetic_review':
          await this.processSyntheticReview(item);
          break;
        case 'ready':
          this.processReady(item);
          break;
      }
      
      item.currentStage = nextStage;
      item.updatedAt = new Date();
      
      // Update last history entry
      const lastHistory = item.stageHistory[item.stageHistory.length - 1];
      lastHistory.status = 'passed';
      
      if (this.currentRun) {
        this.currentRun.itemsProcessed++;
        this.currentRun.itemsPassed++;
      }
      
    } catch (error) {
      const lastHistory = item.stageHistory[item.stageHistory.length - 1];
      lastHistory.status = 'failed';
      lastHistory.details = error instanceof Error ? error.message : 'Unknown error';
      
      if (this.currentRun) {
        this.currentRun.itemsProcessed++;
        this.currentRun.itemsFailed++;
        this.currentRun.errors.push(`Item ${itemId}: ${lastHistory.details}`);
      }
    }
    
    return item;
  }
  
  async processAllItems(stage?: PipelineStage): Promise<{ processed: number; passed: number; failed: number }> {
    const items = stage 
      ? this.getItems({ stage })
      : Array.from(this.items.values()).filter(i => i.currentStage !== 'ready' && i.currentStage !== 'exported');
    
    let processed = 0;
    let passed = 0;
    let failed = 0;
    
    for (const item of items) {
      try {
        await this.processItem(item.id);
        passed++;
      } catch {
        failed++;
      }
      processed++;
    }
    
    return { processed, passed, failed };
  }
  
  private getNextStage(currentStage: PipelineStage): PipelineStage | null {
    const stageOrder: PipelineStage[] = [
      'collection',
      'council_review',
      'validated',
      'synthetic',
      'synthetic_review',
      'ready',
      'exported',
    ];
    
    const currentIndex = stageOrder.indexOf(currentStage);
    if (currentIndex === -1 || currentIndex >= stageOrder.length - 1) {
      return null;
    }
    
    // Skip synthetic stages if disabled
    if (!this.config.enableSyntheticGeneration) {
      if (currentStage === 'validated') {
        return 'ready';
      }
    }
    
    return stageOrder[currentIndex + 1];
  }
  
  private async processCouncilReview(item: PipelineItem): Promise<void> {
    if (!this.config.requireCouncilApproval) {
      item.stageHistory[item.stageHistory.length - 1].details = 'Council review skipped (disabled)';
      return;
    }
    
    const result = await dialectCouncilService.validateEntry(item.id, item.text);
    item.councilSessionId = result.sessionId;
    item.validationResult = result;
    item.dialectConfidence = result.confidence;
    
    if (!result.isAuthentic || result.consensusScore < this.config.councilConsensusThreshold) {
      throw new Error(`Council rejected: ${result.decision} (consensus: ${result.consensusScore.toFixed(2)})`);
    }
    
    item.stageHistory[item.stageHistory.length - 1].details = 
      `Council approved: ${result.decision} (consensus: ${result.consensusScore.toFixed(2)})`;
  }
  
  private processValidation(item: PipelineItem): void {
    if (item.dialectConfidence < this.config.minConfidenceThreshold) {
      throw new Error(`Confidence too low: ${item.dialectConfidence.toFixed(2)} < ${this.config.minConfidenceThreshold}`);
    }
    
    item.stageHistory[item.stageHistory.length - 1].details = 
      `Validated with confidence ${item.dialectConfidence.toFixed(2)}`;
  }
  
  private async processSyntheticGeneration(item: PipelineItem): Promise<void> {
    if (!this.config.enableSyntheticGeneration) {
      item.stageHistory[item.stageHistory.length - 1].status = 'skipped';
      item.stageHistory[item.stageHistory.length - 1].details = 'Synthetic generation disabled';
      return;
    }
    
    const result = await dialectCouncilService.generateSynthetic({
      originalText: item.text,
      dialectId: 'hassania',
      variationType: 'paraphrase',
      count: this.config.syntheticMultiplier,
    });
    
    // Add synthetic variations as new pipeline items
    let addedCount = 0;
    for (const variation of result.variations) {
      if (variation.councilApproved) {
        const syntheticItem = this.addItem(
          variation.text,
          'synthetic',
          result.id,
          { parentId: item.id, variationType: variation.type }
        );
        syntheticItem.originalText = item.text;
        syntheticItem.syntheticParentId = item.id;
        syntheticItem.dialectConfidence = variation.confidence;
        syntheticItem.currentStage = 'synthetic_review';
        addedCount++;
      }
    }
    
    item.stageHistory[item.stageHistory.length - 1].details = 
      `Generated ${addedCount} synthetic variations`;
  }
  
  private async processSyntheticReview(item: PipelineItem): Promise<void> {
    // Synthetic items go through a lighter review
    if (item.source !== 'synthetic') {
      item.stageHistory[item.stageHistory.length - 1].status = 'skipped';
      return;
    }
    
    // Quick validation check
    if (item.dialectConfidence < this.config.minConfidenceThreshold * 0.9) {
      throw new Error(`Synthetic confidence too low: ${item.dialectConfidence.toFixed(2)}`);
    }
    
    item.stageHistory[item.stageHistory.length - 1].details = 'Synthetic review passed';
  }
  
  private processReady(item: PipelineItem): void {
    item.stageHistory[item.stageHistory.length - 1].details = 'Ready for fine-tuning export';
  }
  
  // -------------------------------------------------------------------------
  // DATASET EXPORT
  // -------------------------------------------------------------------------
  
  exportDataset(name: string, dialectId: string = 'hassania'): FineTuningDataset {
    const readyItems = this.getItems({ stage: 'ready' });
    
    const dataset: FineTuningDataset = {
      id: `dataset_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      name,
      dialectId,
      itemCount: readyItems.length,
      format: 'jsonl',
      items: [],
      metadata: {
        createdAt: new Date(),
        sources: {},
        averageConfidence: 0,
        councilApproved: 0,
      },
    };
    
    let totalConfidence = 0;
    
    for (const item of readyItems) {
      // Convert to OpenAI fine-tuning format
      dataset.items.push({
        messages: [
          {
            role: 'system',
            content: 'أنت مساعد يتحدث اللهجة الحسانية الموريتانية. تجيب بطريقة طبيعية وأصيلة.',
          },
          {
            role: 'user',
            content: item.originalText || 'ترجم أو أعد صياغة هذا النص بالحسانية',
          },
          {
            role: 'assistant',
            content: item.text,
          },
        ],
      });
      
      // Update metadata
      const sourceCount = dataset.metadata.sources[item.source] || 0;
      dataset.metadata.sources[item.source] = sourceCount + 1;
      totalConfidence += item.dialectConfidence;
      
      if (item.validationResult?.isAuthentic) {
        dataset.metadata.councilApproved++;
      }
      
      // Mark item as exported
      item.currentStage = 'exported';
      item.stageHistory.push({
        stage: 'exported',
        status: 'passed',
        timestamp: new Date(),
        details: `Exported to dataset ${dataset.id}`,
      });
      item.updatedAt = new Date();
    }
    
    dataset.metadata.averageConfidence = readyItems.length > 0 
      ? totalConfidence / readyItems.length 
      : 0;
    
    this.datasets.set(dataset.id, dataset);
    return dataset;
  }
  
  getDataset(datasetId: string): FineTuningDataset | undefined {
    return this.datasets.get(datasetId);
  }
  
  getDatasets(): FineTuningDataset[] {
    return Array.from(this.datasets.values())
      .sort((a, b) => b.metadata.createdAt.getTime() - a.metadata.createdAt.getTime());
  }
  
  exportToJsonl(datasetId: string): string {
    const dataset = this.datasets.get(datasetId);
    if (!dataset) throw new Error(`Dataset ${datasetId} not found`);
    
    return dataset.items
      .map(item => JSON.stringify(item))
      .join('\n');
  }
  
  // -------------------------------------------------------------------------
  // STATISTICS
  // -------------------------------------------------------------------------
  
  getStats(): PipelineStats {
    const items = Array.from(this.items.values());
    
    const byStage: Record<PipelineStage, number> = {
      collection: 0,
      council_review: 0,
      validated: 0,
      synthetic: 0,
      synthetic_review: 0,
      ready: 0,
      exported: 0,
    };
    
    const bySource: Record<PipelineItem['source'], number> = {
      manual: 0,
      voice: 0,
      scrape: 0,
      synthetic: 0,
    };
    
    let totalConfidence = 0;
    let councilApproved = 0;
    let syntheticCount = 0;
    
    items.forEach(item => {
      byStage[item.currentStage]++;
      bySource[item.source]++;
      totalConfidence += item.dialectConfidence;
      
      if (item.validationResult?.isAuthentic) {
        councilApproved++;
      }
      
      if (item.source === 'synthetic') {
        syntheticCount++;
      }
    });
    
    const passedItems = items.filter(i => 
      i.currentStage === 'ready' || i.currentStage === 'exported'
    ).length;
    
    const originalItems = items.filter(i => i.source !== 'synthetic').length;
    
    return {
      totalItems: items.length,
      byStage,
      bySource,
      passRate: items.length > 0 ? passedItems / items.length : 0,
      averageConfidence: items.length > 0 ? totalConfidence / items.length : 0,
      councilApprovalRate: items.length > 0 ? councilApproved / items.length : 0,
      syntheticGenerationRate: originalItems > 0 ? syntheticCount / originalItems : 0,
    };
  }
  
  getStageProgress(): Array<{
    stage: PipelineStage;
    label: string;
    labelArabic: string;
    count: number;
    percentage: number;
  }> {
    const stats = this.getStats();
    const total = stats.totalItems || 1;
    
    return [
      { stage: 'collection', label: 'Collection', labelArabic: 'الجمع', count: stats.byStage.collection, percentage: stats.byStage.collection / total * 100 },
      { stage: 'council_review', label: 'Council Review', labelArabic: 'مراجعة المجلس', count: stats.byStage.council_review, percentage: stats.byStage.council_review / total * 100 },
      { stage: 'validated', label: 'Validated', labelArabic: 'تم التحقق', count: stats.byStage.validated, percentage: stats.byStage.validated / total * 100 },
      { stage: 'synthetic', label: 'Synthetic Gen', labelArabic: 'التوليد', count: stats.byStage.synthetic, percentage: stats.byStage.synthetic / total * 100 },
      { stage: 'synthetic_review', label: 'Synthetic Review', labelArabic: 'مراجعة التوليد', count: stats.byStage.synthetic_review, percentage: stats.byStage.synthetic_review / total * 100 },
      { stage: 'ready', label: 'Ready', labelArabic: 'جاهز', count: stats.byStage.ready, percentage: stats.byStage.ready / total * 100 },
      { stage: 'exported', label: 'Exported', labelArabic: 'تم التصدير', count: stats.byStage.exported, percentage: stats.byStage.exported / total * 100 },
    ];
  }
}

// Export singleton instance
export const dialectQualityPipelineService = new DialectQualityPipelineService();

// Export types
export type { DialectQualityPipelineService };
