import { program } from 'commander';
import path from 'path';
import fs from 'fs/promises';
import sharp from 'sharp';
import crypto from 'crypto';

export const randomString = (length: number = 4) => crypto.randomBytes(length / 2).toString('hex');

export const isEnoentError = (err: unknown) =>
  err && typeof err === 'object' && 'code' in err && err.code === 'ENOENT';

export const pathExists = async (filePath: string) => {
  try {
    await fs.stat(filePath);
    return true;
  } catch (err) {
    if (isEnoentError(err)) return false;
    throw err;
  }
};

const appendUniqueFileName = (fileName: string) => {
  const ext = path.extname(fileName);
  const bareFileName = path.basename(fileName, ext);
  return path.join(path.dirname(fileName), `${bareFileName}-${randomString()}${ext}`);
};

export const moveFile = async (src: string, dest: string, isCopy?: boolean) => {
  try {
    const fileExists = await pathExists(dest);
    const destination = fileExists ? appendUniqueFileName(dest) : dest;
    if (isCopy) {
      await fs.copyFile(src, destination);
    } else {
      await fs.rename(src, destination);
    }
  } catch (err) {
    if (isEnoentError(err)) {
      console.log('creating necessary directories');
      const newDir = path.dirname(dest);
      const dirExists = await pathExists(newDir);
      if (!dirExists) await fs.mkdir(path.dirname(dest), { recursive: true });
      await moveFile(src, dest, isCopy);
    } else {
      throw err;
    }
  }
};

export const ensureDir = async (dir: string) => {
  const dirExists = await pathExists(dir);
  if (!dirExists) {
    await fs.mkdir(dir);
  }
};

const organizeDirContent = async (directory: string) => {
  const files = await fs.readdir(directory);
  const fileNames: string[] = [];
  const dirNames: string[] = [];
  await Promise.allSettled(
    files.map(async (file) => {
      const stat = await fs.stat(path.join(directory, file));
      if (stat.isFile()) fileNames.push(file);
      if (stat.isDirectory()) dirNames.push(file);
    }),
  );
  return { fileNames, dirNames };
};

const sortFilesForImages = (filesList: string[]) => {
  const imageTypes = ['jpg', 'jpeg', 'avif', 'png', 'webp'];
  const imageFiles: string[] = [];
  const otherFiles: string[] = [];
  filesList.forEach((file) => {
    const ext = file.split('.').pop()?.toLowerCase();
    if (ext && imageTypes.includes(ext)) imageFiles.push(file);
    else if (file === '.DS_Store') return;
    else otherFiles.push(file);
  });
  return { imageFiles, otherFiles };
};

const renameFilesForOutput = (fileName: string, outputDirectory: string, extension: string) => {
  const newFileName = `${path.basename(fileName, path.extname(fileName))}.${extension}`;
  return path.join(outputDirectory, newFileName);
};

type ConvertImageOpts = {
  outputDir?: string;
  quality?: number;
  sizeLock?: number;
  effort?: number;
  format: 'avif' | 'jpeg' | 'png';
};

const convertImage = async (src: string, dest: string, options: ConvertImageOpts) => {
  let img = sharp(src);
  img = img[options.format]({
    quality: options.quality,
    effort: options.effort ?? 2,
  });
  if (options.sizeLock) {
    const { width, height } = await img.metadata();
    const isPortrait = width <= height;
    // check orientation and ensure size is larger than lock
    if (isPortrait && width > options.sizeLock) {
      img = img.resize(options.sizeLock);
    } else if (!isPortrait && height > options.sizeLock) {
      img = img.resize({ height: options.sizeLock });
    }
  }
  await img.toFile(dest);
};

type BatchSharpOptions = {
  format: 'avif' | 'jpeg' | 'png';
  quality: number;
  auto: boolean;
  sizeLock: number;
};

export const batchSharp = async (directory: string, output: string, options: BatchSharpOptions) => {
  const outputDirectory = path.join(output, path.basename(directory));
  console.log(`*** Processing files in: ${directory} ***`);
  const { fileNames, dirNames } = await organizeDirContent(directory);
  if (!fileNames.length && !dirNames.length) {
    console.log('Dir seems to be empty. Skipping');
    return;
  }
  await ensureDir(outputDirectory);
  const { imageFiles, otherFiles } = sortFilesForImages(fileNames);
  if (imageFiles.length) {
    console.log('** Converting Images **');
    let imageCount = imageFiles.length;
    await Promise.all(
      imageFiles.map(async (imageFile) => {
        const src = path.join(directory, imageFile);
        const dest = renameFilesForOutput(imageFile, outputDirectory, options.format);
        await convertImage(src, dest, options);
        console.log(`* Left to convert: ${--imageCount}`);
      }),
    );
  }
  if (otherFiles.length) {
    console.log('** Copying Other Files **');
    let otherCount = otherFiles.length;
    const otherDir = path.join(outputDirectory, '_other');
    for (let otherFile of otherFiles) {
      const src = path.join(directory, otherFile);
      const dest = path.join(otherDir, otherFile);
      await moveFile(src, dest, true);
      console.log(`* Left to Copy: ${--otherCount}`);
    }
  }
  if (dirNames.length) {
    console.log('** Processing Subdirs **');
    let dirCount = dirNames.length;
    for (let dirName of dirNames) {
      const src = path.join(directory, dirName);
      await batchSharp(src, outputDirectory, options);
      console.log(`* Subdirs left to process: ${--dirCount}`);
    }
  }
};


