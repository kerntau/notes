// 构建期读取发布层实体（仅服务端使用）。
import fs from 'node:fs';
import path from 'node:path';
import type { MajorEntity, SchoolEntity } from '@/lib/bi/load';

const BASE = path.join(process.cwd(), 'public/data/v1/dimensions');

function read<T>(file: string): T[] {
  const full = path.join(BASE, file);
  if (!fs.existsSync(full)) {
    throw new Error(`发布层实体缺失：${full}。请先运行 npm run data:build`);
  }
  return JSON.parse(fs.readFileSync(full, 'utf8')) as T[];
}

let schools: SchoolEntity[] | null = null;
let majors: MajorEntity[] | null = null;

export function readSchoolEntities(): SchoolEntity[] {
  if (!schools) schools = read<SchoolEntity>('schools.json');
  return schools;
}

export function readMajorEntities(): MajorEntity[] {
  if (!majors) majors = read<MajorEntity>('majors.json');
  return majors;
}

export function findSchool(id: string): SchoolEntity | undefined {
  return readSchoolEntities().find((s) => s.id === id);
}

export function findMajor(id: string): MajorEntity | undefined {
  return readMajorEntities().find((m) => m.id === id);
}
