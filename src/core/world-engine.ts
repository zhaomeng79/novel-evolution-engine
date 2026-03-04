/**
 * World Engine - 世界演化引擎
 * 
 * 公式: 冲突 = 规则 + 欲望 + 稀缺 + 约束
 */

// ============ 势力系统 ============
export interface Faction {
  id: string;
  name: string;
  power: number;        // 势力值
  resources: Resources;
  goals: Goal[];
  enemies: string[];    // 敌对势力ID
  allies: string[];     // 同盟势力ID
}

export interface Resources {
  wealth: number;       // 财富
  influence: number;    // 影响力
  military: number;     // 军事力量
  intelligence: number; // 情报能力
}

export interface Goal {
  id: string;
  description: string;
  priority: number;     // 1-10
  deadline?: number;    // 时间限制（回合数）
  completed: boolean;
}

export class FactionSystem {
  private factions: Map<string, Faction> = new Map();

  addFaction(faction: Faction): void {
    this.factions.set(faction.id, faction);
  }

  getFaction(id: string): Faction | undefined {
    return this.factions.get(id);
  }

  getAllFactions(): Faction[] {
    return Array.from(this.factions.values());
  }

  updatePower(factionId: string, delta: number): void {
    const faction = this.factions.get(factionId);
    if (faction) {
      faction.power = Math.max(0, faction.power + delta);
    }
  }

  // 计算势力间关系紧张度
  calculateTension(factionA: string, factionB: string): number {
    const a = this.factions.get(factionA);
    const b = this.factions.get(factionB);
    if (!a || !b) return 0;

    let tension = 0;
    if (a.enemies.includes(factionB)) tension += 5;
    if (a.allies.includes(factionB)) tension -= 3;
    
    // 资源竞争
    const resourceOverlap = this.calculateResourceOverlap(a, b);
    tension += resourceOverlap;

    return Math.max(0, tension);
  }

  private calculateResourceOverlap(a: Faction, b: Faction): number {
    const overlap = Math.abs(a.resources.wealth - b.resources.wealth) +
                   Math.abs(a.resources.influence - b.resources.influence) +
                   Math.abs(a.resources.military - b.resources.military);
    return overlap / 100;
  }
}

// ============ 等级系统 ============
export interface Rank {
  level: number;
  name: string;
  requirements: RankRequirements;
  permissions: string[];
  benefits: RankBenefits;
}

export interface RankRequirements {
  minPower?: number;
  minResources?: Partial<Resources>;
  quests?: string[];
}

export interface RankBenefits {
  resourceBonus?: Partial<Resources>;
  unlocks?: string[];
  specialAbilities?: string[];
}

export class RankSystem {
  private ranks: Map<number, Rank> = new Map();

  defineRank(rank: Rank): void {
    this.ranks.set(rank.level, rank);
  }

  getRank(level: number): Rank | undefined {
    return this.ranks.get(level);
  }

  canLevelUp(character: Character, currentRank: number): boolean {
    const nextRank = this.ranks.get(currentRank + 1);
    if (!nextRank) return false;

    const req = nextRank.requirements;
    if (req.minPower && character.power < req.minPower) return false;
    
    return true;
  }
}

// ============ 冲突生成系统 ============
export interface Conflict {
  id: string;
  type: ConflictType;
  parties: string[];      // 参与方ID
  stakes: Stakes;
  urgency: number;        // 1-10
  complexity: number;     // 1-10
  relatedConflicts: string[];
}

export enum ConflictType {
  POLITICAL = 'political',
  MILITARY = 'military',
  ECONOMIC = 'economic',
  PERSONAL = 'personal',
  IDEOLOGICAL = 'ideological'
}

export interface Stakes {
  resources?: Partial<Resources>;
  territory?: string[];
  reputation?: number;
  survival?: boolean;
}

export class ConflictGenerator {
  constructor(
    private factionSystem: FactionSystem,
    private stateMemory: StateMemory
  ) {}

  // 核心公式: 冲突 = 规则 + 欲望 + 稀缺 + 约束
  generateConflicts(): Conflict[] {
    const conflicts: Conflict[] = [];
    const factions = this.factionSystem.getAllFactions();

    for (let i = 0; i < factions.length; i++) {
      for (let j = i + 1; j < factions.length; j++) {
        const tension = this.factionSystem.calculateTension(
          factions[i].id,
          factions[j].id
        );

        if (tension > 5) {
          const conflict = this.createConflict(factions[i], factions[j], tension);
          if (conflict) conflicts.push(conflict);
        }
      }
    }

    return conflicts.sort((a, b) => b.urgency - a.urgency);
  }

  private createConflict(
    factionA: Faction,
    factionB: Faction,
    tension: number
  ): Conflict | null {
    const stakes = this.calculateStakes(factionA, factionB);
    if (!stakes) return null;

    return {
      id: `conflict-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      type: this.determineConflictType(factionA, factionB),
      parties: [factionA.id, factionB.id],
      stakes,
      urgency: Math.min(10, Math.floor(tension / 2) + Math.random() * 3),
      complexity: Math.min(10, Math.floor(tension / 3) + Math.random() * 4),
      relatedConflicts: []
    };
  }

  private calculateStakes(a: Faction, b: Faction): Stakes | null {
    // 资源竞争
    if (a.resources.wealth > 50 && b.resources.wealth > 50) {
      return { resources: { wealth: Math.min(a.resources.wealth, b.resources.wealth) * 0.2 } };
    }
    return { reputation: 10 };
  }

  private determineConflictType(a: Faction, b: Faction): ConflictType {
    if (a.resources.military > 70 || b.resources.military > 70) {
      return ConflictType.MILITARY;
    }
    if (a.resources.wealth > 70 || b.resources.wealth > 70) {
      return ConflictType.ECONOMIC;
    }
    return ConflictType.POLITICAL;
  }
}

// ============ 世界演化 ============
export interface WorldState {
  turn: number;
  factions: Faction[];
  activeConflicts: Conflict[];
  historicalEvents: Event[];
}

export interface Event {
  id: string;
  turn: number;
  type: string;
  description: string;
  affectedEntities: string[];
  consequences: string[];
}

// 导入 StateMemory
import { StateMemory } from './state-memory';
import { Character } from './state-memory';
