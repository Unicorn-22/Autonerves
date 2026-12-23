const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

const root = path.join(__dirname, '..', 'uploads');
const TYPES = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/avif': '.avif', 'image/gif': '.gif' };

const make = folder => {
  const dir = path.join(root, folder);
  fs.mkdirSync(dir, { recursive: true });
  return multer({
    storage: multer.diskStorage({
      destination: dir,
      // Random names: several files in one request must never overwrite each other.
      filename: (req, file, cb) => cb(null, `${crypto.randomUUID()}${TYPES[file.mimetype]}`),
    }),
    limits: { fileSize: 8 * 1024 * 1024, files: 10 },
    fileFilter: (req, file, cb) => (TYPES[file.mimetype] ? cb(null, true) : cb(Object.assign(new Error('Only JPG, PNG, WebP, AVIF or GIF images are allowed.'), { status: 400 }))),
  });
};

const vehicleImages = make('vehicles').array('images', 10);
const showroomImages = make('showrooms').fields([{ name: 'logo', maxCount: 1 }, { name: 'photos', maxCount: 8 }]);

// Removes a stored upload. Ignores external URLs and bundled /images assets.
const removeUpload = url => {
  if (typeof url !== 'string' || !url.startsWith('/uploads/')) return;
  const file = path.resolve(root, url.slice('/uploads/'.length));
  if (file.startsWith(root + path.sep)) fs.promises.unlink(file).catch(() => {});
};

module.exports = { vehicleImages, showroomImages, removeUpload, uploadRoot: root };
