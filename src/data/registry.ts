import type { Level, Pack } from '../types';
import { validateLevel, validatePack } from '../schema/level.schema';
import { studyPack, studyLevels } from './packs/study/study';
import { kitchenPack, kitchenLevels } from './packs/kitchen/kitchen';
import { stubPacks } from './packs/stubs';

/**
 * 關卡註冊表：v1.0 僅書房包有題庫；其餘主題包以占位 Pack 入列，關卡列表為空。
 * 載入前逐筆 zod 校驗；校驗失敗的關卡會被排除並記錄錯誤。
 */

export type RegistryEntry = {
  pack: Pack;
  levels: Level[];
};

type PackRegistration = {
  pack: Pack | null;
  levels: Level[];
  errors: string[];
};

function registerPack(pack: Pack, levels: Level[]): PackRegistration {
  const packCheck = validatePack(pack);
  if (!packCheck.ok) return { pack: null, levels: [], errors: packCheck.errors };

  const valid: Level[] = [];
  const errors: string[] = [];
  for (const raw of levels) {
    const check = validateLevel(raw);
    if (check.ok) valid.push(check.data);
    else errors.push(...check.errors);
  }
  return { pack: packCheck.data, levels: valid, errors };
}

const study = registerPack(studyPack, studyLevels);
const kitchen = registerPack(kitchenPack, kitchenLevels);
const stubEntries: RegistryEntry[] = stubPacks.map((pack) => ({ pack, levels: [] }));

export const registry: RegistryEntry[] = [
  ...(study.pack ? [{ pack: study.pack, levels: study.levels }] : []),
  ...(kitchen.pack ? [{ pack: kitchen.pack, levels: kitchen.levels }] : []),
  ...stubEntries,
];

export const registryErrors: Record<string, string[]> = {
  [studyPack.id]: study.pack ? [] : study.errors,
  [kitchenPack.id]: kitchen.pack ? [] : kitchen.errors,
};

export function getLevel(levelId: string): Level | undefined {
  for (const entry of registry) {
    const found = entry.levels.find((l) => l.id === levelId);
    if (found) return found;
  }
  return undefined;
}

export function getPack(packId: string): Pack | undefined {
  return registry.find((e) => e.pack.id === packId)?.pack;
}

export function levelsOfPack(packId: string): Level[] {
  return registry.find((e) => e.pack.id === packId)?.levels ?? [];
}
