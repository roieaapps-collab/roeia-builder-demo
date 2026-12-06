// Roeia Builder — قواعد مكتبة الصور في المتصفح
// نفس حدود الخادم: صور JPG وPNG وWebP وGIF فقط، وبحد أقصى 5 ميجابايت.

export const MEDIA_MAX_BYTES = 5 * 1024 * 1024;
export const MEDIA_ACCEPT = 'image/jpeg,image/png,image/webp,image/gif,.jpg,.jpeg,.png,.webp,.gif';

const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
const ALLOWED_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'webp', 'gif']);

function extensionOf(name) {
  const match = String(name || '').toLowerCase().match(/\.([a-z0-9]+)$/);
  return match ? match[1] : '';
}

export function isAllowedMediaType(file) {
  if (!file) return false;
  const type = String(file.type || '').toLowerCase();
  if (ALLOWED_TYPES.has(type)) return true;
  if (type) return false;
  return ALLOWED_EXTENSIONS.has(extensionOf(file.name));
}

export function validateMediaFile(file) {
  if (!file) {
    return { ok: false, message: 'اختر صورة أولاً' };
  }
  if (!isAllowedMediaType(file)) {
    return { ok: false, message: 'نوع الصورة غير مسموح. استخدم JPG أو PNG أو WebP أو GIF' };
  }
  if (Number(file.size || 0) > MEDIA_MAX_BYTES) {
    return { ok: false, message: 'حجم الصورة أكبر من 5 ميجابايت. اختر صورة أصغر' };
  }
  return { ok: true, message: 'الصورة جاهزة للرفع' };
}

export function formatBytes(bytes) {
  const value = Number(bytes || 0);
  if (!Number.isFinite(value) || value <= 0) return '0 بايت';
  if (value < 1024) return `${value} بايت`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} كيلوبايت`;
  return `${(value / (1024 * 1024)).toFixed(1)} ميجابايت`;
}

export function mediaItemFromUpload(payload) {
  const image = payload?.image || payload;
  if (!image || typeof image.url !== 'string') return null;
  return {
    name: typeof image.name === 'string' ? image.name : 'صورة مرفوعة',
    url: image.url,
    size: Number(image.size || 0),
    updated_at: image.updated_at || null,
  };
}
