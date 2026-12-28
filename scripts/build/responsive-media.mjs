import { mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

/** 仅生成静态导出所需的缩放副本，放大校园实景时仍使用原文件。 */
export async function prepareMedia(schools, output) {
  const root = path.dirname(output);
  const dir = path.join(output, 'media');
  await mkdir(dir, { recursive: true });
  const digest = createHash('sha256').update('webp-176x144-640-112-v1');
  const resize = async (source, name, width, quality, height) => {
    const dest = path.join(dir, name + '.webp');
    const data = await sharp(source).resize({ width, height, withoutEnlargement: true })
      .webp({ quality, effort: 3 }).toFile(dest);
    return data.size;
  };

  const skyline = await readFile(path.join(root, 'images/riverside.webp'));
  digest.update(skyline);
  await resize(skyline, 'riverside-small', 400, 84);
  await resize(skyline, 'riverside-medium', 820, 86);

  // 分批解码，避免在构建机同时为所有校园照片分配位图内存。
  for (let start = 0; start < schools.length; start += 4) {
    const hashes = await Promise.all(schools.slice(start, start + 4).map(async ({ id, badge }) => {
      const campus = await readFile(path.join(root, 'images/campus', id + '.webp'));
      const seal = await readFile(path.join(root, badge));
      await Promise.all([
        resize(campus, id + '-thumb', 176, 80, 144),
        resize(campus, id + '-cover', 640, 82),
        resize(seal, id + '-badge', 112, 91),
      ]);
      return createHash('sha256').update(campus).update(seal).digest();
    }));
    for (const hash of hashes) digest.update(hash);
  }
  return digest.digest('hex').slice(0, 10);
}
