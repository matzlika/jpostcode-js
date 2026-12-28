import * as fs from 'node:fs';
import * as path from 'node:path';
import type { AddressData } from '../src/address';

// 自動公開の前に、生成したデータが壊れていないことを確かめる
const DATA_DIR = path.join(__dirname, '../data/json');

const KEYS = [
  'postcode',
  'prefecture', 'prefecture_kana', 'prefecture_code',
  'city', 'city_kana',
  'town', 'town_kana',
  'street', 'office_name', 'office_name_kana'
];

describe('data/json', () => {
  const records: AddressData[] = [];
  const misplaced: string[] = [];

  beforeAll(() => {
    for (const file of fs.readdirSync(DATA_DIR)) {
      const upper = path.basename(file, '.json');
      const entries: Record<string, AddressData | AddressData[]> =
        JSON.parse(fs.readFileSync(path.join(DATA_DIR, file), 'utf8'));
      for (const [lower, entry] of Object.entries(entries)) {
        for (const record of Array.isArray(entry) ? entry : [entry]) {
          records.push(record);
          if (record.postcode !== upper + lower || !/^\d{7}$/.test(record.postcode)) {
            misplaced.push(`${file}:${lower}`);
          }
        }
      }
    }
  });

  test('has the expected amount of data', () => {
    // 2026-12 時点: 951 ファイル、住所 約12.8万件、事業所 約2.2万件
    const offices = records.filter((r) => r.office_name !== null).length;
    expect(fs.readdirSync(DATA_DIR).length).toBeGreaterThan(900);
    expect(records.length - offices).toBeGreaterThan(120000);
    expect(offices).toBeGreaterThan(20000);
  });

  test('stores every record under its own postal code', () => {
    expect(misplaced).toEqual([]);
  });

  test('keeps the record format', () => {
    const broken = records.filter((r) => Object.keys(r).join() !== KEYS.join());
    expect(broken).toEqual([]);
  });

  test('covers all 47 prefectures with names, kana and codes', () => {
    const general = records.filter((r) => r.office_name === null);
    const broken = general.filter((r) =>
      !r.prefecture || !r.prefecture_kana || !r.prefecture_code || !r.city || !r.city_kana);
    expect(broken).toEqual([]);
    expect(new Set(general.map((r) => r.prefecture_code)).size).toBe(47);
  });

  test('has no garbled characters', () => {
    expect(records.filter((r) => JSON.stringify(r).includes('\ufffd'))).toEqual([]);
  });
});
